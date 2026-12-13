'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

const shader = /* wgsl */ `
struct Scene { viewport: vec2f, tilt: vec2f, color: vec4f }
@group(0) @binding(0) var<uniform> scene: Scene;
struct Point { @builtin(position) position: vec4f, @location(0) uv: vec2f, @location(1) light: f32 }
@vertex fn vertex(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> Point {
  let corners = array(vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1), vec2f(-1, 1), vec2f(1, -1), vec2f(1, 1));
  let latitude = (f32(i / 120u) / 39.0 - 0.5) * 3.141593;
  let longitude = f32(i % 120u) / 120.0 * 6.283185 + scene.tilt.y;
  let point = vec3f(cos(latitude) * cos(longitude), sin(latitude), cos(latitude) * sin(longitude));
  let cy = cos(scene.tilt.x); let sy = sin(scene.tilt.x);
  let rotated = vec3f(point.x, point.y * cy - point.z * sy, point.y * sy + point.z * cy);
  let scale = 2.8 / (2.8 - rotated.z * 0.35);
  let center = rotated.xy * scale * 0.76 * vec2f(scene.viewport.y / scene.viewport.x, 1);
  let size = mix(0.7, 1.65, (rotated.z + 1) * 0.5);
  var out: Point;
  out.position = vec4f(center + corners[v] * size * 2 / scene.viewport, 0, 1);
  out.uv = corners[v];
  out.light = mix(0.12, 0.9, pow((rotated.z + 1) * 0.5, 1.8));
  return out;
}
@fragment fn fragment(point: Point) -> @location(0) vec4f {
  let alpha = (1 - smoothstep(0.45, 1.0, length(point.uv))) * point.light;
  return vec4f(scene.color.rgb * alpha, alpha);
}`;

export default function FeedOrbit() {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const motionRef = useRef({ paused: false, update: () => {} });
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reduced.matches;
    let disposed = false;
    let generation = 0;
    let recovered = false;
    let visible = true;
    let frame = 0;
    let device;
    let buffer;
    let context;
    let render;
    let pointer = [0, 0];
    let rotation = 0;
    let previousTime = 0;
    let lastDraw = 0;

    const release = () => {
      generation++;
      cancelAnimationFrame(frame);
      frame = 0;
      render = undefined;
      context?.unconfigure();
      buffer?.destroy();
      device?.destroy();
      context = buffer = device = undefined;
      stage.dataset.renderer = 'static';
    };
    const invalidate = () => {
      if (frame || !render || !visible || document.hidden) return;
      frame = requestAnimationFrame((time) => {
        frame = 0;
        const moving = !reducedMotion && !motionRef.current.paused;
        if (!moving || time - lastDraw >= 1000 / 30) {
          if (moving && previousTime) rotation += Math.min(time - previousTime, 100) * 0.00018;
          previousTime = moving ? time : 0;
          lastDraw = time;
          try { render?.(); } catch { release(); }
        }
        if (moving) invalidate();
      });
    };
    const updateMotion = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
      stage.dataset.motion = !reducedMotion && !motionRef.current.paused && visible && !document.hidden ? 'running' : 'paused';
      invalidate();
    };
    motionRef.current.update = updateMotion;

    const start = async () => {
      if (disposed || reducedMotion || !navigator.gpu) return;
      const serial = ++generation;
      try {
        const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'low-power' });
        if (!adapter || disposed || serial !== generation) return;
        const acquired = await adapter.requestDevice();
        if (disposed || serial !== generation) { acquired.destroy(); return; }
        device = acquired;
        device.lost.then(() => {
          if (disposed || serial !== generation) return;
          release();
          if (!recovered) { recovered = true; void start(); }
        });
        const module = device.createShaderModule({ code: shader });
        const pipeline = await device.createRenderPipelineAsync({
          layout: 'auto',
          vertex: { module, entryPoint: 'vertex' },
          fragment: {
            module, entryPoint: 'fragment',
            targets: [{ format: navigator.gpu.getPreferredCanvasFormat(), blend: {
              color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
              alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
            } }],
          },
          primitive: { topology: 'triangle-list' },
        });
        if (disposed || serial !== generation) return;
        context = canvas.getContext('webgpu');
        if (!context) { release(); return; }
        context.configure({ device, format: navigator.gpu.getPreferredCanvasFormat(), alphaMode: 'premultiplied' });
        buffer = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
        const bindings = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer } }] });
        render = () => {
          const ratio = Math.min(devicePixelRatio, 2);
          const width = Math.max(1, Math.round(stage.clientWidth * ratio));
          const height = Math.max(1, Math.round(stage.clientHeight * ratio));
          if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
          const rgb = getComputedStyle(stage).color.match(/[\d.]+/g).slice(0, 3).map((value) => Number(value) / 255);
          device.queue.writeBuffer(buffer, 0, new Float32Array([width, height, -0.32 + pointer[1], 0.45 + pointer[0] + rotation, ...rgb, 1]));
          const encoder = device.createCommandEncoder();
          const pass = encoder.beginRenderPass({ colorAttachments: [{ view: context.getCurrentTexture().createView(), clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' }] });
          pass.setPipeline(pipeline);
          pass.setBindGroup(0, bindings);
          pass.draw(6, 4800);
          pass.end();
          device.queue.submit([encoder.finish()]);
          stage.dataset.renderer = 'webgpu';
        };
        invalidate();
      } catch {
        if (!disposed && serial === generation) release();
      }
    };
    const move = (event) => {
      if (reducedMotion) return;
      const rect = stage.getBoundingClientRect();
      pointer = [(event.clientX - rect.left - rect.width / 2) / rect.width, (event.clientY - rect.top - rect.height / 2) / rect.height];
      invalidate();
    };
    const leave = () => { pointer = [0, 0]; invalidate(); };
    const changeMotion = (event) => { reducedMotion = event.matches; release(); updateMotion(); void start(); };
    const resize = new ResizeObserver(invalidate);
    const theme = new MutationObserver(invalidate);
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; updateMotion(); });
    resize.observe(stage);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    intersection.observe(stage);
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerleave', leave);
    reduced.addEventListener('change', changeMotion);
    document.addEventListener('visibilitychange', updateMotion);
    updateMotion();
    void start();
    return () => {
      disposed = true;
      release();
      resize.disconnect(); theme.disconnect(); intersection.disconnect();
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', leave);
      reduced.removeEventListener('change', changeMotion);
      document.removeEventListener('visibilitychange', updateMotion);
      motionRef.current.update = () => {};
    };
  }, []);

  return <div className="orbit-figure">
    <div className="feed-orbit" ref={stageRef} data-renderer="static" data-motion="paused" aria-hidden="true">
      <canvas ref={canvasRef} />
      <svg className="orbit-static" viewBox="0 0 320 320" fill="none">
        <g className="globe-lattice" stroke="currentColor" strokeWidth="0.6" opacity="0.6">
          <circle cx="160" cy="160" r="119" />
          {[30, 64, 94].map((radius) => <ellipse key={radius} cx="160" cy="160" rx={radius} ry="119" transform="rotate(-18 160 160)" />)}
          {[30, 65, 96].map((radius) => <ellipse key={radius} cx="160" cy="160" rx="119" ry={radius} transform="rotate(-18 160 160)" />)}
        </g>
        <g stroke="currentColor" strokeWidth="0.65">
          <ellipse cx="160" cy="160" rx="155" ry="46" transform="rotate(-32 160 160)" opacity="0.55" />
          <ellipse cx="160" cy="160" rx="145" ry="54" transform="rotate(42 160 160)" opacity="0.25" />
        </g>
        <g fill="currentColor">
          <circle cx="47" cy="228" r="3" /><circle cx="268" cy="87" r="4" />
          <circle cx="113" cy="62" r="2" /><circle cx="246" cy="213" r="2.5" /><circle cx="90" cy="165" r="2" />
        </g>
      </svg>
    </div>
    <Button variant="ghost" className="orbit-motion-toggle" aria-pressed={paused} onClick={() => {
      const next = !paused;
      motionRef.current.paused = next;
      setPaused(next);
      motionRef.current.update();
    }}>{paused ? 'Resume globe' : 'Pause globe'}</Button>
  </div>;
}

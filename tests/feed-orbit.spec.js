import { test, expect } from '@playwright/test';

test('the hero keeps its globe and pause control when WebGPU is unavailable', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }));
  await page.goto('/');
  const globe = page.locator('.feed-orbit');
  await expect(globe).toHaveAttribute('data-renderer', 'static');
  await expect(globe.locator('svg')).toBeVisible();
  await expect(globe).toHaveAttribute('data-motion', 'running');
  await page.getByRole('button', { name: 'Pause globe', exact: true }).click();
  await expect(globe).toHaveAttribute('data-motion', 'paused');
  await page.getByRole('button', { name: 'Resume globe', exact: true }).click();
  await expect(globe).toHaveAttribute('data-motion', 'running');
  await expect(page.getByRole('combobox', { name: 'API country' })).toBeEnabled();
  expect(errors).toEqual([]);
});

test('reduced motion keeps a static globe at phone and desktop widths', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const globe = page.locator('.feed-orbit');
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect(globe).toHaveAttribute('data-renderer', 'static');
    await expect(globe).toHaveAttribute('data-motion', 'paused');
    await expect(globe.locator('svg')).toBeVisible();
    expect(await globe.locator('.globe-lattice').evaluate((element) => getComputedStyle(element).animationName)).toBe('none');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('native WebGPU rotates, pauses, recovers device loss and releases for reduced motion', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.orbitProbe = { draws: 0, devices: 0, errors: [] };
    if (!navigator.gpu) return;
    const request = navigator.gpu.requestAdapter.bind(navigator.gpu);
    navigator.gpu.requestAdapter = async (...args) => {
      const adapter = await request(...args);
      if (!adapter) return adapter;
      const acquire = adapter.requestDevice.bind(adapter);
      adapter.requestDevice = async (...options) => {
        const device = await acquire(...options);
        window.orbitProbe.device = device;
        window.orbitProbe.devices++;
        device.addEventListener('uncapturederror', (event) => window.orbitProbe.errors.push(event.error.message));
        const submit = device.queue.submit.bind(device.queue);
        device.queue.submit = (...commands) => { window.orbitProbe.draws++; return submit(...commands); };
        const write = device.queue.writeBuffer.bind(device.queue);
        device.queue.writeBuffer = (buffer, offset, data, ...rest) => {
          window.orbitProbe.angle = data[3];
          return write(buffer, offset, data, ...rest);
        };
        return device;
      };
      return adapter;
    };
  });
  await page.goto('/');
  const supported = await page.evaluate(async () => !!navigator.gpu && !!(await navigator.gpu.requestAdapter()));
  test.skip(!supported, 'This browser has no native WebGPU adapter; fallback coverage still runs.');
  const globe = page.locator('.feed-orbit');
  await expect(globe).toHaveAttribute('data-renderer', 'webgpu');
  const angle = await page.evaluate(() => window.orbitProbe.angle);
  await expect.poll(() => page.evaluate(() => window.orbitProbe.angle)).not.toBe(angle);
  await page.getByRole('button', { name: 'Pause globe', exact: true }).click();
  await expect(globe).toHaveAttribute('data-motion', 'paused');
  await page.waitForTimeout(120);
  const draws = await page.evaluate(() => window.orbitProbe.draws);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.orbitProbe.draws)).toBe(draws);
  await page.getByRole('button', { name: 'Resume globe', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.orbitProbe.draws)).toBeGreaterThan(draws);
  await page.evaluate(() => window.scrollTo(0, document.querySelector('.hero').getBoundingClientRect().bottom + scrollY + 100));
  expect(await globe.evaluate((element) => element.getBoundingClientRect().bottom < 0)).toBe(true);
  await expect(globe).toHaveAttribute('data-motion', 'paused');
  const offscreenDraws = await page.evaluate(() => window.orbitProbe.draws);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.orbitProbe.draws)).toBe(offscreenDraws);
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(globe).toHaveAttribute('data-motion', 'running');
  await expect.poll(() => page.evaluate(() => window.orbitProbe.draws)).toBeGreaterThan(offscreenDraws);
  const devices = await page.evaluate(() => window.orbitProbe.devices);
  await page.evaluate(() => window.orbitProbe.device.destroy());
  await expect.poll(() => page.evaluate(() => window.orbitProbe.devices)).toBeGreaterThan(devices);
  await expect(globe).toHaveAttribute('data-renderer', 'webgpu');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(globe).toHaveAttribute('data-renderer', 'static');
  await expect(globe).toHaveAttribute('data-motion', 'paused');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(globe).toHaveAttribute('data-renderer', 'webgpu');
  expect(await page.evaluate(() => window.orbitProbe.errors)).toEqual([]);
  expect(errors).toEqual([]);
});

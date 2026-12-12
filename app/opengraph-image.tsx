import { ImageResponse } from 'next/og';
import NewsMark from '@/components/news-mark';

export const alt = 'news-api — News moves fast. Build with it.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        background: '#f7f3eb',
        color: '#302a24',
        padding: '56px 72px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #c8bda9',
          paddingBottom: 24,
        }}
      >
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}><NewsMark size={36} color="#8a462c" /><span style={{ fontSize: 32, letterSpacing: '-2px' }}>news-api.</span></div>
        <span style={{ fontSize: 15, color: '#6e6254' }}>Public news. Open browser access.</span>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          fontSize: 84,
          lineHeight: 1.05,
          letterSpacing: '-5px',
        }}
      >
        <span>News moves fast.</span>
        <span style={{ color: '#8a462c', fontStyle: 'italic' }}>Build with it.</span>
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          borderTop: '1px solid #c8bda9',
          paddingTop: 24,
          fontSize: 18,
          color: '#675b4f',
        }}
      >
        <span>5 countries · 40 public feeds · No API key</span>
        <span>news-api-live.vercel.app</span>
      </div>
    </div>,
    size,
  );
}

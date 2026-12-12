import { ImageResponse } from 'next/og';
import NewsMark from '@/components/news-mark';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#1b1916',
          padding: 24,
        }}
      >
        <NewsMark size={132} color="#d49e74" />
      </div>
    ),
    { ...size },
  );
}

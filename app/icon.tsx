import { ImageResponse } from 'next/og';
import NewsMark from '@/components/news-mark';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

export default function Icon() {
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
          borderRadius: 6,
          padding: 4,
        }}
      >
        <NewsMark size={24} color="#d49e74" />
      </div>
    ),
    { ...size },
  );
}

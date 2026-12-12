import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'news-api — News moves fast. Build with it.',
    short_name: 'news-api',
    description: '40 public JSON news feeds from India, the US, the UK, Canada and Australia.',
    start_url: '/',
    display: 'standalone',
    background_color: '#d8d8d8',
    theme_color: '#d8d8d8',
    icons: [
      { src: '/icon', sizes: '32x32', type: 'image/png' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
    ],
  };
}

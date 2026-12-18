import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Jombang Shuttle Squad',
    short_name: 'JSS Mabar',
    description: 'Sistem Antrean & Rotasi Pertandingan Badminton Jombang Shuttle Squad',
    start_url: '/',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#000000',
    orientation: 'portrait',
    icons: [
      {
        src: '/logo-jss.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}

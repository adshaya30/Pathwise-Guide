import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'PathWise – Educational Pathway Guidance',
    short_name: 'PathWise',
    description: 'Explore A/L streams, university courses and career pathways in Sri Lanka.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#0D645B',
    icons: [
      { src: '/pwa/roo-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa/roo-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa/roo-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

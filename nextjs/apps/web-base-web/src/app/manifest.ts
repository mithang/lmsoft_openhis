import type { MetadataRoute } from 'next';

// dot-3377 (vòng 6 web-base-web, slice 2/6): manifest PWA theo quy ước
// file của Next.js (src/app/manifest.ts -> /manifest.webmanifest,
// Next tự chèn thẻ <link rel="manifest"> nên layout không khai lại).
// Senior tự approve: đồng bộ nhận diện mẫu 3 với web-base-hosp —
// theme_color xanh biển đậm #003087 (vòng 38),
// background_color trắng #FFFFFF,
// dấu thập y tế trắng; tên/mô tả tiếng Việt có dấu đầy đủ, không bịa
// logo hay tên bệnh viện cụ thể, không khai tên miền production.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Base Web — Quản trị dữ liệu cơ sở | Viet HIS',
    short_name: 'Base Web',
    description:
      'Cổng quản trị dữ liệu cơ sở: từ điển, cơ sở, dữ liệu cơ bản. Dữ liệu thật từ hệ thống gốc.',
    lang: 'vi-VN',
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    categories: ['medical', 'productivity'],
    theme_color: '#003087',
    background_color: '#FFFFFF',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}

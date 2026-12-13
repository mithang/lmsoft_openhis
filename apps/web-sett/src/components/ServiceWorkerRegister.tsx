'use client';

import { useEffect } from 'react';

/**
 * Đăng ký service worker PWA (dot-26, tính năng #30) — 1 lần khi mount.
 * Chỉ chạy khi trình duyệt hỗ trợ; đăng ký lỗi (vd chưa login nên /sw.js bị
 * middleware rewrite — xem báo cáo vòng) thì chỉ log console, không hiện lỗi
 * cho người dùng. Không hỏi lại, không chặn render.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch((err: unknown) => {
      console.warn('[PWA] Không đăng ký được service worker:', err);
    });
  }, []);
  return null;
}

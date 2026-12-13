/**
 * Sett PWA service worker — tính năng #30, Sett dot-26.
 *
 * GIỚI HẠN THẬT (bắt buộc — máy dùng chung, đăng xuất không xóa cache):
 * - CHỈ cache trang tĩnh công khai: /huong-dan (#16), /so-tay-nhan-vien (#29),
 *   /thong-bao (#32), /offline + asset tĩnh (_next/static, /icons, manifest).
 * - KHÔNG BAO GIỜ cache /api/* (BFF — dữ liệu BN cá nhân) và KHÔNG cache
 *   document của các trang tra cứu (#2, #5, #7, #9) hay bất kỳ trang nào khác.
 * - Điều hướng client-side (RSC payload) chỉ đi mạng, không cache.
 * - Trang tĩnh cache theo kiểu stale-while-revalidate; mất mạng thì trả bản đã
 *   cache, chưa có bản cache thì trả /offline đã cache, cuối cùng là trang
 *   offline tổng hợp ngay trong file này (không cần mạng, không cần server).
 *
 * Chống cache nhầm trang login: middleware rewrite /login vẫn trả 200 + HTML
 * nên khi cache document phải kiểm tra nội dung — bản chứa "Tên đăng nhập"
 * (form login) thì KHÔNG cache.
 */

const CACHE_VERSION = 'sett-pwa-v1';
const STATIC_CACHE = 'sett-static-' + CACHE_VERSION;

/** Trang tĩnh được phép xem offline (không có dữ liệu BN cá nhân). */
const OFFLINE_PATHS = ['/huong-dan', '/so-tay-nhan-vien', '/thong-bao', '/offline'];
const OFFLINE_URL = '/offline';

/** Trang offline tổng hợp — dùng khi chưa có bản cache nào (máy mới, chưa từng xem). */
const OFFLINE_HTML =
  '<!doctype html><html lang="vi"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1">' +
  '<title>Mất mạng — Viet HIS Sett</title>' +
  '<style>body{font-family:system-ui,sans-serif;margin:0;background:#f8fafc;color:#0f172a}' +
  'main{max-width:640px;margin:0 auto;padding:24px}' +
  'h1{font-size:22px}ul{line-height:1.7}.box{background:#fffbeb;border:1px solid #fcd34d;' +
  'border-radius:8px;padding:16px}button{min-height:44px;padding:0 20px;border-radius:8px;' +
  'border:0;background:#0f766e;color:#fff;font-weight:600;font-size:16px}</style></head><body><main>' +
  '<h1>Bạn đang ngoại tuyến</h1>' +
  '<div class="box"><p><strong>Không có mạng.</strong> Trang này không tải được dữ liệu mới — ' +
  'dữ liệu bạn thấy (nếu có) là bản đã tải trước đó, chưa cập nhật.</p></div>' +
  '<h2>Xem được khi mất mạng</h2><ul><li>Hướng dẫn bệnh nhân, Sổ tay nhân viên, Bảng tin — ' +
  'nếu đã mở 1 lần khi có mạng.</li><li>Bảng hàng đợi khám + Dashboard vận hành — hiện ' +
  'snapshot đã tải gần nhất, kèm rõ giờ tải.</li></ul>' +
  '<h2>Cần có mạng mới xem được</h2><ul><li>Tra cứu bệnh nhân, xét nghiệm, sao kê viện phí, ' +
  'tóm tắt đợt nằm viện — dữ liệu cá nhân nên không lưu offline trên máy dùng chung.</li></ul>' +
  '<p><button type="button" onclick="window.location.reload()">Thử kết nối lại</button></p>' +
  '<p><a href="/">Về trang tổng quan</a></p>' +
  '</main></body></html>';

function isOfflinePath(url) {
  return OFFLINE_PATHS.indexOf(url.pathname) !== -1;
}

function isStaticAsset(url) {
  return (
    url.pathname.indexOf('/_next/static/') === 0 ||
    url.pathname.indexOf('/icons/') === 0 ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/favicon.ico'
  );
}

function offlineResponse() {
  return new Response(OFFLINE_HTML, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

self.addEventListener('install', (event) => {
  // Không precache HTML lúc cài: trang tĩnh cần session (middleware rewrite
  // sang /login khi chưa login) — cache lúc cài sẽ cache nhầm form login.
  // HTML chỉ được cache khi người dùng mở trang đó lúc đã login (xem fetch).
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // KHÔNG cache API/BFF — dữ liệu BN cá nhân không bao giờ vào Cache Storage.
  if (url.pathname.indexOf('/api/') === 0) return;
  // RSC payload (điều hướng client-side): chỉ đi mạng, không cache.
  if (request.headers.get('RSC') === '1' || url.searchParams.has('_rsc')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE);
        try {
          const res = await fetch(request);
          if (
            res.ok &&
            isOfflinePath(url) &&
            (res.headers.get('content-type') || '').indexOf('text/html') !== -1
          ) {
            // Chống cache nhầm form login (middleware rewrite trả 200 + HTML login).
            const text = await res.clone().text();
            if (text.indexOf('Tên đăng nhập') === -1) {
              await cache.put(request, res.clone());
            }
          }
          return res;
        } catch (e) {
          const cached = await cache.match(request);
          if (cached) return cached;
          const offline = await cache.match(OFFLINE_URL);
          if (offline) return offline;
          return offlineResponse();
        }
      })(),
    );
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE);
        const cached = await cache.match(request);
        const network = fetch(request)
          .then((res) => {
            if (res && res.ok) void cache.put(request, res.clone());
            return res;
          })
          .catch(() => undefined);
        if (cached) {
          void network;
          return cached;
        }
        const res = await network;
        if (res) return res;
        return new Response('', { status: 504 });
      })(),
    );
  }
});

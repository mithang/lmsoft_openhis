/**
 * Vòng 29 S5: kiểm Origin/Referer fail-closed cho request ghi
 * /api/*, lớp tập trung ở middleware — theo mẫu web-base-hosp
 * X-10 (dot-2538, lib/csrf.ts) đã đóng họ này, web-base-web
 * trước đây chưa có.
 *
 * Vì sao cần: cookie phiên SameSite=Lax (lib/session.ts) chỉ
 * chặn cookie kèm POST cross-site; POST same-site (cổng khác
 * cùng host 127.0.0.1 khác cổng, subdomain cùng site) vẫn mang
 * cookie, và body JSON gửi qua text/plain không cần preflight
 * CORS trong khi BFF parse JSON không xét Content-Type — trang
 * same-site lạ ghi được nghiệp vụ/đăng xuất/đăng nhập bằng
 * phiên nạn nhân. Browser luôn gửi Origin trên POST và trang
 * tấn công không giả/sửa được header này, nên kiểm Origin đóng
 * đúng đường CSRF ambient-cookie mà không phải gắn token vào
 * mọi fetch ghi của giao diện.
 *
 * Hợp đồng fail-closed (cùng hosp):
 * - Sec-Fetch-Site có mặt mà không phải same-origin/none ->
 *   chặn (cross-site/same-site/giá trị lạ), kể cả Origin khớp.
 * - Origin ưu tiên; thiếu Origin mới xét Referer; thiếu cả
 *   hai, Origin "null"/hỏng/có path/userinfo, scheme không
 *   http(s), host đích thiếu/hỏng -> chặn. Client không phải
 *   browser muốn ghi phải khai Origin cùng cổng như browser
 *   thật (e2e setup đã khai) — BFF chỉ phục vụ browser của
 *   chính cổng, không có đường ghi server-to-server hợp lệ.
 * - Host đích: X-Forwarded-Host đầu tiên nếu có (sau reverse
 *   proxy vận hành thật Host là nội bộ, Origin là host công
 *   khai), không thì Host; X-Forwarded-Port chỉ ghép khi
 *   X-Forwarded-Host chưa mang cổng, cổng hỏng -> chặn. Không
 *   dùng req.nextUrl.host (Next suy host localhost, ghi chú
 *   N-01 ở middleware). Chỉ so host:cổng, không so scheme:
 *   scheme công khai sau proxy không suy chắc được từ request
 *   nội bộ, cookie vận hành thật đã Secure + SameSite=Lax.
 * - Không echo giá trị Origin/Referer/Host vào response.
 *
 * Edge-safe: chỉ dùng Headers/URL chuẩn, không node:* —
 * middleware import trực tiếp được như lib/cookies.ts.
 */

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function isMutatingMethod(method: string): boolean {
  return MUTATING_METHODS.has(method.toUpperCase());
}

export type CsrfVerdict = { ok: true } | { ok: false; reason: string };

const FORBIDDEN = (reason: string): CsrfVerdict => ({ ok: false, reason });

/** Host đích chuẩn hóa (thường, bỏ khoảng trắng); hỏng -> null. */
function targetHost(headers: Headers): string | null {
  // X-Forwarded-Host trống/trắng (proxy gắn header rỗng) coi
  // như vắng, rơi về Host — header rỗng không được đè mất Host
  // hợp lệ thành missing-host chặn oan mọi ghi (mẫu hosp).
  const forwarded = headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const raw = forwarded ? forwarded : (headers.get('host') ?? '');
  const host = raw.trim().toLowerCase();
  // Host hợp lệ: hostname/IP[:cổng] hoặc [IPv6][:cổng]; ký tự
  // lạ (khoảng trắng, /, @, dấu gạch chéo ngược) là header
  // hỏng/giả -> fail-closed.
  if (!host || /[\s/@\\]/.test(host)) return null;
  // Vòng 54 S5: dạng host phải đúng cấu trúc, không chỉ vắng
  // ký tự lạ — `127.0.0.1:abc`, `127.0.0.1:`, `:3538` hay
  // `[::1]xyz` trước đây vẫn qua vì đường adopt chỉ so
  // hostname (targetHostname cắt tại dấu hai chấm đầu).
  // Host thật của browser/proxy luôn là hostname/IP kèm cổng
  // số 1-65535 tùy chọn, hoặc [IPv6] kèm cổng tùy chọn;
  // ký tự cấu trúc URL lạ (# ? ; , = [ ] %...) trong phần
  // hostname cũng là header tự chế -> fail-closed.
  if (host.startsWith('[')) {
    const bracketed = /^\[([^\[\]]+)\](?::(\d+))?$/.exec(host);
    if (!bracketed) return null;
    if (bracketed[2] !== undefined) {
      const bracketedPort = Number(bracketed[2]);
      if (bracketedPort < 1 || bracketedPort > 65535) return null;
    }
  } else {
    if (/[\[\]#?;,=<>\"^`{|}%!$&'()*+~]/.test(host)) return null;
    const parts = host.split(':');
    if (parts.length > 2 || !parts[0]) return null;
    if (parts.length === 2) {
      if (!/^\d+$/.test(parts[1])) return null;
      const hostPort = Number(parts[1]);
      if (hostPort < 1 || hostPort > 65535) return null;
    }
  }
  if (!forwarded) return host;
  // Proxy đặt X-Forwarded-Host không cổng + X-Forwarded-Port
  // thì Origin thật mang cổng đó; chỉ ghép khi host chưa có
  // cổng (đã có cổng thì không ghép tránh hai nguồn cổng).
  // Phần tử đầu như X-Forwarded-Host khi chuỗi proxy; trống
  // coi như vắng, cổng không phải số 1-65535 là header hỏng.
  const hasPort = host.startsWith('[') ? host.includes(']:') : host.includes(':');
  if (hasPort) return host;
  const forwardedPort = headers.get('x-forwarded-port');
  if (forwardedPort === null || forwardedPort.trim() === '') return host;
  const portText = forwardedPort.split(',')[0]?.trim() ?? '';
  if (!/^\d+$/.test(portText)) return null;
  const port = Number(portText);
  if (port < 1 || port > 65535) return null;
  return `${host}:${port}`;
}

/**
 * Vòng 30 S1: GET/HEAD phá trạng thái duy nhất của cổng là
 * /api/auth/return-sso-home (hủy phiên BFF + xóa cookie; HEAD tự
 * suy từ GET). Method đọc không mang Origin đáng tin như POST và
 * liên kết hợp lệ là điều hướng cùng cổng hoặc gõ/bookmark trực
 * tiếp, nên hợp đồng khác checkSameOrigin:
 * - Sec-Fetch-Site có mặt: chỉ same-origin/none qua; same-site
 *   (img cổng khác cùng host, cookie Lax vẫn đi), cross-site
 *   (điều hướng top-level, Lax vẫn đi kèm GET điều hướng) và giá
 *   trị lạ đều chặn — đóng logout CSRF.
 * - Thiếu Sec-Fetch-Site (browser cũ) mà có Origin/Referer: xét
 *   như checkSameOrigin, lệch cổng là chặn.
 * - Thiếu cả ba: điều hướng trực tiếp/non-browser, cho qua.
 *   Residual: browser cũ không Sec-Fetch-Site + trang tấn công
 *   suppress Referer (meta referrer no-referrer) vẫn gọi được —
 *   browser hiện đại luôn gửi Sec-Fetch-Site khi điều hướng/subresource.
 */
export function checkDestructiveGet(headers: Headers): CsrfVerdict {
  const secFetchSite = headers.get('sec-fetch-site')?.trim().toLowerCase();
  if (secFetchSite) {
    return secFetchSite === 'same-origin' || secFetchSite === 'none'
      ? { ok: true }
      : FORBIDDEN('sec-fetch-site');
  }
  if (headers.get('origin') !== null || headers.get('referer') !== null) {
    return checkSameOrigin(headers);
  }
  return { ok: true };
}

/**
 * Vòng 39 S3: GET/HEAD nhận phiên SSO (/api/auth/sso-adopt) là
 * route đọc phá trạng thái thứ hai của cổng — mint phiên BFF từ
 * cookie SSO và hủy phiên BFF cũ khi danh tính SSO khác người
 * (vòng 31 S5) — nhưng vòng 30 S1 chỉ gắn cổng cho
 * return-sso-home. Trang same-site cổng khác chèn <img> tới adopt
 * (cookie Lax vẫn đi kèm subresource same-site) là âm thầm đổi
 * danh tính phiên nạn nhân sang danh tính SSO (login CSRF), và
 * <img> tới đường trang khi chưa có cookie BFF cũng bị middleware
 * rewrite sang adopt, nhận Set-Cookie phiên trên response
 * subresource. Hợp đồng:
 * - Adopt chỉ chạy cho điều hướng thật: Sec-Fetch-Dest có mặt
 *   phải là document/iframe (iframe giữ vì cổng có thể nhúng
 *   trong vỏ SSO; img/script/fetch/style... chặn), Sec-Fetch-Mode
 *   có mặt phải là navigate. isAdoptNavigation là phần dùng chung
 *   cho nhánh rewrite trang -> adopt trong middleware (điều
 *   hướng cross-site tới trang vẫn nhận phiên như thiết kế SSO,
 *   chỉ subresource mới rơi về /login).
 * - Gọi thẳng adopt (checkSsoAdoptGet) chặt hơn: Sec-Fetch-Site
 *   có mặt chỉ same-origin/same-site/none qua (same-site là cổng
 *   SSO/portal khác cổng cùng host điều hướng tới; cross-site và
 *   giá trị lạ chặn). Thiếu Sec-Fetch-Site (browser cũ) mà có
 *   Origin/Referer: chỉ xét hostname đích (khác cổng cùng host là
 *   SSO hợp lệ, host lạ/hỏng/scheme lạ chặn; vòng 54 S5 xét thêm
 *   userinfo và Origin mang path/query/hash như checkSameOrigin).
 *   Thiếu mọi header:
 *   điều hướng trực tiếp/non-browser, cho qua — residual browser
 *   cũ suppress Referer như return-sso-home vòng 30.
 */
export function isAdoptNavigation(headers: Pick<Headers, 'get'>): boolean {
  const dest = headers.get('sec-fetch-dest');
  if (dest !== null && !['document', 'iframe'].includes(dest.trim().toLowerCase())) {
    return false;
  }
  const mode = headers.get('sec-fetch-mode');
  if (mode !== null && mode.trim().toLowerCase() !== 'navigate') return false;
  return true;
}

/** Hostname của host đích (bỏ cổng; IPv6 giữ ngoặc) hoặc null. */
function targetHostname(headers: Headers): string | null {
  const host = targetHost(headers);
  if (!host) return null;
  if (host.startsWith('[')) {
    const close = host.indexOf(']');
    return close > 0 ? host.slice(0, close + 1) : null;
  }
  return host.split(':')[0] || null;
}

export function checkSsoAdoptGet(headers: Headers): CsrfVerdict {
  if (!isAdoptNavigation(headers)) return FORBIDDEN('sec-fetch-dest');
  const secFetchSite = headers.get('sec-fetch-site')?.trim().toLowerCase();
  if (secFetchSite) {
    return ['same-origin', 'same-site', 'none'].includes(secFetchSite)
      ? { ok: true }
      : FORBIDDEN('sec-fetch-site');
  }
  const origin = headers.get('origin');
  const candidate = origin ?? headers.get('referer');
  if (candidate === null) return { ok: true };
  const hostname = targetHostname(headers);
  if (!hostname) return FORBIDDEN('missing-host');
  let url: URL;
  try {
    url = new URL(candidate.trim());
  } catch {
    return FORBIDDEN('invalid-origin');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return FORBIDDEN('invalid-origin');
  }
  // Vòng 54 S5: dự phòng này xét userinfo/path như
  // checkSameOrigin — trước đây chỉ so hostname nên Origin
  // tự chế mang userinfo/path/query/hash vẫn qua cổng nhận
  // phiên, dù Origin thật của browser là serialized origin
  // không bao giờ mang các phần đó. Referer vẫn được mang
  // path (trang SSO điều hướng sang), chỉ userinfo là chặn
  // ở cả hai; khác cổng cùng hostname vẫn qua như cũ.
  if (url.username || url.password) return FORBIDDEN('invalid-origin');
  if (origin !== null && (url.pathname !== '/' || url.search || url.hash)) {
    return FORBIDDEN('invalid-origin');
  }
  return url.hostname.toLowerCase() === hostname
    ? { ok: true }
    : FORBIDDEN('origin-mismatch');
}

export function checkSameOrigin(headers: Headers): CsrfVerdict {
  const secFetchSite = headers.get('sec-fetch-site')?.trim().toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return FORBIDDEN('sec-fetch-site');
  }
  const host = targetHost(headers);
  if (!host) return FORBIDDEN('missing-host');

  const origin = headers.get('origin');
  const candidate = origin ?? headers.get('referer');
  if (!candidate || candidate.trim() === 'null') return FORBIDDEN('missing-origin');

  let url: URL;
  try {
    url = new URL(candidate.trim());
  } catch {
    return FORBIDDEN('invalid-origin');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return FORBIDDEN('invalid-origin');
  }
  if (url.username || url.password) return FORBIDDEN('invalid-origin');
  // Origin đúng chuẩn là serialized origin (không path/query/
  // fragment); có path là header tự chế -> chặn. Referer được
  // phép mang path.
  if (origin !== null && (url.pathname !== '/' || url.search || url.hash)) {
    return FORBIDDEN('invalid-origin');
  }
  // Cổng mặc định đúng scheme là cùng endpoint — URL parser bỏ
  // :443/:80 khỏi Origin nên Host/X-Forwarded-Host mang cổng
  // tường minh vẫn phải khớp; sai scheme hoặc cổng thật khác
  // vẫn mismatch fail-closed.
  const defaultPort = url.protocol === 'https:' ? ':443' : ':80';
  const normalizedHost = host.endsWith(defaultPort)
    ? host.slice(0, -defaultPort.length)
    : host;
  if (url.host.toLowerCase() !== normalizedHost) {
    return FORBIDDEN('origin-mismatch');
  }
  return { ok: true };
}

/**
 * Đích điều hướng sau đăng nhập — helper thuần, dùng được cả ở BFF
 * (sso-adopt, server) lẫn LoginForm (client). Tách khỏi sso-adopt.ts vì
 * file đó import ioredis/env server-only, client không import được.
 *
 * Luật gốc: UALogin chỉ Redirect(returnUrl) khi Url.IsLocalUrl(returnUrl),
 * còn lại về Home/Index. Ở Next, đích không hợp lệ về `/` (fail-closed,
 * không mở open-redirect qua `?next=` của sso-adopt lẫn form login trực
 * tiếp — trước dot-2475 LoginForm push thẳng searchParams.next chưa kiểm).
 */

/**
 * dot-2986 (r171 UALogin residual): cắt access_token khỏi đích sau
 * đăng nhập ở cổng chung này — trước đây chỉ returnUrl UALogin
 * (resolveUaLoginTarget dot2967/2976) được cắt, còn deep-link
 * trang kèm ?access_token=… qua middleware adopt, ?next= của
 * sso-adopt/LoginForm và x-legacy-next gọi thẳng handler đều giữ
 * token phiên SSO trong Location/next/history/Referer. Đích trang
 * không bao giờ cần access_token (token chỉ trình ở UALogin/
 * cookie) nên cắt mọi case/fold ſ, khóa percent-encoded (kể cả
 * double-encoded/đệm khoảng trắng), ở query/fragment, cặp ngăn
 * ';' và matrix-param ';access_token=' trong path. Cắt trên chuỗi
 * thô để giữ nguyên mã hoá/thứ tự tham số còn lại.
 */
function isAccessTokenPair(pair: string): boolean {
  const eq = pair.indexOf('=');
  const rawKey = eq === -1 ? pair : pair.slice(0, eq);
  let key = rawKey;
  for (let i = 0; i < 3 && key.includes('%'); i += 1) {
    try {
      const decoded = decodeURIComponent(key);
      if (decoded === key) break;
      key = decoded;
    } catch {
      break;
    }
  }
  return key.trim().toLowerCase().replace(/ſ/g, 's') === 'access_token';
}

function stripAccessTokenParams(raw: string): {
  value: string;
  changed: boolean;
} {
  if (!raw) return { value: raw, changed: false };
  let changed = false;
  const pairs: string[] = [];
  for (const pair of raw.split('&')) {
    const kept = pair.split(';').filter((sub) => {
      if (isAccessTokenPair(sub)) {
        changed = true;
        return false;
      }
      return sub !== '';
    });
    if (kept.length > 0) pairs.push(kept.join(';'));
  }
  return { value: pairs.join('&'), changed };
}

function stripAccessTokenFromHash(raw: string): {
  value: string;
  changed: boolean;
} {
  if (!raw) return { value: raw, changed: false };
  const q = raw.indexOf('?');
  if (q !== -1) {
    const params = stripAccessTokenParams(raw.slice(q + 1));
    if (!params.changed) return { value: raw, changed: false };
    const prefix = raw.slice(0, q);
    return {
      value: params.value ? `${prefix}?${params.value}` : prefix,
      changed: true,
    };
  }
  if (!raw.includes('=')) return { value: raw, changed: false };
  return stripAccessTokenParams(raw);
}

export function stripAccessTokenFromTarget(target: string): string {
  const hashIdx = target.indexOf('#');
  const beforeHash = hashIdx === -1 ? target : target.slice(0, hashIdx);
  const hash = hashIdx === -1 ? '' : target.slice(hashIdx + 1);
  const queryIdx = beforeHash.indexOf('?');
  const rawPath = queryIdx === -1 ? beforeHash : beforeHash.slice(0, queryIdx);
  const query = queryIdx === -1 ? '' : beforeHash.slice(queryIdx + 1);
  // Matrix-param trong path: /to-chuc;access_token=… (segment đầu
  // của mỗi đoạn là tên route, các phần ';' sau là tham số).
  let pathChanged = false;
  const path = rawPath
    .split('/')
    .map((segment) => {
      if (!segment.includes(';')) return segment;
      const [head, ...params] = segment.split(';');
      const kept = params.filter((sub) => {
        if (isAccessTokenPair(sub)) {
          pathChanged = true;
          return false;
        }
        return sub !== '';
      });
      return kept.length > 0 ? `${head};${kept.join(';')}` : head;
    })
    .join('/');
  const strippedQuery = stripAccessTokenParams(query);
  const strippedHash = stripAccessTokenFromHash(hash);
  if (!pathChanged && !strippedQuery.changed && !strippedHash.changed) {
    return target;
  }
  return (
    `${path}${strippedQuery.value ? `?${strippedQuery.value}` : ''}` +
    `${strippedHash.value ? `#${strippedHash.value}` : ''}`
  );
}

/**
 * Đích redirect sau adopt/login — CHỈ path tương đối cùng origin.
 * `/`, `/to-chuc`, `/du-lieu-co-ban/danh-muc-thuoc?x=1` được; URL tuyệt
 * đối, `//evil`, backslash, khoảng trắng/control (kể cả `/\t/evil`,
 * CRLF chèn header Location), dot-segment/encoded tạo `//` sau chuẩn
 * hoá (`/..//evil`, `/%2f%2fevil`, dot-2684), đích endpoint auth
 * `/api/auth/*` (loop sso-adopt/hủy phiên, dot-2714) → `/`.
 */
export function resolveAdoptTarget(next: string | null | undefined): string {
  if (!next) return '/';
  if (!next.startsWith('/') || next.startsWith('//')) return '/';
  // eslint-disable-next-line no-control-regex
  if (/[\\\s\u0000-\u001f\u007f]/.test(next)) return '/';
  // dot-2684: lớp decode/chuẩn hoá phía sau (router.push, Location,
  // proxy) có thể biến đích trông-nội-bộ thành host ngoài:
  // - dot-segment `/..//evil`, `/.//evil`, `/%2e%2e//evil` chuẩn hoá
  //   thành path `//evil` (WHATWG URL) — một số client giải tiếp
  //   thành host evil.
  // - slash/backslash/control mã hoá trong PATH (`/%2f%2fevil`,
  //   `/%5cevil`, `/%09/evil`) decode thành `//`/`/\`/tab.
  // Chỉ kiểm path (trước ?/#): encoded trong query là dữ liệu tìm
  // kiếm hợp lệ, giữ nguyên. Mã hoá hỏng (%zz) fail-closed về `/`.
  const path = next.split(/[?#]/)[0];
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(path);
  } catch {
    return '/';
  }
  if (decodedPath.startsWith('//') || decodedPath.startsWith('/\\')) return '/';
  // eslint-disable-next-line no-control-regex
  if (/[\\\s\u0000-\u001f\u007f]/.test(decodedPath)) return '/';
  try {
    if (new URL(next, 'http://local.invalid').pathname.startsWith('//')) return '/';
    // dot-2691: tổ hợp encoded dot-segment + encoded slash
    // (`/%2e%2e/%2fevil`, `/..%2f%2fevil`, `/a/%2e%2e/%2fevil`)
    // decode một lớp thành `/..//evil` — chuẩn hoá chuỗi gốc không
    // thấy `//` (pathname `/%2fevil`), phải chuẩn hoá cả decodedPath
    // mới lộ path `//evil` mà lớp decode phía sau giải thành host
    // ngoài. Đích nội bộ (`/a/b/../c`, `/a/%2e%2e/c`) chuẩn hoá
    // không bắt đầu `//` nên giữ nguyên.
    if (new URL(decodedPath, 'http://local.invalid').pathname.startsWith('//')) return '/';
    // dot-2714: đích trỏ thẳng endpoint auth không phải deep link
    // trang — sso-adopt tự redirect về chính nó là vòng lặp vô hạn
    // (mỗi vòng validate Redis + slide session), return-sso-home
    // hủy phiên vừa mint (logout CSRF qua return-url), còn lại là
    // API 405/JSON. Middleware chỉ đặt next=<page path> nên chặn
    // /api/auth/* không mất luồng hợp lệ nào. So trên path đã
    // decode + chuẩn hoá dot-segment, gộp slash thừa và không
    // phân biệt hoa/thường (proxy/router có thể chuẩn hoá tiếp).
    const normalizedPath = new URL(decodedPath, 'http://local.invalid')
      .pathname.replace(/\/{2,}/g, '/')
      .toLowerCase();
    if (
      normalizedPath === '/api/auth' ||
      normalizedPath.startsWith('/api/auth/')
    ) {
      return '/';
    }
    // dot-2962 (r168 X-34 UALogin blocker): đích là action Login MVC
    // cũ (/Login/UALogin?access_token=…, OutLogin, ReturnSSOHome,
    // CheckLogin, GetUALoginAddres, GetAuthCode, GetWebClientIp,
    // Index) không phải deep link trang — trước đây middleware adopt
    // đặt next=<path gốc> nên mint xong 302 quay lại chính
    // /Login/UALogin kèm access_token (404/vòng + token lọt vào
    // next/history). Chặn mọi /login/<action> về `/`; /login trần
    // (trang Next) vẫn giữ. Middleware xử lý riêng từng action cũ
    // (xem legacy-route-redirects.ts) trước khi tới adopt.
    if (normalizedPath.startsWith('/login/')) {
      return '/';
    }
  } catch {
    return '/';
  }
  // dot-2986: đích hợp lệ vẫn phải sạch access_token trước khi
  // thành Location/next (xem stripAccessTokenFromTarget).
  return stripAccessTokenFromTarget(next);
}

/**
 * Đích adopt lấy từ request — theo thứ tự: header `x-adopt-next` do
 * middleware ghi đè, rồi query `next`, rồi `next` trong URL thô. Cả ba
 * đều qua resolveAdoptTarget (chống open-redirect).
 *
 * Bối cảnh (fix deep link dot-91): middleware rewrite sang
 * `/api/auth/sso-adopt?next=<đường gốc>` làm mất `next` ở
 * `req.nextUrl.searchParams` — deep link rơi về `/` (route handler đọc
 * `req.nextUrl` là URL gốc pre-rewrite).
 * dot-2701: header phải thắng hai kênh query. Khi rewrite, cả
 * `req.nextUrl` lẫn URL thô đều là URL page gốc, nên deep link có
 * query `next` riêng của page (`/to-chuc?next=/vai-tro`) trước đây bị
 * query đó chiếm đích adopt (mất deep link, hoặc rơi `/` khi query
 * độc) — header là kênh sạch duy nhất vì middleware set ghi đè header
 * client khi rewrite page. Gọi thẳng route adopt thì client tự đặt
 * được header, nhưng đích vẫn qua resolveAdoptTarget (chỉ path nội bộ)
 * nên không mở thêm bề mặt so với tự đặt query `next`. Header có mặt
 * mà độc -> `/` fail-closed, không rơi xuống query.
 */
export function adoptTargetFromRequest(req: {
  nextUrl: { searchParams: URLSearchParams };
  url: string;
  headers: { get(name: string): string | null };
}): string {
  const fromHeader = req.headers.get('x-adopt-next');
  if (fromHeader) return resolveAdoptTarget(fromHeader);
  const fromNextUrl = req.nextUrl.searchParams.get('next');
  if (fromNextUrl) return resolveAdoptTarget(fromNextUrl);
  try {
    const fromRawUrl = new URL(req.url).searchParams.get('next');
    if (fromRawUrl) return resolveAdoptTarget(fromRawUrl);
  } catch {
    // URL thô không parse được — không còn kênh nào, về `/`.
  }
  return '/';
}

/** SSO mặc định local — đúng host-bound 127.0.0.1, không localhost. */
export const DEFAULT_SSO_LOGIN_URL = 'http://127.0.0.1:5208/Login/Index';

/**
 * URL trang đăng nhập chung (A096 ReturnSSOHome phía hiển thị: gốc
 * redirect SSOHomeHost đã cấu hình, thiếu thì về Login/Index).
 * NEXT_PUBLIC_SSO_URL là cấu hình vận hành nhưng vẫn fail-closed:
 * chỉ http/https, không userinfo, không query/hash; sai/thiếu →
 * mặc định 127.0.0.1:5208. Path prefix (nếu có) được giữ, slash
 * thừa ở cuối bị cắt để không ra `//Login/Index`.
 */
function parseSsoBaseUrl(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  // dot-2684: backslash thô bị URL parser của scheme đặc biệt lặng lẽ
  // đổi thành '/' (`http://host\@evil` -> path `/@evil`) — cấu hình
  // chứa backslash là sai/độc, fail-closed thay vì đoán ý vận hành.
  if (raw.includes('\\')) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  // dot-2684: prefix `//...` fail-closed (một số client giải
  // `http://host//evil/Login` lệch host). Query/hash vẫn bỏ như
  // dot-2475 (chủ đích: host lấy từ config, query bị cắt nên không
  // giấu được đích chuyển hướng).
  if (url.pathname.startsWith('//')) return null;
  const prefix = url.pathname.replace(/\/+$/, '');
  return `${url.origin}${prefix}`;
}

export function resolveSsoLoginUrl(raw: string | null | undefined): string {
  const base = parseSsoBaseUrl(raw);
  return base ? `${base}/Login/Index` : DEFAULT_SSO_LOGIN_URL;
}

/**
 * Trang chủ SSO cho A096 ReturnSSOHome (route return-sso-home):
 * gốc Redirect(SSOHomeHost), thiếu cấu hình -> Login/Index của cổng.
 * Khác resolveSsoLoginUrl (hiển thị, có mặc định local), ở đây
 * sai/thiếu trả null để route về /login đúng gốc, không tự đoán host
 * khi vận hành chưa cấu hình SSO_URL.
 */
export function resolveSsoHomeUrl(raw: string | null | undefined): string | null {
  const base = parseSsoBaseUrl(raw);
  return base ? `${base}/` : null;
}

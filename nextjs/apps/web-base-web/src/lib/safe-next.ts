/**
 * Có ký tự điều khiển/khoảng trắng hay không — tập cũ
 * U+0000..U+0020 và U+007F (dot-3415), vòng 18 S5 siết thêm
 * dải điều khiển C1 U+0080..U+009F (kể cả NEL U+0085) vốn lọt
 * qua tập cũ. Vòng 24 S5 siết thêm khoảng trắng Unicode
 * (NBSP U+00A0, U+1680, U+2000..U+200A, tách dòng/đoạn
 * U+2028/U+2029, U+202F, U+205F, U+3000, BOM U+FEFF) — đích
 * nội bộ hợp lệ không chứa các ký tự này dạng thô (query thật
 * đi dạng mã hóa phần trăm), nên gặp là đích bẩn. Kiểm tra
 * theo mã ký tự thay cho biểu thức chính quy chứa ký tự điều
 * khiển, vốn bị luật lint `no-control-regex` chặn khi dựng
 * bản; ngữ nghĩa fail-closed, không nới lỏng.
 */
function hasControlOrSpace(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (
      code <= 0x20 ||
      (code >= 0x7f && code <= 0x9f) ||
      code === 0x00a0 ||
      code === 0x1680 ||
      (code >= 0x2000 && code <= 0x200a) ||
      code === 0x2028 ||
      code === 0x2029 ||
      code === 0x202f ||
      code === 0x205f ||
      code === 0x3000 ||
      code === 0xfeff
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Vùng cấm của phần đường dẫn và phần đường dẫn đã chuẩn hóa
 * đoạn `.`/`..` (kể cả dạng mã hóa
 * `%2e` mà bộ phân tích URL coi là dấu chấm) và giải mã phần
 * trăm một lần, chỉ để kiểm tra — đích hợp lệ vẫn trả nguyên
 * văn. Vòng 18 S5: kiểm tra trên chuỗi thô để lọt
 * `/co-so/../api/auth/logout` (trình duyệt/Next chuẩn hóa thành
 * `/api/auth/logout`, tự đăng xuất phiên vừa mint),
 * `/..//host-la` (thành `//host-la`) và dấu phân cách mã hóa
 * `%2f`/`%5c`. Chuỗi truy vấn không giải mã ở đây nên từ khóa
 * mã hóa trong query vẫn giữ nguyên; giải mã lỗi (phần trăm
 * cụt) là đích bẩn -> null để caller về `/`.
 */
function isForbiddenPathname(pathname: string): boolean {
  if (
    hasControlOrSpace(pathname) ||
    pathname.startsWith('//') ||
    pathname.includes('\\') ||
    pathname === '/login' ||
    pathname.startsWith('/login/') ||
    pathname === '/api' ||
    pathname.startsWith('/api/')
  ) {
    return true;
  }
  // Vòng 19 S5: đoạn kèm tham số `;` (path param) — một số proxy
  // bỏ phần `;...` khi chuẩn hóa rồi mới định tuyến, nên đoạn
  // `..;`/`.;` có thể thành đoạn chấm thật và `/login;...`,
  // `/api;...` thành vùng cấm sau proxy. Chỉ cấm khi phần trước
  // `;` đúng là đoạn chấm hoặc đoạn đầu login/api; dấu `;` hợp
  // lệ ở đoạn khác (vd `/du-lieu;tab=1`) vẫn giữ nguyên.
  const segments = pathname.split('/');
  for (let i = 0; i < segments.length; i += 1) {
    const base = segments[i].split(';', 1)[0];
    if (base === '.' || base === '..') {
      if (segments[i].includes(';')) return true;
    } else if (i === 1 && (base === 'login' || base === 'api')) {
      if (segments[i].includes(';')) return true;
    }
  }
  return false;
}

function normalizedDecodedPathname(next: string): string | null {
  let pathname: string;
  try {
    pathname = new URL(next, 'http://ohis.invalid').pathname;
  } catch {
    return null;
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  // Kiểm tra cả dạng vừa giải mã lẫn dạng chuẩn hóa cuối: giải
  // mã có thể mới lộ đoạn `..` (vd `/co-so%2f..%2flogin` thành
  // `/co-so/../login`, chuẩn hóa cuối mới ra `/login`), và
  // ngược lại `/login%2f..` giải mã là `/login/..` dù chuẩn hóa
  // cuối về `/` — tầng nào chạm vùng cấm cũng từ chối, không
  // đoán tầng nào trình duyệt/Next sẽ áp trước.
  if (isForbiddenPathname(decoded)) return null;
  let normalized: string;
  try {
    normalized = new URL(decoded, 'http://ohis.invalid').pathname;
  } catch {
    return null;
  }
  return isForbiddenPathname(normalized) ? null : normalized;
}

/**
 * Đích chuyển hướng sau đăng nhập/nhận phiên — chỉ path tương đối
 * cùng origin (dot-3395, vòng 9 slice 2/6, họ F1 L1).
 *
 * Trước dot-3395 luật này chỉ nằm trong sso-adopt (route adopt áp
 * đúng) còn LoginForm đẩy thẳng `searchParams.get('next')` vào
 * router.push: liên kết `/login?next=https://...` hoặc
 * `next=//host-la` đăng nhập xong là rời cổng sang host lạ
 * (open-redirect), `next=/api/auth/return-sso-home` còn tự hủy
 * phiên vừa mint. Helper thuần (không import Redis/session) để cả
 * client LoginForm lẫn server sso-adopt dùng chung một luật:
 * - Chỉ `/...` tương đối; tuyệt đối, `//host`, backslash -> `/`.
 * - Ký tự điều khiển/khoảng trắng (kể cả CRLF đã giải mã từ query)
 *   -> `/`: không để đích bẩn lọt vào header Location/router.
 * - `/login` (kể cả query/hash/subpath) -> `/`: đã đăng nhập mà
 *   quay lại biểu mẫu là vòng lặp khó hiểu.
 * - `/api/...` -> `/`: đích sau đăng nhập là trang, không phải
 *   endpoint (tránh GET tự hủy phiên/đăng xuất qua liên kết next).
 * - Vòng 18 S5: hai luật trên áp cả trên đường dẫn đã chuẩn hóa
 *   đoạn `.`/`..` và giải mã một lần (xem
 *   normalizedDecodedPathname), nên dạng lách qua đoạn chấm hay
 *   dấu phân cách mã hóa cũng về `/`.
 * - Vòng 19 S5: đoạn chấm/login/api kèm tham số `;` (path param,
 *   kể cả `%3b`) cũng về `/` — proxy có thể bỏ `;...` khi chuẩn
 *   hóa; dấu `;` ở đoạn hợp lệ khác vẫn giữ nguyên.
 * - Vòng 24 S5: khoảng trắng Unicode (NBSP, U+2000..U+200A,
 *   U+2028/U+2029, U+3000, BOM) thô lẫn dạng mã hóa cũng về `/`.
 * - Vòng 30 S5: đích vượt trần SAFE_NEXT_MAX_LENGTH cũng về
 *   `/` — không để đích dài bất thường vào Location/router.
 */
/**
 * Vòng 30 S5: trần độ dài đích chuyển hướng. Đích nội bộ thật
 * (đường dẫn + truy vấn lọc danh mục) ngắn hơn nhiều; đích dài
 * bất thường đi nguyên văn vào header Location/router sau đăng
 * nhập/nhận phiên làm header phình và có thể bị proxy cắt cụt
 * thành đích khác — vượt trần về `/` như đích bẩn.
 */
export const SAFE_NEXT_MAX_LENGTH = 2048;

export function resolveSafeNextPath(next: string | null | undefined): string {
  if (!next || next.length > SAFE_NEXT_MAX_LENGTH) return '/';
  if (hasControlOrSpace(next)) return '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) {
    return '/';
  }
  if (normalizedDecodedPathname(next) === null) return '/';
  return next;
}

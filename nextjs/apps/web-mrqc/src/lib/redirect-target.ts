/**
 * Đích redirect sau đăng nhập/adopt — CHỈ cho path tương đối cùng origin.
 * `/`, `/ho-so`, `/ho-so/xem-truoc?zyh=1` được; `https://...`, `//evil`,
 * backslash, chuỗi rỗng → `/`. Module thuần (không import server) để cả
 * LoginForm phía client và route adopt phía server dùng chung một luật,
 * không mở open-redirect qua `?next=` (dot-1608). dot-1616: từ chối mọi
 * ký tự điều khiển (U+0000–U+001F, U+007F) ở bất kỳ vị trí nào — WHATWG
 * URL parser loại bỏ tab/LF/CR nên `/<TAB>/evil.example` từng qua guard
 * rồi được giải thành `http://evil.example/` (bypass verify dot-1608).
 *
 * Vòng 35 S1 (residual vòng 34, mẫu web-base-web safe-next): đích còn
 * phải tránh vòng lặp adopt/login và dạng lách mã hóa. Trước đây
 * `/login?next=...`, `/api/auth/sso-adopt?next=...` (adopt xong quay
 * lại adopt/login), `/%2f%2fhost-la`, `/%5chost-la` và
 * `/ho-so/../login` đều qua guard nguyên văn; tầng chuẩn hóa phía
 * trình duyệt/Next/proxy giải chúng thành đích khác đích đã kiểm.
 * Nay phần đường dẫn được giải mã phần trăm một lần + chuẩn hóa đoạn
 * `.`/`..` chỉ để kiểm tra (đích hợp lệ vẫn trả nguyên văn): vùng cấm
 * `/login`, `/api` (kể cả subpath, đoạn đầu kèm param `;` mà proxy có
 * thể bỏ khi chuẩn hóa), `//`, backslash hay ký tự điều khiển/khoảng
 * trắng lộ ra sau giải mã đều fail-closed về `/`. Thêm trần độ dài
 * và khoảng trắng Unicode/C1 vào tập ký tự bẩn: đích nội bộ thật
 * không chứa các ký tự này dạng thô (query thật đi dạng mã hóa phần
 * trăm), đích dài bất thường vào Location/router có thể bị proxy
 * cắt cụt thành đích khác.
 */

/** Trần độ dài đích chuyển hướng (mẫu web-base-web vòng 30 S5). */
export const REDIRECT_TARGET_MAX_LENGTH = 2048;

function hasControlOrSpace(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    // dot-1616/dot-1996: ký tự điều khiển U+0000–U+001F/U+007F.
    if (code <= 0x1f || code === 0x7f) return true;
    if (
      code === 0x20 ||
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
  // Đoạn kèm tham số `;` (path param): proxy có thể bỏ phần `;...`
  // khi chuẩn hóa rồi mới định tuyến, nên `/login;...`, `/api;...`
  // và đoạn chấm kèm `;` có thể thành vùng cấm/đoạn chấm thật sau
  // proxy; dấu `;` ở đoạn hợp lệ khác vẫn giữ nguyên.
  const segments = pathname.split('/');
  for (let i = 0; i < segments.length; i++) {
    const base = segments[i].split(';', 1)[0];
    if (
      segments[i].includes(';') &&
      (base === '.' || base === '..' || (i === 1 && (base === 'login' || base === 'api')))
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Kiểm phần đường dẫn sau giải mã một lần và sau chuẩn hóa đoạn
 * chấm — giải mã có thể mới lộ `..` (vd `/ho-so%2f..%2flogin` thành
 * `/ho-so/../login`, chuẩn hóa cuối mới ra `/login`), và ngược lại
 * `/login%2f..` giải mã là `/login/..` dù chuẩn hóa cuối về `/`;
 * tầng nào chạm vùng cấm cũng từ chối. Giải mã lỗi (phần trăm cụt)
 * là đích bẩn. Chuỗi truy vấn không giải mã ở đây nên từ khóa mã
 * hóa trong query giữ nguyên.
 */
function isSafePathname(next: string): boolean {
  let pathname: string;
  try {
    pathname = new URL(next, 'http://ohis.invalid').pathname;
  } catch {
    return false;
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  if (isForbiddenPathname(decoded)) return false;
  let normalized: string;
  try {
    normalized = new URL(decoded, 'http://ohis.invalid').pathname;
  } catch {
    return false;
  }
  return !isForbiddenPathname(normalized);
}

export function resolveAdoptTarget(next: string | null | undefined): string {
  if (!next || next.length > REDIRECT_TARGET_MAX_LENGTH) return '/';
  if (hasControlOrSpace(next)) return '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  if (!isSafePathname(next)) return '/';
  return next;
}

/**
 * Đích redirect sau đăng nhập/adopt — CHỈ path tương đối cùng origin.
 * `/`, `/tong-quan?x=1` được; `https://...`, `//evil`, backslash,
 * chuỗi rỗng -> `/` (chống open-redirect qua `?next=`).
 * dot-1621: chứa ký tự điều khiển/khoảng trắng (\u0000-\u0020, gồm
 * tab/LF/CR/space) -> `/` — URL parser xoá tab/LF/CR nên
 * `/\t/evil.example` thành `http://evil.example/` (bypass dot-1611).
 * dot-1611: tách khỏi sso-adopt (server-only, kéo ioredis) để LoginForm
 * client dùng cùng một luật — trước đây LoginForm `router.push(next)`
 * thẳng, `?next=//evil`/`https://evil` lọt.
 */
export function resolveSafeNextPath(next: string | null | undefined): string {
  // dot-1633: runtime không phải chuỗi (cast từ envelope/header lạ) không
  // crash .startsWith; DEL/C1 control (\u007f-\u009f) cũng từ chối như
  // \u0000-\u0020 — không để ký tự điều khiển lọt vào Location/router.
  if (typeof next !== 'string' || !next) return '/';
  if (/[\u0000-\u0020]/.test(next)) return '/';
  if (/[\u007f-\u009f]/.test(next)) return '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}

/**
 * Mã hóa Location header: CHỈ ký tự ngoài ASCII (tiếng Việt) thành %XX
 * UTF-8 để Headers không ném ByteString TypeError. KHÔNG dùng encodeURI:
 * encodeURI mã hóa cả '%' thành %25 nên đích đã mã hóa sẵn bị mã hóa
 * hai lần — '/nguoi-dung/a%20b' thành a%2520b (tra sai account) và
 * loginLocation '/login?next=%2Fca-truc' thành next=%252Fca-truc,
 * LoginForm đọc next='%2Fca-truc' -> resolveSafeNextPath trả '/' mất
 * deep-link mọi luồng sso-adopt chưa có session (verify dot-1633 FAIL,
 * vá dot-1637). %XX/query/hash ASCII giữ nguyên từng ký tự.
 */
export function encodeRedirectLocation(location: string): string {
  // Cờ u để emoji (cặp surrogate) mã hóa theo code point; surrogate
  // đơn lẻ runtime lạ -> ký tự thay thế, không ném URIError.
  return location.replace(/[^\x00-\x7F]/gu, (c) => {
    try {
      return encodeURIComponent(c);
    } catch {
      return '%EF%BF%BD';
    }
  });
}

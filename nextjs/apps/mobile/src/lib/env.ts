/**
 * Env cho app mobile (Expo public env — KHÔNG chứa secret).
 *
 * - `EXPO_PUBLIC_BASE_API_URL`: BaseAPI .NET. Mặc định `http://127.0.0.1:7001`
 *   (chạy trên máy dev / emulator). Trên máy thật phải đổi sang IP LAN của máy
 *   chạy BaseAPI — 127.0.0.1 trên điện thoại là chính điện thoại đó.
 * - `EXPO_PUBLIC_BASE_API_APP_ID`: AppId gửi kèm envelope CheckPwd.
 *   Mặc định `His.SSO` (AppId của SSO, đã verify live ở P2: CheckPwd với
 *   AppId=His.SSO trả 10000). AppId riêng cho mobile CHƯA verify live —
 *   cần 1 lần login thật để xác nhận sau khi cài dep (xem docs/auth.md).
 * - `EXPO_PUBLIC_SSO_URL`: SSO .NET, chỉ dùng để mở link đăng nhập web.
 * - `EXPO_PUBLIC_SETT_API_URL`: Sett.API .NET (tokenless, không cần JWT).
 *   Mặc định `http://127.0.0.1:7002`. Trên máy thật phải đổi sang IP LAN của
 *   máy chạy Sett.API — như BaseAPI ở trên.
 *
 * KHÔNG có secret nào ở đây: không AppSecret, không JWT, không mật khẩu.
 */
export function baseApiUrl(): string {
  const v = process.env.EXPO_PUBLIC_BASE_API_URL;
  return (v && v.trim() !== '' ? v : 'http://127.0.0.1:7001').replace(/\/+$/, '');
}

export function settApiUrl(): string {
  const v = process.env.EXPO_PUBLIC_SETT_API_URL;
  return (v && v.trim() !== '' ? v : 'http://127.0.0.1:7002').replace(/\/+$/, '');
}

export function baseApiAppId(): string {
  const v = process.env.EXPO_PUBLIC_BASE_API_APP_ID;
  return v && v.trim() !== '' ? v : 'His.SSO';
}

export function ssoUrl(): string {
  const v = process.env.EXPO_PUBLIC_SSO_URL;
  return (v && v.trim() !== '' ? v : 'http://127.0.0.1:5208').replace(/\/+$/, '');
}

/** Env server-side cho BFF. Lỗi rõ ràng nếu thiếu — không default lén sang host khác. */
import { hasControlChar } from './text-normalize';
// dot-1597: env URL/AppId/tài khoản đệm trim, chỉ-khoảng-trắng =
// thiếu/mặc định (trước: URL đệm fetch lỗi, AppId trắng gửi nguyên
// văn). Mật khẩu/secret giữ nguyên văn — chỉ trắng mới coi thiếu.
function envTrimmed(name: string): string {
  return (process.env[name] ?? '').trim();
}
function envUrl(name: string, example: string): string {
  const v = envTrimmed(name);
  if (!v) throw new Error(`Thiếu cấu hình ${name} (vd ${example})`);
  // dot-1631: URL có ?query/#fragment/userinfo hoặc scheme lạ từng
  // ghép thành 'http://host?x=1/api/...' fetch sai đích im lặng;
  // chặn ngay lúc đọc cấu hình. Path tiền tố (reverse proxy) vẫn nhận.
  let parsed: URL;
  try {
    parsed = new URL(v);
  } catch {
    throw new Error(`Cấu hình ${name} không phải URL hợp lệ (vd ${example})`);
  }
  const allowed =
    name === 'REDIS_URL'
      ? ['redis:', 'rediss:']
      : ['http:', 'https:'];
  // dot-1652: '?'/'#' rỗng và '@' rỗng qua được parsed.search/hash/
  // username (đều '') nhưng ghép '/api/...' phía sau thành query/
  // fragment nuốt mất path; khoảng trắng/backslash trong URL cũng
  // được URL parser nuốt/đổi nghĩa trong khi chuỗi thô trả về giữ
  // nguyên nên fetch sai đích. Chặn trên chuỗi thô.
  const authority = v.split('://')[1]?.split('/')[0] ?? '';
  if (
    !allowed.includes(parsed.protocol) ||
    !parsed.hostname ||
    parsed.search !== '' ||
    parsed.hash !== '' ||
    parsed.username !== '' ||
    parsed.password !== '' ||
    v.includes('?') ||
    v.includes('#') ||
    // dot-2005: hasControlChar (charCode) thay phần ký tự điều
    // khiển trong regex cũ (lint no-control-regex) — hợp với
    // [\s\\] vẫn chặn đúng khoảng trắng/backslash/control như cũ.
    /[\s\\]/.test(v) ||
    hasControlChar(v) ||
    authority.includes('@')
  ) {
    throw new Error(`Cấu hình ${name} không hợp lệ (vd ${example})`);
  }
  // dot-1662: trả URL đã chuẩn hoá của parser thay chuỗi thô —
  // '/a/../b', host hoa, cổng mặc định từng giữ nguyên văn rồi
  // ghép path phía sau thành đích khác dự định của cấu hình.
  return parsed.href.replace(/\/+$/, '');
}
export function baseApiUrl(): string {
  return envUrl('BASE_API_URL', 'http://127.0.0.1:7001');
}
export function baseApiAppId(): string {
  return envTrimmed('BASE_API_APP_ID') || 'HIS.BaseAPI';
}
export function ssoUrl(): string {
  return envUrl('SSO_URL', 'http://127.0.0.1:5208');
}
/** AuthCenter (8015) — cấp JWT theo user thật (GetUserToken, dot-54 #59). */
export function authCenterUrl(): string {
  return envUrl('AUTHCENTER_URL', 'http://127.0.0.1:8015');
}
/** WebAPI.Manage — central API (port 8016, dot-72 #89: tra cứu LIS / PACS). */
export function manageApiUrl(): string {
  return envUrl('MANAGE_API_URL', 'http://127.0.0.1:8016');
}
/** CIS.API — dữ liệu khám tra cứu (port 5334, dot-76 E4/E5). */
export function cisApiUrl(): string {
  return envUrl('CIS_API_URL', 'http://127.0.0.1:5334');
}
/**
 * Sett.API — cổng đọc chỉ-đọc (port 7002, dot-110 #121): BFF CIS gọi
 * `POST api/PatientAnon/InHosPatientQuery` tokenless để lấy danh sách
 * nội trú (cùng endpoint web-sett đã wire ở #49). Sett.API KHÔNG có auth
 * middleware — các route PatientAnon đều [IgnoreTokenDecrypt], không yêu
 * cầu JWT/token (xem web-sett src/lib/settapi.ts).
 */
export function settApiUrl(): string {
  return envUrl('SETT_API_URL', 'http://127.0.0.1:7002');
}
/**
 * Tài khoản dịch vụ cho BFF gọi CIS.API Auth/GetToken (dot-76, đường (b)).
 * Credential chỉ nằm ở env do người triển khai cấp (vd source từ file env
 * mode 600 ngoài repo) — KHÔNG commit, KHÔNG ghi log. BFF tự MD5 mật khẩu
 * lúc gọi GetToken; token GUID chỉ giữ in-memory server-side.
 */
export function svcNextjsAccount(): string {
  const v = envTrimmed('SVC_NEXTJS_ACCOUNT');
  if (!v) throw new Error('Thiếu cấu hình SVC_NEXTJS_ACCOUNT (tài khoản dịch vụ BFF)');
  return v;
}
export function svcNextjsPassword(): string {
  const v = process.env.SVC_NEXTJS_PASSWORD;
  // dot-1607: chỉ-khoảng-trắng = thiếu như sessionSecret (trước đây
  // qua kiểm tra rồi MD5 chuỗi trắng gửi GetToken); đệm giữ nguyên văn.
  if (!v || v.trim() === '') throw new Error('Thiếu cấu hình SVC_NEXTJS_PASSWORD (mật khẩu tài khoản dịch vụ BFF)');
  return v;
}
export function sessionSecret(): string {
  const v = process.env.BFF_SESSION_SECRET;
  return v && v.trim() !== '' ? v : 'dev-only-change-me';
}

/** Redis chứa phiên SSO .NET (cùng Redis với stack .NET: 127.0.0.1:6379). */
export function redisUrl(): string {
  return envUrl('REDIS_URL', 'redis://127.0.0.1:6379');
}
/**
 * Mật khẩu Redis của stack (đã có trong ~/.redis.env, .NET dùng qua
 * RedisConfig__Connection). Tùy chọn ở code — nhưng trên VM này Redis bắt
 * buộc auth nên thiếu là adopt thất bại (về form login, không crash).
 */
export function redisPassword(): string {
  const v = process.env.REDIS_PASSWORD;
  // dot-1607: chỉ-khoảng-trắng = không mật khẩu (trước đây gửi chuỗi
  // trắng làm mật khẩu Redis -> auth fail); đệm giữ nguyên văn.
  return v && v.trim() !== '' ? v : '';
}

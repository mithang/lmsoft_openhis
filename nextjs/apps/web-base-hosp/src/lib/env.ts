/** Env server-side cho BFF. Lỗi rõ ràng nếu thiếu — không default lén sang host khác. */
export function baseApiUrl(): string {
  const v = process.env.BASE_API_URL;
  if (!v) throw new Error('Thiếu cấu hình BASE_API_URL (vd http://127.0.0.1:7001)');
  return v.replace(/\/+$/, '');
}
export function baseApiAppId(): string {
  // AppId Base HOSP đã verify trong Newtouch.HIS.Base.HOSP.Web/appsettings.json:20: "AppId": "newtouch.base.web"
  // (BusinessConfig). CheckPwd với AppId này là đường login của Base Web .NET 5238.
  return process.env.BASE_API_APP_ID || 'newtouch.base.web';
}
export function ssoUrl(): string {
  const v = process.env.SSO_URL;
  if (!v) throw new Error('Thiếu cấu hình SSO_URL (vd http://127.0.0.1:5208)');
  return v.replace(/\/+$/, '');
}
/** AuthCenter (8015) — cấp app-token cho BFF (dot-78: GetsysPatiAreaList + GetsysWardDeptRelation). */
export function authCenterUrl(): string {
  const v = process.env.AUTHCENTER_URL;
  if (!v) throw new Error('Thiếu cấu hình AUTHCENTER_URL (vd http://127.0.0.1:8015)');
  return v.replace(/\/+$/, '');
}
/** Sett.API (7002) — bệnh nhân nội trú InHosPatientQuery, tokenless (dot-78). */
export function settApiUrl(): string {
  const v = process.env.SETT_API_URL;
  if (!v) throw new Error('Thiếu cấu hình SETT_API_URL (vd http://127.0.0.1:7002)');
  return v.replace(/\/+$/, '');
}
/** WebAPI.Manage (8016) — danh mục thuốc / thu phí / vật tư BaseData (dot-81). */
export function manageApiUrl(): string {
  const v = process.env.MANAGE_API_URL;
  if (!v) throw new Error('Thiếu cấu hình MANAGE_API_URL (vd http://127.0.0.1:8016)');
  return v.replace(/\/+$/, '');
}
const DEV_SESSION_SECRET = 'dev-only-change-me';
/**
 * Secret phiên BFF (X-32 residual 2, dot-2529): production fail-closed —
 * thiếu BFF_SESSION_SECRET hoặc còn mặc định dev (giá trị ai cũng biết
 * trong repo) thì throw rõ ràng thay vì chạy với secret biết trước.
 * Ngoài production giữ mặc định dev để chạy local. Không đổi kiến trúc
 * SSO/session; caller hiện tại chưa có, guard khóa đường dùng sau này.
 * dot-2801 (X-09): trim trước khi so/trả (secret trắng hoặc dev đệm
 * trắng trước đây qua được production, phía ký identity lại trim nên
 * hai phía lệch nhau); production bắt buộc >=32 ký tự sau trim.
 */
export const BFF_SESSION_SECRET_MIN_LENGTH = 32;

export function sessionSecret(): string {
  const v = process.env.BFF_SESSION_SECRET?.trim() ?? '';
  if (process.env.NODE_ENV === 'production') {
    if (!v || v === DEV_SESSION_SECRET || v.length < BFF_SESSION_SECRET_MIN_LENGTH) {
      throw new Error(
        'Thiếu cấu hình BFF_SESSION_SECRET riêng cho production (không dùng mặc định dev)',
      );
    }
    return v;
  }
  return v || DEV_SESSION_SECRET;
}

/**
 * dot-2801 (X-09): secret được phép ký identity envelope — chỉ khi
 * đặt tường minh qua env, không phải mặc định dev (mọi môi trường:
 * staging đặt nhầm giá trị dev trong repo thì chữ ký ai cũng giả
 * được, tệ hơn không ký ở giai đoạn staged). Không đủ điều kiện
 * -> null (không ký), không throw để không vỡ luồng Base hiện tại
 * khi backend chưa verify.
 * dot-2822 (X-09, residual r147): trần >=32 áp mọi môi trường như
 * cookie phiên dot-2817 — ngoài production secret ngắn vẫn ký thì
 * identitySig trong envelope là oracle brute-force offline secret
 * yếu; staging đã đặt secret >=32 nên không đổi hành vi live, dev
 * secret ngắn lùi về unsigned staged thay vì chữ ký giả mạo được.
 */
export function identitySigningSecret(): string | null {
  const v = process.env.BFF_SESSION_SECRET?.trim() ?? '';
  if (!v || v === DEV_SESSION_SECRET) return null;
  if (v.length < BFF_SESSION_SECRET_MIN_LENGTH) return null;
  return v;
}
/**
 * dot-2813 (X-04/X-09): production thiếu BFF_SESSION_SECRET hợp lệ
 * là lỗi cấu hình tường minh (dot-2807 đặt ở session-identity-guard,
 * nay chuyển về env để base-api callBase tự chặn mọi caller trực
 * tiếp mà không vòng import; guard re-export giữ tương thích).
 * Ngoài production null (staged unsigned dev/test như cũ).
 */
export function productionIdentitySecretError(): string | null {
  if (process.env.NODE_ENV !== 'production') return null;
  if (identitySigningSecret()) return null;
  return 'Thiếu cấu hình BFF_SESSION_SECRET riêng cho production (không dùng mặc định dev)';
}
export function hospApiUrl(): string {
  const v = process.env.HOSP_API_URL;
  if (!v) throw new Error('Thiếu cấu hình HOSP_API_URL (vd http://127.0.0.1:5333)');
  return v.replace(/\/+$/, '');
}
export function svcNextjsAccount(): string {
  const v = process.env.SVC_NEXTJS_ACCOUNT;
  if (!v) throw new Error('Thiếu cấu hình SVC_NEXTJS_ACCOUNT (tài khoản dịch vụ cho BFF)');
  return v;
}
export function svcNextjsPassword(): string {
  const v = process.env.SVC_NEXTJS_PASSWORD;
  if (!v) throw new Error('Thiếu cấu hình SVC_NEXTJS_PASSWORD (mật khẩu tài khoản dịch vụ cho BFF)');
  return v;
}
/** Redis chứa phiên SSO .NET (cùng Redis với stack .NET: 127.0.0.1:6379). */
export function redisUrl(): string {
  const v = process.env.REDIS_URL;
  if (!v) throw new Error('Thiếu cấu hình REDIS_URL (vd redis://127.0.0.1:6379)');
  return v.replace(/\/+$/, '');
}
/**
 * Mật khẩu Redis của stack (đã có trong ~/workspace/.redis.env, .NET dùng qua
 * RedisConfig__Connection). Tùy chọn ở code — nhưng trên VM này Redis bắt
 * buộc auth nên thiếu là adopt thất bại (về form login, không crash).
 */
export function redisPassword(): string {
  return process.env.REDIS_PASSWORD || '';
}

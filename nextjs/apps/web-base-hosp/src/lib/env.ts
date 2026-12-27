/** Env server-side cho BFF. Lỗi rõ ràng nếu thiếu — không default lén sang host khác. */

/**
 * dot-2862 (review154 slice4b, X-04/X-09): env credential/URL được
 * trim hai đầu và fail-closed khi rỗng-sau-trim, nhất quán với
 * sessionSecret/identitySigningSecret (dot-2801). Trước đây
 * credential đệm trắng (lỗi cấu hình deploy thường gặp) bị gửi sai
 * nguyên văn, password chỉ-whitespace qua được cổng "đã cấu hình",
 * và URL getter chỉ cắt slash cuối nên scheme gõ nhầm vẫn được tin
 * làm đích BFF. Lỗi không echo giá trị env (URL có thể chứa
 * credential nhúng). Residual rotation: dual-credential/rotation
 * thật cần backend/AuthCenter chấp nhận song song + quy trình vận
 * hành — ngoài portal, không tự chế ở đây.
 */
function requiredTrimmed(name: string, hint: string): string {
  const v = process.env[name]?.trim() ?? '';
  if (!v) throw new Error(`Thiếu cấu hình ${name} (${hint})`);
  return v;
}

function requiredUrl(
  name: string,
  hint: string,
  protocols: readonly string[],
  allowUserinfo: boolean,
): string {
  const v = requiredTrimmed(name, hint);
  let parsed: URL;
  try {
    parsed = new URL(v);
  } catch {
    throw new Error(`Cấu hình ${name} không hợp lệ (${hint})`);
  }
  if (
    !protocols.includes(parsed.protocol) ||
    !parsed.hostname ||
    /\s/.test(v) ||
    (!allowUserinfo && (parsed.username || parsed.password))
  ) {
    throw new Error(`Cấu hình ${name} không hợp lệ (${hint})`);
  }
  return v.replace(/\/+$/, '');
}

function backendUrl(name: string, hint: string): string {
  return requiredUrl(name, hint, ['http:', 'https:'], false);
}

export function baseApiUrl(): string {
  return backendUrl('BASE_API_URL', 'vd http://127.0.0.1:7001');
}
export function baseApiAppId(): string {
  // AppId Base HOSP đã verify trong Newtouch.HIS.Base.HOSP.Web/appsettings.json:20: "AppId": "newtouch.base.web"
  // (BusinessConfig). CheckPwd với AppId này là đường login của Base Web .NET 5238.
  return process.env.BASE_API_APP_ID || 'newtouch.base.web';
}
export function ssoUrl(): string {
  return backendUrl('SSO_URL', 'vd http://127.0.0.1:5208');
}
/** AuthCenter (8015) — cấp app-token cho BFF (dot-78: GetsysPatiAreaList + GetsysWardDeptRelation). */
export function authCenterUrl(): string {
  return backendUrl('AUTHCENTER_URL', 'vd http://127.0.0.1:8015');
}
/** Sett.API (7002) — bệnh nhân nội trú InHosPatientQuery, tokenless (dot-78). */
export function settApiUrl(): string {
  return backendUrl('SETT_API_URL', 'vd http://127.0.0.1:7002');
}
/** WebAPI.Manage (8016) — danh mục thuốc / thu phí / vật tư BaseData (dot-81). */
export function manageApiUrl(): string {
  return backendUrl('MANAGE_API_URL', 'vd http://127.0.0.1:8016');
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
 * dot-2890 (review158 slice4, X-04/X-09): dual-secret window cho
 * rotation secret ký identitySig/hub ticket. Signer luôn chỉ ký
 * secret hiện tại (identitySigningSecret); verifier chấp nhận
 * hiện tại + `BFF_SESSION_SECRET_PREVIOUS` trong cửa sổ chuyển
 * đổi để envelope (±5 phút)/ticket (120s) ký secret cũ đang bay
 * không bị từ chối khi các tiến trình đổi secret lệch pha.
 * PREVIOUS đặt mà hỏng (<32/mặc định dev), trùng hiện tại, hoặc
 * có PREVIOUS mà thiếu hiện tại hợp lệ đều là lỗi cấu hình:
 * trả null (verifier fail-closed, productionIdentitySecretError
 * chặn trước upstream) thay vì âm thầm bỏ qua rồi tưởng cửa sổ
 * đang mở. Quy trình 3 pha + gỡ PREVIOUS: docs/
 * identity-sig-registry.md. Session cookie ký cùng secret hiện
 * tại không thuộc cửa sổ này (session.ts ngoài slice).
 */
export function identityVerificationSecrets(): string[] | null {
  const current = identitySigningSecret();
  const previousRaw =
    process.env.BFF_SESSION_SECRET_PREVIOUS?.trim() ?? '';
  if (!previousRaw) return current ? [current] : null;
  if (!current) return null;
  if (
    previousRaw === DEV_SESSION_SECRET ||
    previousRaw.length < BFF_SESSION_SECRET_MIN_LENGTH ||
    previousRaw === current
  ) {
    return null;
  }
  return [current, previousRaw];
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
  // dot-2890: PREVIOUS hỏng cũng là lỗi cấu hình production —
  // identityVerificationSecrets null khi hiện tại thiếu/hỏng
  // hoặc PREVIOUS đặt mà không hợp lệ (xem trên).
  if (identityVerificationSecrets()) return null;
  return 'Thiếu cấu hình BFF_SESSION_SECRET riêng cho production (không dùng mặc định dev)';
}
export function hospApiUrl(): string {
  return backendUrl('HOSP_API_URL', 'vd http://127.0.0.1:5333');
}
export function svcNextjsAccount(): string {
  return requiredTrimmed('SVC_NEXTJS_ACCOUNT', 'tài khoản dịch vụ cho BFF');
}
export function svcNextjsPassword(): string {
  return requiredTrimmed('SVC_NEXTJS_PASSWORD', 'mật khẩu tài khoản dịch vụ cho BFF');
}
/** Redis chứa phiên SSO .NET (cùng Redis với stack .NET: 127.0.0.1:6379). */
export function redisUrl(): string {
  // Userinfo được phép: redis://:password@host là dạng cấu hình
  // Redis hợp lệ (ioredis), khác backend HTTP ở trên.
  return requiredUrl('REDIS_URL', 'vd redis://127.0.0.1:6379', ['redis:', 'rediss:'], true);
}
/**
 * Mật khẩu Redis của stack (đã có trong ~/workspace/.redis.env, .NET dùng qua
 * RedisConfig__Connection). Tùy chọn ở code — nhưng trên VM này Redis bắt
 * buộc auth nên thiếu là adopt thất bại (về form login, không crash).
 */
export function redisPassword(): string {
  return process.env.REDIS_PASSWORD || '';
}

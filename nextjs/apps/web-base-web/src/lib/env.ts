/** Env server-side cho BFF. Lỗi rõ ràng nếu thiếu — không default lén sang host khác. */
export function baseApiUrl(): string {
  const v = process.env.BASE_API_URL;
  if (!v) throw new Error('Thiếu cấu hình BASE_API_URL (ví dụ: http://127.0.0.1:7001)');
  return v.replace(/\/+$/, '');
}
export function baseApiAppId(): string {
  // AppId Base Web đã verify trong Newtouch.HIS.Base.Web/appsettings.json: "AppId": "BASE.BASE"
  // (BusinessConfig). CheckPwd với AppId này là đường login của Base Web .NET 5238.
  return process.env.BASE_API_APP_ID || 'BASE.BASE';
}
export function ssoUrl(): string {
  const v = process.env.SSO_URL;
  if (!v) throw new Error('Thiếu cấu hình SSO_URL (ví dụ: http://127.0.0.1:5208)');
  return v.replace(/\/+$/, '');
}
/** AuthCenter (8015) — cấp JWT theo user thật (GetUserToken). */
export function authCenterUrl(): string {
  const v = process.env.AUTHCENTER_URL;
  if (!v) throw new Error('Thiếu cấu hình AUTHCENTER_URL (ví dụ: http://127.0.0.1:8015)');
  return v.replace(/\/+$/, '');
}
/** WebAPI.Manage — central API (port 8016, dot-62 #81: danh mục thuốc / thu phí). */
export function manageApiUrl(): string {
  const v = process.env.MANAGE_API_URL;
  if (!v) throw new Error('Thiếu cấu hình MANAGE_API_URL (ví dụ: http://127.0.0.1:8016)');
  return v.replace(/\/+$/, '');
}
const DEV_SESSION_SECRET = 'dev-only-change-me';

/**
 * Vòng 59 S1: nhận diện môi trường vận hành thật dùng chung
 * cho mọi chốt secret/phiên (lib/session.ts vòng 57 và hai
 * chốt trong file này) — giá trị NODE_ENV đã cắt khoảng
 * trắng, không phân biệt hoa-thường. Trước đây lib/session.ts
 * đã nhận biến thể ('Production', ' production ') nhưng
 * sessionSecret/productionIdentitySecretError ở đây vẫn so
 * đúng từng ký tự với 'production' nên cùng một cấu hình
 * lệch hoa-thường vừa bị session fail-closed vừa được hai
 * chốt này coi là ngoài vận hành thật (trả mặc định phát
 * triển, không báo lỗi cấu hình identity). Giá trị khác
 * ('development', 'test', 'staging', 'prod',
 * 'productionx', rỗng) không phải vận hành thật — không tự
 * đoán bí danh ngoài biến thể hoa-thường/trắng.
 *
 * Vòng 90 S1: residual vòng 89 — helper secret đã gấp đồng
 * dạng Cyrillic/Hy Lạp/chữ nhỏ-caps, bỏ dấu tổ hợp, gấp leet
 * mở rộng và ký tự vô hình, nhưng nhận diện môi trường vẫn
 * so đúng từng ký tự nên NODE_ENV giả dạng 'production'
 * bằng một chữ đồng dạng/có dấu/leet/vô hình (gõ nhầm layout
 * bàn phím, copy từ tài liệu, custom server đặt lệch) bị coi
 * là ngoài vận hành thật: mọi chốt secret/phiên cùng
 * fail-open (mặc định phát triển, phiên trần, cookie không
 * Secure) dù ý định cấu hình rõ ràng là vận hành thật. Nay
 * gấp NODE_ENV bằng đúng helper chuẩn hóa của chốt secret
 * vòng 89 rồi mới so mẫu: biến thể gấp về đúng 'production'
 * là vận hành thật, còn 'production' thật và giá trị phát
 * triển/kiểm thử hợp lệ ('development', 'test', 'staging',
 * 'prod', 'productionx', rỗng) giữ nguyên.
 */
export function isProductionEnv(): boolean {
  const value = process.env.NODE_ENV ?? '';
  return [false, true].some(
    (ambiguousAsL) =>
      foldConfusableValue(value, ambiguousAsL) === 'production',
  );
}
/**
 * dot-3382 (vòng 7 slice 1/6, mẫu web-base-hosp dot-2801/2822/
 * 2890): secret phiên BFF đồng thời là secret ký identitySig v2
 * cho envelope HOSP.API (lib/identity-sig.ts) — cùng giá trị với
 * BFF_SESSION_SECRET phía backend 5333 thì backend mới verify
 * được. Production fail-closed: thiếu secret, còn mặc định dev
 * (giá trị ai cũng biết trong repo) hoặc ngắn hơn 32 ký tự sau
 * trim đều throw rõ ràng thay vì chạy với secret biết trước/yếu.
 * Ngoài production giữ mặc định dev để chạy local. Giá trị
 * secret không bao giờ ghi log/echo.
 */
export const BFF_SESSION_SECRET_MIN_LENGTH = 32;

/**
 * Vòng 86 S1: nhận diện mặc định dev và mọi biến thể của nó
 * dùng chung cho ba chốt secret (sessionSecret/
 * identitySigningSecret ở file này, strongSessionSecret ở
 * lib/session.ts) — trước đây mỗi chốt chỉ so đúng từng ký
 * tự với mặc định rồi đếm độ dài >= 32, nên mặc định lặp
 * hai lần, viết hoa, đổi dấu phân cách, chèn ký tự vô
 * hình/toàn chiều/leet hay viết ngược đều qua như secret
 * mạnh và được dùng ký cookie/identity bằng giá trị ai đọc
 * repo cũng suy ra được. Chuẩn hóa: NFKC, hạ hoa-thường,
 * bỏ ký tự định dạng vô hình/biến thể và mọi dấu phân cách,
 * gấp leet; giá trị chuẩn hóa chứa mẫu mặc định (kể cả khi
 * xét chiều ngược) là đã biết. Secret thật ngẫu nhiên không
 * chứa mẫu này; người vận hành lỡ đặt secret chứa mẫu chỉ
 * cần đổi secret khác (fail-closed, không khóa oan luồng).
 */
const DEV_SECRET_PATTERN = 'devonlychangeme';
const LEET_TO_LETTER: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '6': 'g',
  '7': 't', '9': 'g', '@': 'a', '$': 's', '!': 'i', '|': 'i',
};
/**
 * Vòng 89 S1: residual đồng dạng/dấu/leet mở rộng của vòng
 * 86 — chuẩn hóa vòng 86 chưa gấp đồng dạng Cyrillic/Hy Lạp/
 * chữ script/small-caps như fold khóa vòng 74/76/77/78,
 * chưa bỏ dấu tổ hợp (NFKC gộp e + dấu sắc thành é nên mẫu
 * lệch một dấu) và chưa gấp leet 6/9 thành g hay 1/!/| như
 * l, nên mặc định dev lặp hai lần với một chữ đồng dạng/có
 * dấu/leet mở rộng vẫn đủ dài >= 32 và qua cả ba chốt như
 * secret mạnh. Nay gấp cùng họ đồng dạng, bỏ dấu tổ hợp
 * sau NFD và gấp leet mở rộng (xét 1/!/| như l bên cạnh i
 * vì cùng một ký tự leet đứng được cả hai chữ) trước khi so
 * mẫu cả hai chiều. Secret thật không chứa mẫu sau gấp giữ
 * nguyên; secret lỡ chứa mẫu chỉ cần đổi secret khác.
 */
const CONFUSABLE_TO_LATIN: Record<string, string> = {
  '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p',
  '\u0441': 'c', '\u0445': 'x', '\u0443': 'y', '\u043a': 'k',
  '\u043c': 'm', '\u043d': 'h', '\u0442': 't', '\u0432': 'b',
  '\u0455': 's', '\u0456': 'i', '\u0458': 'j', '\u04bb': 'h',
  '\u0501': 'd', '\u03b1': 'a', '\u03b5': 'e', '\u03b9': 'i',
  '\u03ba': 'k', '\u03bd': 'v', '\u03bf': 'o', '\u03c1': 'p',
  '\u03c4': 't', '\u03c5': 'u', '\u03c7': 'x', '\u03c9': 'w',
  '\u017f': 's', '\u0131': 'i', '\u0251': 'a', '\u0261': 'g',
  '\u1d00': 'a', '\u0299': 'b', '\u1d04': 'c', '\u1d05': 'd',
  '\u1d07': 'e', '\ua730': 'f', '\u0262': 'g', '\u029c': 'h',
  '\u026a': 'i', '\u1d0a': 'j', '\u1d0b': 'k', '\u029f': 'l',
  '\u1d0d': 'm', '\u0274': 'n', '\u1d0f': 'o', '\u1d18': 'p',
  '\u0280': 'r', '\ua731': 's', '\u1d1b': 't', '\u1d1c': 'u',
  '\u1d20': 'v', '\u1d21': 'w', '\u028f': 'y', '\u1d22': 'z',
};
function foldConfusableValue(value: string, ambiguousAsL: boolean): string {
  const folded = [...value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{Cf}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+/gu, '')]
    .map((ch) => CONFUSABLE_TO_LATIN[ch] ?? ch)
    .join('');
  return folded
    .normalize('NFD')
    .replace(/[\p{Mn}\p{Me}]+/gu, '')
    .replace(/[01345679@$!|]/g, (ch) =>
      ambiguousAsL && (ch === '1' || ch === '!' || ch === '|')
        ? 'l'
        : (LEET_TO_LETTER[ch] ?? ch),
    )
    .replace(/[^\p{L}\p{N}]+/gu, '');
}
export function isKnownDevSessionSecret(value: string): boolean {
  return [false, true].some((ambiguousAsL) => {
    const normalized = foldConfusableValue(value, ambiguousAsL);
    if (normalized.includes(DEV_SECRET_PATTERN)) return true;
    return [...normalized].reverse().join('').includes(DEV_SECRET_PATTERN);
  });
}

/**
 * Vòng 91 S1: residual vòng 43 S5 + vòng 90 S1 — cookie
 * phiên chỉ Secure ngoài vận hành thật khi
 * NEXT_PUBLIC_APP_URL khớp đúng /^https:\/\//i sau trim,
 * trong khi NODE_ENV giả dạng đã được gấp về 'production'
 * ở vòng 90. Cùng lỗi cấu hình (copy địa chỉ công khai từ
 * tài liệu, gõ nhầm layout bàn phím, custom server đặt
 * lệch) trên scheme https vì thế vẫn fail-open: triển
 * khai https thật với NODE_ENV staging/custom server cấp
 * và xóa cookie phiên không Secure, trình duyệt được phép
 * gửi id phiên qua http thường của cùng host. Nay scheme
 * trước '://' được gấp bằng đúng helper chuẩn hóa vòng
 * 89/90 (toàn chiều, đồng dạng, dấu tổ hợp, leet, ký tự
 * vô hình, dấu phân cách) rồi mới so với 'https': biến
 * thể gấp về đúng https là https công khai, còn http thật
 * (kể cả biến thể gấp về http), httpsx/xhttps, dạng thiếu
 * một gạch chéo đã khóa ở vòng 43 ('https:host',
 * 'https:/host'), ftp và rỗng giữ nguyên không ép Secure
 * để không vỡ đăng nhập nội bộ 127.0.0.1.
 */
export function isHttpsPublicAppUrl(): boolean {
  const raw = process.env.NEXT_PUBLIC_APP_URL ?? '';
  const normalized = [...raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{Cf}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+/gu, '')]
    .map((ch) => CONFUSABLE_TO_LATIN[ch] ?? ch)
    .join('')
    .normalize('NFD')
    .replace(/[\p{Mn}\p{Me}]+/gu, '');
  const match = /^([^:/]+):\/\//.exec(normalized.trim());
  if (!match) return false;
  return foldConfusableValue(match[1], false) === 'https';
}

export function sessionSecret(): string {
  const v = process.env.BFF_SESSION_SECRET?.trim() ?? '';
  if (isProductionEnv()) {
    if (!v || isKnownDevSessionSecret(v) || v.length < BFF_SESSION_SECRET_MIN_LENGTH) {
      throw new Error(
        'Thiếu cấu hình BFF_SESSION_SECRET riêng cho môi trường vận hành thật (không dùng giá trị mặc định phát triển)',
      );
    }
    return v;
  }
  return v || DEV_SESSION_SECRET;
}

/**
 * Secret được phép ký identity envelope — chỉ khi đặt tường
 * minh qua env, không phải mặc định dev (mọi môi trường: staging
 * đặt nhầm giá trị dev trong repo thì chữ ký ai cũng giả được,
 * tệ hơn không ký ở giai đoạn staged) và >= 32 ký tự sau trim
 * (secret ngắn thì identitySig trong envelope là oracle
 * brute-force offline). Không đủ điều kiện -> null (không ký,
 * staged unsigned), không throw để không vỡ luồng Base hiện
 * tại khi backend chưa bật verify.
 */
export function identitySigningSecret(): string | null {
  const v = process.env.BFF_SESSION_SECRET?.trim() ?? '';
  if (!v || isKnownDevSessionSecret(v)) return null;
  if (v.length < BFF_SESSION_SECRET_MIN_LENGTH) return null;
  return v;
}

/**
 * Dual-secret window cho rotation secret ký: signer luôn chỉ ký
 * secret hiện tại (identitySigningSecret); verifier chấp nhận
 * hiện tại + `BFF_SESSION_SECRET_PREVIOUS` trong cửa sổ chuyển
 * đổi để envelope (±5 phút) ký secret cũ đang bay không bị từ
 * chối khi các tiến trình đổi secret lệch pha. PREVIOUS đặt mà
 * hỏng (<32/mặc định dev), trùng hiện tại, hoặc có PREVIOUS mà
 * thiếu hiện tại hợp lệ đều là lỗi cấu hình: trả null (verifier
 * fail-closed, productionIdentitySecretError chặn trước
 * upstream) thay vì âm thầm bỏ qua rồi tưởng cửa sổ đang mở.
 */
export function identityVerificationSecrets(): string[] | null {
  const current = identitySigningSecret();
  const previousRaw =
    process.env.BFF_SESSION_SECRET_PREVIOUS?.trim() ?? '';
  if (!previousRaw) return current ? [current] : null;
  if (!current) return null;
  if (
    isKnownDevSessionSecret(previousRaw) ||
    previousRaw.length < BFF_SESSION_SECRET_MIN_LENGTH ||
    previousRaw === current
  ) {
    return null;
  }
  return [current, previousRaw];
}

/**
 * Production thiếu BFF_SESSION_SECRET hợp lệ (hoặc PREVIOUS đặt
 * mà hỏng) là lỗi cấu hình tường minh: callBase/getBaseToken
 * chặn trước upstream thay vì gửi envelope/GetToken unsigned để
 * backend từ chối IDENTITY_SIG_INVALID khó chẩn đoán. Ngoài
 * production null (staged unsigned dev/test như cũ).
 */
export function productionIdentitySecretError(): string | null {
  if (!isProductionEnv()) return null;
  if (identityVerificationSecrets()) return null;
  return 'Thiếu cấu hình BFF_SESSION_SECRET riêng cho môi trường vận hành thật (không dùng giá trị mặc định phát triển)';
}
/** Redis chứa phiên SSO .NET (cùng Redis với stack .NET: 127.0.0.1:6379). */
export function redisUrl(): string {
  const v = process.env.REDIS_URL;
  if (!v) throw new Error('Thiếu cấu hình REDIS_URL (ví dụ: redis://127.0.0.1:6379)');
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
/** HOSP.API (5333) — BaseController đọc/ghi danh mục Base (dot-147, mẫu web-base-hosp). */
export function hospApiUrl(): string {
  const v = process.env.HOSP_API_URL;
  if (!v) throw new Error('Thiếu cấu hình HOSP_API_URL (ví dụ: http://127.0.0.1:5333)');
  return v.replace(/\/+$/, '');
}
export function svcNextjsAccount(): string {
  const v = process.env.SVC_NEXTJS_ACCOUNT;
  if (!v) throw new Error('Thiếu cấu hình SVC_NEXTJS_ACCOUNT (tài khoản dịch vụ cho lớp trung gian của cổng)');
  return v;
}
export function svcNextjsPassword(): string {
  const v = process.env.SVC_NEXTJS_PASSWORD;
  if (!v) throw new Error('Thiếu cấu hình SVC_NEXTJS_PASSWORD (mật khẩu tài khoản dịch vụ cho lớp trung gian của cổng)');
  return v;
}

import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Session BFF (Phase 0) — in-memory, server-only.
 * - Tạo sau khi BFF verify qua BaseAPI CheckPwd (AllowAnonymous).
 *   BuildLoginStatusOpr (OperatorModel đầy đủ) CẦN JWT nên BLOCKED — session
 *   chỉ chứa danh tính đã verify (UserId/UserCode/TopOrganizeId), không bịa vai trò.
 *   (Session nhận từ SSO qua /api/auth/sso-adopt thì CÓ OperatorModel đầy đủ
 *   từ Redis — xem src/lib/sso-adopt.ts, dot-90 theo mẫu dot-84.)
 * - Sliding 30 phút, giống SSO .NET (OperatorProvider._LoginStatusKeepMinute=30).
 * - Cookie httpOnly `ohis_next_session_mrqc`, SameSite=Lax, Path=/.
 * - Đây là session BFF-LOCAL, không phải token Redis của SSO. Nhận phiên SSO
 *   .NET qua /api/auth/sso-adopt (dot-90): đọc Redis `OHIS:<token>` theo đúng
 *   hợp đồng UA + mẫu HOSP NX2-002 — xem src/lib/sso-adopt.ts (vì sao không
 *   qua BaseAPI GetUserInfo: lỗi điều kiện ngược trong GetUserDataCache).
 * - Production: phải dùng store bền (Redis) + cookie Secure + HTTPS; in-memory
 *   chỉ đủ cho app mẫu Phase 0 trên 1 instance.
 *
 * Vòng 1 S1 (mẫu web-base-web dot-3384): cookie phiên ký HMAC-SHA256
 * `id.sig` bằng BFF_SESSION_SECRET khi secret đủ mạnh (>=32 ký tự sau
 * trim, không phải mặc định dev kể cả lặp cho đủ dài). Trước đây cookie
 * là id trần không ký và production thiếu secret vẫn mint/nhận phiên
 * trần (fail-open) — id trần lộ từ log/cache trình thẳng được.
 * - Production thiếu secret mạnh: fail-closed — createSession throw
 *   lỗi cấu hình (không mint phiên trần, không in giá trị secret),
 *   getSession từ chối mọi cookie trình kèm.
 * - Đặt secret mạnh là bật signed-only bất kể NODE_ENV. Signed sai
 *   -> null mọi môi trường, không lùi về tin id trần trong signed.
 * - Ngoài production và chưa có secret mạnh (dev/test/demo): giữ
 *   cookie trần như cũ; secret yếu/mặc định dev KHÔNG dùng để ký
 *   (chữ ký là oracle brute-force offline secret yếu).
 * - Store nội bộ giữ id trần; entry public normalize giá trị trình
 *   kèm qua resolvePresentedSessionId. destroySession vẫn nhận id
 *   trần dạng UUID (logout cookie cũ trước migration — biết id trần
 *   chỉ hủy được phiên, không giả danh được).
 * - Nhận diện production gấp khoảng trắng + hoa-thường (' Production '
 *   vẫn là production cho cả ba chốt: throw, signed-only, Secure);
 *   vòng 24 S1 gấp sâu đồng dạng Unicode (vô hình/fullwidth/
 *   lookalike) như web-base-web, đóng residual ghi tại đây.
 *
 * Vòng 2 S1 (mẫu web-base-web vòng 27/42/48, web-base-hosp): trần
 * tuyệt đối 12 giờ từ lúc mint — trước đây trượt 30 phút vô hạn nên
 * hoạt động đều là phiên sống mãi kể cả khi phiên SSO gốc đã hết
 * hạn/bị đá; nay trượt bị kẹp tại mint + 12 giờ, qua trần phải đăng
 * nhập/nhận phiên lại. Record hết hạn/quá trần được prune khi mint
 * (throttle một phút, cưỡng bức khi chạm trần store) thay vì chỉ xóa
 * khi đúng id trình lại; store có trần SESSION_STORE_MAX, còn đầy
 * sau prune thì loại phiên lâu không hoạt động nhất (LRU). Mốc thời
 * gian hỏng (không hữu hạn, createdAt ở tương lai xa hơn lệch đồng
 * hồ cho phép) và operator rỗng/sai dạng khi mint đều fail-closed:
 * xóa record/trả null hoặc throw, không tin danh tính không rõ tuổi.
 *
 * Vòng 3 S1 (mẫu web-base-web dot-3395, web-base-hosp dot-2390):
 * cookie trình duyệt trượt đồng bộ server — trước đây getSession
 * trượt expiresAt phía server nhưng Max-Age cookie cố định 30 phút
 * từ lúc mint và không đường nào phát lại, nên trình duyệt xóa
 * cookie đúng phút 30 dù đang thao tác (phiên đăng nhập trực tiếp
 * bị đá cứng, nhánh đã-có-phiên của sso-adopt cũng không gia hạn).
 * Nay refreshSessionCookieHeader cấp lại cookie khi phiên còn sống
 * và đã qua throttle một phút kể từ lần cấp gần nhất, Max-Age đồng
 * bộ mốc trượt phía server và vẫn kẹp trần tuyệt đối 12 giờ;
 * withSessionRefresh gắn header đó vào response sau guard/adopt.
 * Phiên chết/hết hạn/quá trần/chữ ký sai -> null, không hồi sinh,
 * không mint mới; production thiếu secret mạnh vẫn fail-closed
 * (resolvePresentedSessionId từ chối id trần, chữ ký không verify
 * được). Không refresh ở middleware (edge không đọc được store
 * này; refresh mù gia hạn cả cookie chết/giả) và không ở RSC
 * requireOperator (không Set-Cookie khi render được) — caller ở
 * route handler phải gắn header vào response thì trình duyệt mới
 * gia hạn Max-Age.
 *
 * Vòng 7 S1 (mẫu web-base-web vòng 27/60/85): danh tính thật là
 * chốt mint/đọc — trước đây createSession chỉ chặn operator không
 * phải object nên operator rỗng/trắng danh tính ({}, userId/
 * userCode null, toàn khoảng trắng/ký tự vô hình, sai kiểu số)
 * vẫn mint được phiên và getSession trả object truthy cho guard
 * qua, dù không chứng minh được là ai (CheckPwd trả id trắng hay
 * bản ghi Redis SSO UserId trắng đều lọt). Nay ít nhất một trong
 * userId/userCode phải là chuỗi không trắng (kể cả ký tự vô hình
 * như zero-width/BOM), trường danh tính có mặt phải đúng kiểu
 * chuỗi hoặc null/thiếu; record mất danh tính sau mint (tham
 * chiếu dùng chung bị sửa) coi như chết ở mọi đường đọc/prune.
 * Một trường thật là đủ (hợp đồng UALogin), []/null/false thật ở
 * trường khác giữ nguyên.
 *
 * Vòng 8 S1: đóng hai residual vòng 7. (1) Login route kiểm
 * id/account CheckPwd bằng isBlankIdentityText dùng chung ở
 * đây trước mint — id trắng/vô hình trả 401 fail-closed thay
 * vì mint phiên userId trắng (account thật) hay 502 do
 * createSession throw (cả hai trắng). (2) Nâng quyền qua tham
 * chiếu dùng chung: trước đây store giữ thẳng object operator
 * của caller và getSession trả thẳng object trong store, nên
 * sửa object gốc sau mint (isRoot=true, đẩy roleIdList) hoặc
 * sửa object trả ra đều đổi quyền phiên đã mint. Nay mint
 * chụp snapshot sâu (cloneOperatorSnapshot, kiểm danh tính
 * trên chính bản sẽ lưu) và đọc trả bản sao sâu; sửa danh
 * tính trên object gốc sau mint vẫn làm phiên chết như chốt
 * vòng 7 (đối chiếu userId/userCode gốc với snapshot ở mọi
 * đường đọc/prune), còn sửa cờ quyền/danh sách vai trò trên
 * object gốc hay bản trả ra không chạm được bản lưu.
 *
 * Vòng 15 S1 (residual vòng 14): chốt mint mới chặn trắng
 * toàn bộ — userId/userCode chứa ký tự vô hình/điều khiển
 * GIỮA chuỗi ('acc<ZWSP>1', bidi override, variation
 * selector) vẫn mint được phiên mang danh tính lookalike
 * không khớp tài khoản thật, dù đường token vòng 14 đã coi
 * chuỗi như vậy là không hợp lệ. Nay hasOperatorIdentity
 * fail-closed khi một trong hai trường danh tính bẩn giữa
 * chuỗi (kể cả khi trường còn lại sạch — phiên không mang
 * trường danh tính lookalike), trắng toàn bộ giữ nguyên
 * vòng 7–8. KHÔNG strip giữa chuỗi: strip sẽ gộp hai danh
 * tính chỉ khác nhau ký tự vô hình thành một. Dấu tiếng
 * Việt dạng kết hợp (Mn) là nội dung thật, giữ nguyên.
 *
 * Vòng 16 S1 (residual vòng 15): login route mới kiểm trắng
 * toàn bộ trước mint nên id/account bẩn giữa chuỗi lọt tới
 * createSession throw thành 502 như lỗi upstream. Nay export
 * hasInvisibleIdentityCharMidString để login kiểm bằng đúng
 * luật này trước mint và trả 401 fail-closed; sso-adopt đã
 * qua hasOperatorIdentity nên không đổi.
 *
 * Vòng 17 S1 (residual vòng 15–16): chốt mint mới kiểm
 * userId/userCode, nhưng rygh cũng là mã người vận hành —
 * năm route ghi dùng thẳng `userCode ?? rygh` thô làm mã
 * người tạo/phê duyệt gửi upstream, nên operator SSO
 * rygh bẩn ký tự vô hình giữa chuỗi vẫn mint được phiên
 * mang mã lookalike (login trực tiếp không đặt rygh nên
 * không đổi mã lỗi). Nay hasOperatorIdentity fail-closed
 * khi rygh bẩn giữa chuỗi hoặc sai kiểu, kể cả khi
 * userId/userCode sạch; rygh null/trắng toàn bộ giữ
 * nguyên vì là trường phụ, không phải danh tính bắt buộc.
 *
 * Vòng 23 S1: biên snapshot tự loại trường bí mật — trước đây
 * ý định không giữ token trong store chỉ thực thi thủ công ở
 * từng caller (sso-adopt không map token/access_token,
 * switchOrgOperator xóa tay 4 dạng token/access_token/Token/
 * AccessToken) nhưng OperatorModelSchema passthrough nên
 * accessToken camelCase cùng userPassword/userSecretkey/
 * apiKey... backend trả kèm vẫn vào snapshot qua
 * createSession/updateSessionOperator, nằm trong store suốt
 * đời phiên và getSession trả ra mọi caller. Nay
 * cloneOperatorValue bỏ mọi khóa chứa mảnh bí mật theo
 * SECRET_KEY_PARTS dùng chung với strip-payload ở mọi cấp
 * lồng; trường nghiệp vụ/passthrough thật giữ nguyên.
 *
 * Vòng 26 S1: secret đủ 32 ký tự nhưng entropy thấp (một ký
 * tự/mẫu ngắn lặp cho đủ dài, từ yếu lặp) không còn là secret
 * mạnh — trước đây qua fail-closed production và ký cookie
 * bằng secret đoán được qua oracle brute-force offline, giả
 * được chữ ký cho id phiên lộ. Nay strongSessionSecret còn
 * đòi ít nhất 8 ký tự khác nhau và không lặp mẫu <= 16 ký tự.
 *
 * Vòng 29 S1: response đã xác thực qua withSessionRefresh luôn
 * Cache-Control: no-store khi cookie trình kèm đúng dạng phiên —
 * trước đây helper chỉ gắn Set-Cookie gia hạn ở phút qua throttle,
 * các phút còn lại response dữ liệu sau guard không có
 * Cache-Control nên cache trình duyệt/trung gian có thể giữ và
 * phát lại sau đăng xuất/đổi tài khoản trên máy trạm dùng chung.
 *
 * Vòng 31 S1 (residual vòng 23): biên snapshot mới loại khóa
 * chứa mảnh SECRET_KEY_PARTS, trong khi luật credential dùng
 * chung ở strip-payload đã mở rộng qua các vòng S4 — tên ngắn
 * theo segment (otp/pin/csrf/salt/nonce), matKhau, userPass,
 * derivedKey/authCode đều là credential ở mọi đường strip/
 * guard khác nhưng vẫn vào snapshot qua passthrough của
 * SwithOrg và getSession trả ra mọi caller. Nay isOperatorSecretKey
 * xét khóa bằng đúng luật dùng chung đó (hasNonNullSecretField
 * trên khóa đơn + giá trị sentinel, cache theo khóa); trường
 * lành tính shipping/passport và metadata pinLength/otpCount/
 * passRate giữ nguyên như hợp đồng strip-payload.
 */
import { SESSION_COOKIE, SSO_COOKIE } from './cookies';
import {
  hasNonNullSecretField,
  normalizeSecretKey,
  SECRET_KEY_PARTS,
} from './strip-payload';
export { SESSION_COOKIE };
const SESSION_TTL_MS = 30 * 60 * 1000;
/** Trần tuyệt đối của phiên trượt — 12 giờ từ lúc mint (vòng 2 S1). */
export const SESSION_ABSOLUTE_CAP_MS = 12 * 60 * 60 * 1000;
/** Throttle phát lại cookie trượt — tối đa 1 Set-Cookie/phút/phiên. */
export const SESSION_COOKIE_REFRESH_INTERVAL_MS = 60 * 1000;
/**
 * Trần record của store phiên in-memory (vòng 2 S1): mint lặp lại
 * không trình cookie BFF không được phình bộ nhớ vô hạn tới khi tiến
 * trình chết và mọi phiên mất theo. Cổng MRQC không có 10.000 phiên
 * đồng thời hợp lệ; chạm trần thì prune hết hạn trước, còn đầy mới
 * loại phiên lâu không hoạt động nhất — phiên bị loại đăng nhập lại
 * như hết hạn, phiên mới luôn mint được.
 */
export const SESSION_STORE_MAX = 10_000;
/** Prune toàn store tối đa một lần mỗi phút (trừ khi chạm trần). */
const SESSION_STORE_PRUNE_INTERVAL_MS = 60 * 1000;
/** Lệch đồng hồ cho phép trước khi createdAt tương lai bị coi là hỏng. */
const SESSION_CLOCK_SKEW_MS = 60 * 1000;

/** Độ dài tối thiểu của BFF_SESSION_SECRET để ký cookie (mẫu base-web). */
export const BFF_SESSION_SECRET_MIN_LENGTH = 32;
const SESSION_COOKIE_SIG_DOMAIN = 'ohis-next-session-cookie:mrqc:v1';
const SESSION_ID_RE = /^[A-Za-z0-9._~-]{1,256}$/;
const SESSION_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Vòng 24 S1: gấp sâu NODE_ENV trước khi so 'production' —
 * trước đây chỉ trim + lowercase nên giá trị sao chép cấu
 * hình dính ký tự vô hình ('pro<ZWSP>duction', BOM đầu,
 * ZWSP cuối), fullwidth hay lookalike Cyrillic/Greek không
 * được nhận là production và cả ba chốt fail-closed (throw
 * thiếu secret, signed-only, Secure) cùng tắt lặng lẽ. Nay
 * NFKC + bỏ ký tự điều khiển/định dạng/kết hợp vô hình ở
 * mọi vị trí + gấp lookalike của các chữ trong
 * 'production', rồi so khớp tuyệt đối: giá trị khác thật
 * ('development', 'production-x') vẫn không phải production.
 */
const PRODUCTION_LOOKALIKES: Record<string, string> = {
  // Cyrillic: р о с у х а е ѕ і ј һ ԁ ԝ (chỉ chữ gấp về production)
  '\u0440': 'p', '\u043E': 'o', '\u0441': 'c', '\u0443': 'y',
  '\u0456': 'i', '\u0458': 'j', '\u04BB': 'h', '\u0501': 'd',
  '\u051D': 'w',
  // Greek: ο ρ τ υ χ ι ν
  '\u03BF': 'o', '\u03C1': 'p', '\u03C4': 't', '\u03C5': 'u',
  '\u03C7': 'x', '\u03B9': 'i', '\u03BD': 'v',
  // Latin đặc biệt: ı ſ
  '\u0131': 'i', '\u017F': 's',
};

function isProductionEnv(): boolean {
  const folded = (process.env.NODE_ENV ?? '')
    .normalize('NFKD')
    .replace(
      /[\p{Cc}\p{Cf}\p{Cs}\p{Mn}\p{Me}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+/gu,
      '',
    )
    .trim()
    .toLowerCase()
    .replace(/./gu, (ch) => PRODUCTION_LOOKALIKES[ch] ?? ch);
  return folded === 'production';
}

/**
 * Secret đủ mạnh để ký cookie / bật signed-only (>=32, không dev).
 * Vòng 26 S1: đủ dài chưa đủ mạnh — một ký tự lặp 32 lần, mẫu
 * ngắn lặp cho đủ dài ('0123456789abcdef' x2, 'Password123!' x3)
 * hay từ yếu lặp ('password' x4) trước đây qua chốt này và ký
 * cookie ở production, trong khi chữ ký HMAC là oracle
 * brute-force offline đúng như lý do vòng 1 không ký bằng mặc
 * định dev: đoán được secret yếu từ một cookie ký của chính
 * mình rồi giả chữ ký cho id phiên lộ từ log/cache. Nay secret
 * mạnh còn phải có ít nhất 8 ký tự khác nhau và không phải một
 * mẫu ngắn (<= 16 ký tự) lặp lại; secret ngẫu nhiên hex/base64
 * hay cụm mật khẩu thật không chạm hai chốt này.
 */
function strongSessionSecret(): string | null {
  const secret = process.env.BFF_SESSION_SECRET?.trim() ?? '';
  if (secret.length < BFF_SESSION_SECRET_MIN_LENGTH) return null;
  // Mặc định dev lặp/biến dấu phân cách cho đủ dài vẫn là đã biết:
  // chuẩn hóa bỏ mọi ký tự không phải chữ-số rồi tìm mẫu mặc định.
  const normalized = secret.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (normalized.includes('devonlychangeme')) return null;
  const chars = [...secret];
  if (new Set(chars).size < 8) return null;
  const maxPeriod = Math.min(16, Math.floor(chars.length / 2));
  for (let period = 1; period <= maxPeriod; period++) {
    if (chars.every((ch, i) => ch === chars[i % period])) return null;
  }
  return secret;
}

/** Lỗi cấu hình secret ở production (null khi hợp lệ/ngoài production). */
export function productionSessionSecretError(): string | null {
  if (!isProductionEnv() || strongSessionSecret()) return null;
  return (
    'Thiếu cấu hình BFF_SESSION_SECRET riêng cho môi trường vận hành thật ' +
    `(tối thiểu ${BFF_SESSION_SECRET_MIN_LENGTH} ký tự, không dùng giá trị mặc định phát triển, ` +
    'không lặp một mẫu ngắn cho đủ dài)'
  );
}

function sessionCookieSignature(id: string): string | null {
  const secret = strongSessionSecret();
  if (!secret) return null;
  return createHmac('sha256', secret)
    .update(`${SESSION_COOKIE_SIG_DOMAIN}|${id.length}:${id}`)
    .digest('base64url');
}

/** Giá trị cookie cho id trần: signed khi có secret mạnh, else trần. */
export function sessionCookieValue(id: string): string {
  const sig = sessionCookieSignature(id);
  return sig ? `${id}.${sig}` : id;
}

/** Normalize giá trị cookie trình kèm -> id trần nội bộ hoặc null. */
export function resolvePresentedSessionId(
  presented: string | undefined | null,
): string | null {
  if (!presented || !SESSION_ID_RE.test(presented)) return null;
  const dot = presented.lastIndexOf('.');
  if (dot > 0) {
    const id = presented.slice(0, dot);
    const sig = presented.slice(dot + 1);
    if (!SESSION_UUID_RE.test(id) || !sig) return null;
    const expected = sessionCookieSignature(id);
    if (!expected) return null;
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b) ? id : null;
  }
  // Id trần: production hoặc đã đặt secret mạnh -> signed-only.
  if (isProductionEnv() || strongSessionSecret()) return null;
  return presented;
}

/**
 * Chuỗi danh tính trắng: không phải chuỗi, hoặc chỉ còn khoảng
 * trắng sau khi bỏ ký tự điều khiển/định dạng/kết hợp vô hình
 * (zero-width, BOM, soft hyphen...) — mã toàn ký tự vô hình
 * không phải tài khoản thật (mẫu web-base-web vòng 85).
 * Vòng 8 S1: export để login route kiểm id/account CheckPwd
 * bằng đúng một luật này trước mint (401 fail-closed).
 */
export function isBlankIdentityText(value: unknown): boolean {
  return (
    typeof value !== 'string' ||
    value
      .replace(
        /[\p{Cc}\p{Cf}\p{Cs}\p{Mn}\p{Me}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+/gu,
        '',
      )
      .trim() === ''
  );
}

/**
 * Vòng 15 S1: ký tự vô hình/điều khiển nằm GIỮA chuỗi danh
 * tính — cùng tập Cc/Cf/Cs/variation selector và cùng cách
 * bỏ hai đầu như normalizedIdentityText vòng 14 trong
 * user-token.ts (không import ngược từ user-token vì file
 * đó import isBlankIdentityText ở đây, tránh vòng lặp).
 * Sau khi bỏ khoảng trắng + ký tự vô hình ở hai đầu mà còn
 * ký tự thuộc tập này thì chuỗi bẩn giữa chuỗi; trắng toàn
 * bộ không bẩn (đã bỏ hết ở hai đầu) nên hành vi vòng 7–8
 * giữ nguyên, dấu kết hợp Mn không thuộc tập này.
 * Vòng 16 S1: export để login route kiểm id/account CheckPwd
 * bằng đúng luật này trước mint (401 thay vì 502 do throw).
 */
const INVISIBLE_IDENTITY_CHAR_RE =
  /[\p{Cc}\p{Cf}\p{Cs}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/u;

export function hasInvisibleIdentityCharMidString(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.replace(
    /^[\s\p{Cc}\p{Cf}\p{Cs}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+|[\s\p{Cc}\p{Cf}\p{Cs}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+$/gu,
    '',
  );
  return INVISIBLE_IDENTITY_CHAR_RE.test(trimmed);
}

/**
 * Vòng 7 S1: operator có danh tính thật khi ít nhất một trong
 * userId/userCode là chuỗi không trắng, và trường danh tính còn
 * lại (nếu có mặt) đúng kiểu chuỗi hoặc null/thiếu — sai kiểu
 * (số/mảng/object/boolean) bị chặn tại chốt phiên thay vì vỡ ở
 * đầu xuôi gọi .trim() trên danh tính (xin JWT theo user).
 * Dùng chung cho createSession, đường đọc/prune và
 * validateSsoToken (sso-adopt.ts) để một luật duy nhất.
 * Vòng 15 S1: một trong hai trường bẩn ký tự vô hình/điều
 * khiển giữa chuỗi thì không có danh tính thật (fail-closed
 * tại mint), kể cả khi trường còn lại sạch.
 * Vòng 17 S1: rygh chịu cùng luật bẩn giữa chuỗi + sai
 * kiểu như userId/userCode — route ghi dùng `userCode ??
 * rygh` thô làm mã người tạo/phê duyệt nên phiên không
 * được mang mã vận hành lookalike; nhưng rygh vắng/trắng
 * toàn bộ không chặn (trường phụ, một trường thật là đủ).
 */
export function hasOperatorIdentity(
  operator: OperatorModel | null | undefined,
): boolean {
  if (!operator || typeof operator !== 'object' || Array.isArray(operator)) {
    return false;
  }
  const { userId, userCode, rygh } = operator as {
    userId?: unknown;
    userCode?: unknown;
    rygh?: unknown;
  };
  const fieldOk = (value: unknown): boolean =>
    value === null || value === undefined || typeof value === 'string';
  if (!fieldOk(userId) || !fieldOk(userCode) || !fieldOk(rygh)) return false;
  if (
    hasInvisibleIdentityCharMidString(userId) ||
    hasInvisibleIdentityCharMidString(userCode) ||
    hasInvisibleIdentityCharMidString(rygh)
  ) {
    return false;
  }
  return !isBlankIdentityText(userId) || !isBlankIdentityText(userCode);
}

/**
 * Vòng 8 S1: snapshot sâu của operator tại biên store. Chỉ dữ
 * liệu thuần (object thường/mảng/primitive — đúng dạng JSON từ
 * CheckPwd/Redis SSO) mới chụp được; giá trị mờ (function,
 * symbol, Date/Map/Set/class instance), lồng quá sâu, hay
 * getter ném lỗi đều trả null để caller fail-closed thay vì
 * lưu tham chiếu dùng chung có thể sửa ngược nâng quyền.
 * Khóa `__proto__` bị bỏ (gán thẳng đổi prototype bản lưu,
 * vd cờ quyền kế thừa từ object lạ — mẫu web-base-web).
 * Tham chiếu lặp/vòng được giữ trong nội bộ bản sao qua
 * WeakMap, không rò ra object gốc.
 */
const OPERATOR_SNAPSHOT_MAX_DEPTH = 32;
const CLONE_INVALID = Symbol('clone-invalid');

/**
 * Vòng 23 S1: khóa bí mật theo cùng luật mảnh dùng chung với
 * strip-payload (chuẩn hóa NFKD/bỏ dấu phân cách rồi chứa
 * mảnh) — accessToken/access_token/Token/userPassword/
 * userSecretkey/apiKey/authorization/sessionId đều khớp, khóa
 * nghiệp vụ thật của operator không chứa mảnh nào.
 *
 * Vòng 31 S1: luật mảnh chưa đủ — strip-payload đã công nhận
 * thêm tên credential ngắn theo segment (otp/pin/csrf/salt/
 * nonce), matKhau, userPass, derivedKey/authCode và cụm
 * credential phi-Anh qua các vòng S4, nhưng biên này chưa theo
 * nên các trường đó vẫn vào snapshot. Xét tiếp bằng chính luật
 * dùng chung hasNonNullSecretField trên object một khóa với
 * giá trị sentinel không-null (chỉ phân loại tên khóa, giá trị
 * thật không tham gia nên khóa credential bị loại kể cả khi
 * giá trị null/rỗng như vòng 23); kết quả cache theo khóa vì
 * clone chạy ở mọi lần đọc phiên, trần cache như strip-payload
 * để khóa lạ từ backend không phình bộ nhớ.
 */
const operatorSecretKeyCache = new Map<string, boolean>();

function isOperatorSecretKey(key: string): boolean {
  const cached = operatorSecretKeyCache.get(key);
  if (cached !== undefined) return cached;
  const normalized = normalizeSecretKey(key);
  const result =
    SECRET_KEY_PARTS.some((part) => normalized.includes(part)) ||
    hasNonNullSecretField({ [key]: 'x' });
  if (operatorSecretKeyCache.size >= 10_000) operatorSecretKeyCache.clear();
  operatorSecretKeyCache.set(key, result);
  return result;
}

function cloneOperatorValue(
  value: unknown,
  depth: number,
  seen: WeakMap<object, unknown>,
): unknown {
  if (value === null || value === undefined) return value;
  const kind = typeof value;
  if (
    kind === 'string' ||
    kind === 'number' ||
    kind === 'boolean' ||
    kind === 'bigint'
  ) {
    return value;
  }
  if (kind !== 'object' || depth > OPERATOR_SNAPSHOT_MAX_DEPTH) {
    return CLONE_INVALID;
  }
  const obj = value as object;
  if (seen.has(obj)) return seen.get(obj);
  try {
    if (Array.isArray(obj)) {
      const out: unknown[] = [];
      seen.set(obj, out);
      for (let i = 0; i < obj.length; i++) {
        const copied = cloneOperatorValue(obj[i], depth + 1, seen);
        if (copied === CLONE_INVALID) return CLONE_INVALID;
        out.push(copied);
      }
      return out;
    }
    const proto = Object.getPrototypeOf(obj) as unknown;
    if (proto !== Object.prototype && proto !== null) return CLONE_INVALID;
    const out: Record<string, unknown> = {};
    seen.set(obj, out);
    for (const [key, entry] of Object.entries(obj)) {
      if (key === '__proto__') continue;
      // Vòng 23 S1: trường bí mật không vào snapshot ở bất kỳ
      // cấp lồng nào, kể cả caller quên xóa tay trước khi mint/
      // cập nhật phiên (accessToken camelCase từng lọt qua).
      if (isOperatorSecretKey(key)) continue;
      const copied = cloneOperatorValue(entry, depth + 1, seen);
      if (copied === CLONE_INVALID) return CLONE_INVALID;
      out[key] = copied;
    }
    return out;
  } catch {
    return CLONE_INVALID;
  }
}

function cloneOperatorSnapshot(
  operator: OperatorModel | null | undefined,
): OperatorModel | null {
  if (!operator || typeof operator !== 'object' || Array.isArray(operator)) {
    return null;
  }
  const copied = cloneOperatorValue(operator, 0, new WeakMap());
  return copied === CLONE_INVALID ? null : (copied as OperatorModel);
}

interface SessionRecord {
  /** Snapshot sâu lúc mint — bản duy nhất store tin/đọc trả ra. */
  operator: OperatorModel;
  /**
   * Object gốc caller đưa vào mint, chỉ giữ để phát hiện sửa
   * danh tính sau mint (vòng 7/8): userId/userCode gốc lệch
   * snapshot thì phiên chết; quyền lấy từ snapshot nên sửa
   * cờ quyền trên object gốc không nâng được quyền.
   */
  sourceOperator: OperatorModel;
  createdAt: number;
  expiresAt: number;
  /** Mốc cấp Set-Cookie gần nhất (mint/refresh) — throttle vòng 3. */
  cookieIssuedAt: number;
}
const store = new Map<string, SessionRecord>();

/** Danh tính object gốc còn khớp snapshot lúc mint không (vòng 8 S1). */
function sourceIdentityMatchesSnapshot(rec: SessionRecord): boolean {
  try {
    return (
      rec.sourceOperator.userId === rec.operator.userId &&
      rec.sourceOperator.userCode === rec.operator.userCode
    );
  } catch {
    return false;
  }
}

/**
 * Record chết khi: mốc thời gian hỏng (không hữu hạn), createdAt ở
 * tương lai xa hơn lệch đồng hồ cho phép (không rõ tuổi phiên — tin
 * tiếp là phiên có thể sống quá trần 12 giờ), đã qua trần tuyệt đối,
 * hoặc hết hạn idle. Mọi trường hợp đều fail-closed: xóa + null.
 */
function isRecordDead(rec: SessionRecord, now: number): boolean {
  return (
    // Vòng 7 S1: record mất danh tính thật sau mint (tham chiếu
    // operator dùng chung bị sửa) chết như hết hạn ở mọi đường.
    // Vòng 8 S1: snapshot không còn bị sửa ngược được, nên đối
    // chiếu danh tính object gốc với snapshot — gốc bị sửa
    // userId/userCode (trắng hay sang người khác) là phiên chết;
    // getter gốc ném lỗi cũng fail-closed thay vì vỡ prune.
    !hasOperatorIdentity(rec.operator) ||
    !sourceIdentityMatchesSnapshot(rec) ||
    !Number.isFinite(rec.createdAt) ||
    !Number.isFinite(rec.expiresAt) ||
    rec.createdAt > now + SESSION_CLOCK_SKEW_MS ||
    now >= rec.createdAt + SESSION_ABSOLUTE_CAP_MS ||
    rec.expiresAt < now
  );
}

/**
 * Dọn record chết khỏi store khi mint — login/adopt không phải đường
 * nóng. Throttle một phút để chi phí mint không tăng bậc hai theo số
 * phiên; phiên chết vẫn bị getSession từ chối ngay khi trình kèm nên
 * prune trễ tối đa một phút chỉ là chuyện bộ nhớ. Chạm trần store
 * thì prune cưỡng bức để quyết định loại bỏ dựa trên số record thật.
 */
let lastPruneAt = 0;
function pruneExpiredSessions(now: number, force = false): void {
  if (
    !force &&
    now >= lastPruneAt &&
    now - lastPruneAt < SESSION_STORE_PRUNE_INTERVAL_MS
  ) {
    return;
  }
  lastPruneAt = now;
  for (const [key, rec] of store) {
    if (isRecordDead(rec, now)) store.delete(key);
  }
}

/** Bảo đảm còn chỗ mint mà store không vượt trần (LRU ở đầu Map). */
function makeRoomForSession(now: number): void {
  if (store.size < SESSION_STORE_MAX) {
    pruneExpiredSessions(now);
    return;
  }
  pruneExpiredSessions(now, true);
  for (const key of store.keys()) {
    if (store.size < SESSION_STORE_MAX) break;
    store.delete(key);
  }
}

/**
 * Ghi nhận hoạt động cho thứ tự loại bỏ LRU khi chạm trần store:
 * đưa record về cuối Map để makeRoomForSession loại phiên lâu
 * không hoạt động nhất thay vì phiên mint sớm nhất.
 */
function touchRecord(bareId: string, rec: SessionRecord): void {
  store.delete(bareId);
  store.set(bareId, rec);
}

/** Trượt idle 30 phút nhưng không vượt trần tuyệt đối 12 giờ. */
function slideRecord(rec: SessionRecord, now: number): number {
  rec.expiresAt = Math.min(
    now + SESSION_TTL_MS,
    rec.createdAt + SESSION_ABSOLUTE_CAP_MS,
  );
  return rec.expiresAt;
}

export function createSession(operator: OperatorModel): { id: string; expiresAt: number } {
  const secretError = productionSessionSecretError();
  if (secretError) throw new Error(secretError);
  // Fail-closed: không mint phiên cho danh tính rỗng/trắng/sai
  // kiểu (vòng 7 S1) — record như vậy vào store chỉ chờ guard
  // tin nhầm ở đường đọc vì object rỗng vẫn truthy. Vòng 8 S1:
  // chụp snapshot sâu trước và kiểm danh tính trên chính bản
  // sẽ lưu (getter đổi giá trị giữa kiểm và lưu không lọt),
  // store không giữ tham chiếu sửa ngược được từ object gốc.
  const snapshot = cloneOperatorSnapshot(operator);
  if (!snapshot || !hasOperatorIdentity(snapshot)) {
    throw new Error('Không tạo được phiên: thông tin người vận hành không hợp lệ');
  }
  const now = Date.now();
  makeRoomForSession(now);
  const id = randomUUID();
  const rec: SessionRecord = {
    operator: snapshot,
    sourceOperator: operator,
    createdAt: now,
    expiresAt: now,
    // Caller mint xong cấp cookie ngay (login/adopt) — mốc throttle
    // refresh tính từ lúc mint, cookie còn mới thì chưa phát lại.
    cookieIssuedAt: now,
  };
  const expiresAt = slideRecord(rec, now);
  store.set(id, rec);
  return { id, expiresAt };
}

/** Lấy session + sliding expiry. Trả null nếu không có/hết hạn/chữ ký sai. */
export function getSession(id: string | undefined | null): OperatorModel | null {
  const bareId = resolvePresentedSessionId(id);
  if (!bareId) return null;
  const rec = store.get(bareId);
  if (!rec) return null;
  const now = Date.now();
  if (isRecordDead(rec, now)) { store.delete(bareId); return null; }
  // Vòng 8 S1: trả bản sao sâu, không trả object trong store —
  // caller sửa bản trả ra (nâng isRoot/roleIdList, đổi userId)
  // không đổi được phiên ở lần đọc sau. Snapshot đã chụp được
  // lúc mint nên sao lại không thể hỏng; hỏng thì fail-closed.
  const copy = cloneOperatorSnapshot(rec.operator);
  if (!copy) { store.delete(bareId); return null; }
  slideRecord(rec, now);
  touchRecord(bareId, rec);
  return copy;
}

/**
 * Vòng 18 S3 (mục 45 SwithOrg): cập nhật operator trong chính
 * phiên hiện tại khi chuyển cơ sở — giữ nguyên id phiên, mốc
 * mint (trần tuyệt đối 12 giờ không bị kéo dài), cookie và
 * phiên SSO .NET (Redis/cookie SSO không đụng tới; sso-adopt
 * thấy phiên BFF còn sống thì giữ nguyên phiên này nên cơ sở
 * đã chọn không bị adopt ghi đè). Chỉ nhận operator cùng danh
 * tính với phiên hiện tại (userId và userCode khớp snapshot
 * đang lưu, kể cả null/thiếu như nhau) và có danh tính thật
 * theo chốt mint; lệch danh tính/phiên chết/id lạ -> false,
 * phiên cũ giữ nguyên. Snapshot chụp sâu + sourceOperator
 * thay cùng lúc để chốt sửa-danh-tính-sau-mint vòng 8 đối
 * chiếu đúng operator mới; idle trượt như một lần hoạt động.
 */
export function updateSessionOperator(
  presentedId: string | undefined | null,
  nextOperator: OperatorModel,
): boolean {
  const bareId = resolvePresentedSessionId(presentedId);
  if (!bareId) return false;
  const rec = store.get(bareId);
  if (!rec) return false;
  const now = Date.now();
  if (isRecordDead(rec, now)) { store.delete(bareId); return false; }
  const snapshot = cloneOperatorSnapshot(nextOperator);
  if (!snapshot || !hasOperatorIdentity(snapshot)) return false;
  // Khớp mọi trường danh tính phiên hiện tại đang có thật
  // (phiên SSO có thể chỉ có userId, operator mới bổ sung
  // userCode là hợp lệ; trường đang có mà lệch là đổi người).
  // Vòng 19 S4: so danh tính sau trim + không phân biệt
  // hoa/thường (GUID/tài khoản backend có thể khác hoa với
  // phiên SSO/CheckPwd; gốc SwithOrg so OrdinalIgnoreCase) —
  // trường phiên đang có mà snapshot vắng/lệch thật vẫn chặn.
  const identityMatches = (['userId', 'userCode'] as const).every((key) => {
    if (isBlankIdentityText(rec.operator[key])) return true;
    const current = (rec.operator[key] as string).trim().toLowerCase();
    const next = typeof snapshot[key] === 'string' ? snapshot[key].trim().toLowerCase() : '';
    return next !== '' && next === current;
  });
  if (!identityMatches) return false;
  rec.operator = snapshot;
  rec.sourceOperator = nextOperator;
  slideRecord(rec, now);
  touchRecord(bareId, rec);
  return true;
}

/**
 * Chuẩn hóa một trường danh tính để đối chiếu cùng người —
 * cùng luật normalizedSsoIdentityText ở sso-adopt.ts (không
 * import ngược được vì sso-adopt import file này): trắng
 * toàn bộ hay bẩn ký tự vô hình giữa chuỗi coi như vắng,
 * bỏ khoảng trắng/ký tự vô hình hai đầu, không phân biệt
 * hoa-thường.
 */
function normalizedIdentityForMatch(value: unknown): string {
  if (isBlankIdentityText(value)) return '';
  if (hasInvisibleIdentityCharMidString(value)) return '';
  return (value as string)
    .replace(
      /^[\s\p{Cc}\p{Cf}\p{Cs}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+|[\s\p{Cc}\p{Cf}\p{Cs}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+$/gu,
      '',
    )
    .toLowerCase();
}

/**
 * Vòng 49 S1 (residual vòng 48, trong phạm vi một cổng):
 * hủy mọi phiên BFF của đúng một người trong store cổng
 * này — kể cả phiên đăng nhập trực tiếp chưa từng gắn token
 * SSO bị thu hồi và phiên adopt từ token SSO khác của cùng
 * người, hai dạng phiên trước đây sống sót qua đăng xuất
 * tới trần tuyệt đối 12 giờ. Chỉ sso-adopt gọi, với danh
 * tính đọc từ chính token sắp bị DEL trong Redis (đã chứng
 * minh bằng token còn sống), không nhận danh tính từ
 * request. Vòng 78 S1: route logout gọi thêm với danh tính
 * của chính phiên trình kèm còn sống (getSession đã kiểm
 * chữ ký/hạn) để đăng xuất trực tiếp không cookie SSO cũng
 * quét phiên anh em như đường token SSO. Cùng người theo
 * đúng luật sameSsoIdentity vòng
 * 32: cả hai phía có userId thật thì userId quyết định
 * (khác userId là người khác dù trùng userCode), thiếu
 * userId một phía mới đối chiếu userCode; không đủ cặp
 * trường để chứng minh cùng người thì không hủy. Trả số
 * phiên đã hủy.
 */
export function destroySessionsByOperatorIdentity(identity: {
  userId?: string | null;
  userCode?: string | null;
}): number {
  const targetId = normalizedIdentityForMatch(identity.userId);
  const targetCode = normalizedIdentityForMatch(identity.userCode);
  if (!targetId && !targetCode) return 0;
  let destroyed = 0;
  for (const [bareId, rec] of store) {
    const sessionId = normalizedIdentityForMatch(rec.operator.userId);
    const samePerson =
      targetId && sessionId
        ? sessionId === targetId
        : Boolean(
            targetCode &&
              normalizedIdentityForMatch(rec.operator.userCode) === targetCode,
          );
    if (samePerson) {
      store.delete(bareId);
      destroyed++;
    }
  }
  return destroyed;
}

export function destroySession(id: string | undefined | null): void {
  // Id trần dạng UUID vẫn hủy được kể cả signed-only (logout cookie
  // cũ); signed sai vẫn null, không hủy phiên người khác bằng sig giả.
  const bareId =
    id && SESSION_UUID_RE.test(id) ? id : resolvePresentedSessionId(id);
  if (bareId) store.delete(bareId);
}

export function sessionCookieHeader(id: string, expiresAt: number): string {
  // Id không phải token cookie-safe (chứa ';', CRLF, Domain=...) không
  // được echo vào Set-Cookie — trả header xóa cookie thay vì header
  // có thể bị injection/chia tách (mẫu base-web dot-3395).
  if (!SESSION_ID_RE.test(id)) return clearSessionCookieHeader();
  const secure = isProductionEnv() ? '; Secure' : '';
  // Caller đưa id trần từ createSession; giá trị đã ký hợp lệ giữ nguyên.
  const value =
    resolvePresentedSessionId(id) && id.includes('.')
      ? id
      : sessionCookieValue(id);
  // Kẹp Max-Age [0, TTL] — expiresAt NaN/quá khứ không ra Max-Age
  // NaN/âm, mốc xa không kéo cookie dài hơn TTL trượt.
  const now = Date.now();
  const remainingMs = expiresAt - now;
  const maxAge = Number.isFinite(remainingMs)
    ? Math.min(SESSION_TTL_MS / 1000, Math.max(0, Math.floor(remainingMs / 1000)))
    : 0;
  // Đồng bộ mốc throttle refresh với lần cấp cookie thật này (mint
  // hay caller tự cấp lại): không ghi thì refresh kế tiếp phát lại
  // thừa, hoặc tệ hơn tưởng cookie còn mới trong khi caller vừa
  // cấp một cookie Max-Age ngắn. Chỉ record còn trong store mới
  // ghi — id lạ không tạo trạng thái. Hàm này là đường server nội
  // bộ (caller đưa id từ createSession) nên id trần dạng UUID tra
  // thẳng record được kể cả signed-only.
  const bareId = SESSION_UUID_RE.test(id) ? id : resolvePresentedSessionId(id);
  const rec = bareId ? store.get(bareId) : undefined;
  if (rec && maxAge > 0) rec.cookieIssuedAt = now;
  return `${SESSION_COOKIE}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

/**
 * Vòng 3 S1: header gia hạn cookie theo trượt phía server. Chỉ cấp
 * khi phiên trình kèm còn sống (chưa hết idle, chưa qua trần tuyệt
 * đối 12 giờ, mốc thời gian không hỏng) VÀ đã qua throttle một
 * phút từ lần cấp cookie gần nhất; đồng thời trượt expiresAt như
 * getSession (30 phút, kẹp trần) kể cả phút throttle. Id rỗng/lạ/
 * hết hạn/quá trần/đã hủy/chữ ký sai, hoặc production thiếu secret
 * mạnh -> null (record chết bị xóa), không hồi sinh, không mint
 * phiên mới, không kéo phiên dài hơn server. Caller phải gắn
 * header vào response (Set-Cookie) thì trình duyệt mới gia hạn
 * Max-Age — nhánh đã-có-phiên của sso-adopt và route refresh/session
 * là các điểm gắn.
 */
export function refreshSessionCookieHeader(
  presentedId: string | undefined | null,
): string | null {
  const bareId = resolvePresentedSessionId(presentedId);
  if (!bareId) return null;
  const rec = store.get(bareId);
  if (!rec) return null;
  const now = Date.now();
  if (isRecordDead(rec, now)) { store.delete(bareId); return null; }
  slideRecord(rec, now);
  touchRecord(bareId, rec);
  // cookieIssuedAt hỏng (NaN) thì hiệu là NaN, không nhỏ hơn
  // throttle nên cấp lại và sessionCookieHeader ghi mốc mới —
  // tự lành thay vì khóa refresh vĩnh viễn. Mốc cấp ở tương lai
  // (đồng hồ lùi) tính như chưa qua throttle, không cấp thừa.
  if (now - rec.cookieIssuedAt < SESSION_COOKIE_REFRESH_INTERVAL_MS) {
    return null;
  }
  return sessionCookieHeader(bareId, rec.expiresAt);
}

/**
 * Vòng 3 S1: gắn Set-Cookie gia hạn Max-Age vào response SAU khi
 * phiên đã qua guard của route (hoặc nhánh adopt giữ phiên cũ).
 * Guard/adopt đã xác thực phiên; header này chỉ đồng bộ cookie
 * trình duyệt theo mốc trượt phía server, không mint/hồi sinh —
 * refresh trả null (chưa tới hạn throttle hoặc phiên không còn
 * sống) thì không Set-Cookie. Response 401 của guard KHÔNG bọc
 * helper này. Type cấu trúc để session.ts không phụ thuộc
 * next/server; NextRequest/NextResponse khớp.
 *
 * Vòng 29 S1: response đi qua guard luôn no-store, không chỉ
 * phút phát Set-Cookie — trước đây các phút throttle response
 * dữ liệu đã xác thực không có Cache-Control, cache trình
 * duyệt/trung gian có thể giữ và phát lại sau đăng xuất/đổi
 * tài khoản trên máy trạm dùng chung. Điều kiện là cookie
 * trình kèm đúng dạng phiên của cổng này
 * (resolvePresentedSessionId nhận), không đòi record còn sống
 * tại lúc bọc: handler await upstream ở giữa nên đăng xuất ở
 * tab khác làm record chết trước khi bọc, response lấy bằng
 * phiên cũ vẫn phải no-store; phiên chết vẫn không phát
 * Set-Cookie hồi sinh. Cookie thiếu/rác thì response giữ
 * nguyên như cũ — guard thật không qua được bằng cookie đó.
 */
export function withSessionRefresh<T extends { headers: Headers }>(
  req: { cookies?: { get(name: string): { value: string } | undefined } },
  res: T,
): T {
  const presented = req.cookies?.get(SESSION_COOKIE)?.value;
  const header = refreshSessionCookieHeader(presented);
  // append thay vì set — không ghi đè Set-Cookie route đã đặt trước.
  if (header) res.headers.append('Set-Cookie', header);
  if (header || resolvePresentedSessionId(presented)) {
    withNoStore(res);
  }
  return res;
}

/**
 * Vòng 74 S1 (residual vòng 29): chốt no-store cho chính các
 * response xác thực — vòng 29 mới chốt response nghiệp vụ sau
 * guard qua withSessionRefresh, còn đăng nhập thành công (Set-
 * Cookie phiên + danh tính), sso-adopt 302 mint/gia hạn phiên,
 * đăng xuất xóa cookie phiên/SSO và nhánh 401 của session/
 * switch-org đều không có Cache-Control nên cache trình duyệt/
 * trung gian trên máy trạm dùng chung được phép giữ và phát lại
 * id phiên vừa mint hay kết quả xác thực của người trước sau
 * đăng xuất/đổi tài khoản (web-base-web/web-base-hosp đã chốt
 * mọi response auth từ vòng 27 S5). Mọi nhánh của /api/auth/**
 * bọc helper này, kể cả lỗi/guard 400/401/415; chỉ đặt header,
 * không đổi trạng thái/thân phản hồi/Set-Cookie của route.
 */
export function withNoStore<T extends { headers: Headers }>(res: T): T {
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

export function clearSessionCookieHeader(): string {
  // Secure nhất quán với sessionCookieHeader: cookie set với Secure ở
  // production phải clear cũng kèm Secure, nếu không trình duyệt có thể
  // không xóa đúng cookie (dot-513 carry 6, dot-529).
  const secure = isProductionEnv() ? '; Secure' : '';
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

/**
 * Vòng 39 S1: header xóa cookie SSO .NET khi đăng xuất. Chỉ xóa
 * cookie phiên BFF thì cookie SSO còn sống trong trình duyệt và
 * middleware tự chuyển trang được bảo vệ sang sso-adopt, mint lại
 * phiên đúng người vừa đăng xuất trên máy dùng chung, không cần
 * mật khẩu. Thuộc tính khớp cookie gốc HttpWebHelper.WriteCookie
 * (HttpOnly, SameSite=Lax, Path=/ mặc định của ASP.NET; Secure khi
 * production như clearSessionCookieHeader) để trình duyệt xóa đúng
 * cookie đã set; giá trị rỗng, không echo token. Header này chỉ
 * xóa cookie ở trình duyệt; vòng 41 S1 route logout hủy thêm
 * khóa Redis `OHIS:<token>` qua revokeSsoToken (sso-adopt.ts)
 * để bản sao token nơi khác cũng không adopt lại được.
 */
export function clearSsoCookieHeader(): string {
  const secure = isProductionEnv() ? '; Secure' : '';
  return `${SSO_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

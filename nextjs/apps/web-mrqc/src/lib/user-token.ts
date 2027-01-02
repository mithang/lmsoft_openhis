import { z } from 'zod';
import { ApiClient, ApiError } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { authCenterUrl } from './env';
import { isBlankIdentityText } from './session';

/**
 * JWT theo user thật từ AuthCenter 8015 — dùng chung cho các BFF route cần
 * gọi BaseAPI có phân quyền (mẫu đầu tiên: GetRegAppList, dot-53 #58).
 *
 * Luồng (đã verify sống vòng BFF-APP-REG):
 * - BFF gọi `POST /api/Auth/GetUserToken`, caller `His.NextJS` (app BFF đã
 *   đăng ký trong Sys_Auth_App + dòng friend → HIS.BaseAPI), Data
 *   `{KeyLicense:"HIS.BaseAPI", Account, UserCode, OrganizeId}` theo user
 *   thật trong session BFF (CheckPwd đã verify) → JWT Web, TTL 1h.
 * - Token CHỈ giữ ở phía server (cache in-memory theo user) — KHÔNG BAO GIỜ
 *   trả token ra browser, không ghi token vào log.
 * - KHÔNG dùng GetAppToken cho trang admin: token app không mang user nên
 *   không lấy được dữ liệu cần phân quyền.
 * - BFF KHÔNG tự mint JWT (cần AppSecret), KHÔNG đoán credential.
 */

export const BFF_APP_ID = 'His.NextJS';
export const BASE_API_LICENSE = 'HIS.BaseAPI';

// mrqc r2 s4: token trắng lọt min(1) cũ thành Bearer trắng/cache
// token giả — AuthCenter SUCCESS chỉ trả JWT thật không trắng.
export const TokenSchema = z.object({
  Token: z.string().regex(/^[!-~]+$/, 'token không hợp lệ'),
});

let _authClient: { baseUrl: string; api: ApiClient } | null = null;
function authClient(): ApiClient {
  // Vòng 42 S1: ApiClient khóa theo AUTHCENTER_URL hiện tại
  // (mẫu EMR vòng 38) — singleton `??=` cũ giữ baseUrl lần đầu
  // nên đổi host AuthCenter trong lúc tiến trình còn chạy thì
  // cache-miss vẫn xin JWT ở host cũ.
  const baseUrl = authCenterUrl();
  if (_authClient?.baseUrl !== baseUrl) {
    _authClient = {
      baseUrl,
      api: new ApiClient({ baseUrl, timeoutMs: 15000, maxRetries: 1 }),
    };
  }
  return _authClient.api;
}

/**
 * Đọc `exp` (giây epoch) từ payload JWT — chỉ đọc hạn để biết khi nào xin
 * lại, KHÔNG verify chữ ký (BFF không giữ secret của AuthCenter).
 * Vòng 10 S1: exp không hữu hạn (payload JSON `1e999` parse
 * thành Infinity) hay không dương không phải mốc hết hạn thật
 * — nhận Infinity thì expiresAtMs vô hạn và JWT malformed bị
 * cache vĩnh viễn, không bao giờ xin lại dù token thật đã hết
 * hạn. Coi như không đọc được hạn (null) để caller fail-closed
 * về cache dự phòng 60 giây.
 */
export function decodeJwtExp(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) return null;
    const payload = JSON.parse(
      Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'),
    ) as { exp?: unknown };
    return typeof payload.exp === 'number' &&
      Number.isFinite(payload.exp) &&
      payload.exp > 0
      ? payload.exp
      : null;
  } catch {
    return null;
  }
}

interface CachedToken {
  token: string;
  expiresAtMs: number;
}
/**
 * Trần ô cache token (vòng 10 S1): cache theo user/tổ chức
 * không được phình vô hạn theo số danh tính từng xin token —
 * ô đã qua ngưỡng dùng lại bị prune khi ghi ô mới, còn đầy thì
 * loại ô cũ nhất (xin lại như hết hạn, không sai danh tính).
 */
const TOKEN_CACHE_MAX = 2048;
/** Xin lại trước hạn 60 giây; cache dự phòng khi không đọc được exp. */
const TOKEN_REFRESH_BEFORE_MS = 60_000;
/**
 * Trần tuổi cache JWT (vòng 22 S1, residual vòng 10): vòng 10
 * chặn exp không hữu hạn bị cache vĩnh viễn, nhưng exp hữu
 * hạn mà xa bất thường (AuthCenter cấu hình lệch/token
 * malformed, vd exp năm 2100) vẫn vào thẳng expiresAtMs nên
 * JWT nằm trong cache user/dịch vụ gần như vĩnh viễn — token
 * đã thu hồi hay tài khoản đã khóa/đổi quyền vẫn được dùng
 * lại qua nhiều phiên đăng nhập, không bao giờ xin lại. Nay
 * tuổi cache kẹp tối đa 1 giờ, đúng TTL cấp thật đã verify:
 * exp xa hơn chỉ cache tới trần rồi xin lại (xin lại thừa
 * một lần mỗi giờ là vô hại), exp trong trần giữ nguyên.
 * decodeJwtExp vẫn đọc đúng exp gốc — chốt ở tuổi cache.
 */
export const TOKEN_CACHE_MAX_TTL_MS = 60 * 60 * 1000;

function freshCachedToken(
  map: Map<string, CachedToken>,
  key: string,
): string | null {
  const cached = map.get(key);
  return cached && cached.expiresAtMs - Date.now() > TOKEN_REFRESH_BEFORE_MS
    ? cached.token
    : null;
}

function storeCachedToken(
  map: Map<string, CachedToken>,
  key: string,
  token: string,
): void {
  const now = Date.now();
  for (const [entryKey, entry] of map) {
    if (entry.expiresAtMs - now <= TOKEN_REFRESH_BEFORE_MS) {
      map.delete(entryKey);
    }
  }
  const exp = decodeJwtExp(token);
  map.delete(key);
  map.set(key, {
    token,
    // Vòng 22 S1: kẹp tuổi cache tại trần 1 giờ kể cả exp xa
    // bất thường; không đọc được exp vẫn dự phòng 60 giây.
    expiresAtMs: exp
      ? Math.min(exp * 1000, now + TOKEN_CACHE_MAX_TTL_MS)
      : now + TOKEN_REFRESH_BEFORE_MS,
  });
  for (const entryKey of map.keys()) {
    if (map.size <= TOKEN_CACHE_MAX) break;
    map.delete(entryKey);
  }
}

const cache = new Map<string, CachedToken>();
/** dot-185: gộp các lần xin token song song cùng user thành 1 request AuthCenter. */
const inflight = new Map<string, Promise<string>>();

/**
 * JWT theo user thật; tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s).
 *
 * Vòng 9 S1: khóa cache/inflight phải định danh duy nhất người
 * được cấp token. Khóa cũ `${userId ?? userCode}@${org}` trùng
 * giữa hai người có userId rỗng (hợp lệ theo hợp đồng một trường
 * thật vòng 7 khi userCode thật, vd bản ghi SSO UserId trống)
 * cùng tổ chức — người thứ hai nhận JWT của người thứ nhất; cùng
 * userId nhưng userCode khác, hay dấu '@' trong trường, cũng
 * trùng. Nay khóa là JSON của đúng bộ ba đầu vào cấp token
 * (account, userName, tổ chức) nên không mơ hồ theo dấu phân
 * cách; tổ chức null và rỗng vẫn là một như đầu vào cấp thật.
 * Account lấy từ userCode thật, thiếu/trắng/vô hình mới lùi về
 * userName thật (userCode rỗng + userName thật trước đây bị ném
 * lỗi, account toàn khoảng trắng lại xin được token cho tài
 * khoản trắng); cả hai trắng thì fail-closed trước khi chạm
 * cache/AuthCenter, dùng chung luật isBlankIdentityText vòng 7/8.
 */
/**
 * Vòng 12 S1 (residual vòng 11): mã tổ chức của đường
 * user-token chuẩn hóa bằng đúng luật svcOrganizeId/
 * getServiceToken vòng 10–11 (isBlankIdentityText + trim):
 * topOrganizeId thật -> organizeId thật -> ''. Trước đây
 * getUserToken lấy thẳng `topOrganizeId ?? ''` nên mã
 * trắng/vô hình/padded vào JWT + khóa cache, mã cấp trên
 * trắng chặn mất organizeId thật cấp dưới, còn envelope các
 * caller (getMenuListbyAppId, sso-admin, users) gửi mã thô
 * lệch tổ chức với JWT. Không lùi tổ chức demo như đường
 * dịch vụ: JWT user không được mang tổ chức không phải của
 * user — cả hai cấp trắng thì '' như khi thiếu trước đây.
 * Mọi envelope gọi bằng JWT user phải dùng chung hàm này.
 */
export function normalizedUserOrganizeId(
  operator: Pick<OperatorModel, 'topOrganizeId' | 'organizeId'>,
): string {
  // Vòng 14 S1: dùng chung normalizedIdentityText thay cho
  // isBlankIdentityText + trim — mã bẩn ký tự vô hình ở
  // giữa ('org<ZWSP>1') coi như không hợp lệ, lùi cấp dưới
  // sạch, thay vì vào thẳng JWT/khóa cache lệch envelope.
  for (const candidate of [operator.topOrganizeId, operator.organizeId]) {
    const normalized = normalizedIdentityText(candidate);
    if (normalized) return normalized;
  }
  return '';
}

/**
 * Vòng 13 S1 (residual vòng 9–12): account/userName chuẩn
 * hóa hai đầu như mã tổ chức vòng 12 và tài khoản dịch vụ
 * vòng 10. Trước đây getUserToken gửi Account/UserCode/
 * UserName thô cho AuthCenter và khóa cache/inflight theo
 * dạng thô: userCode kẹp khoảng trắng/ký tự vô hình hai
 * đầu vào thẳng chuỗi tài khoản xin cấp (khoảng trắng đầu
 * không được SQL bỏ qua như khoảng trắng cuối nên có thể
 * không khớp tài khoản thật), cùng một người viết dạng
 * kẹp và dạng sạch thành hai khóa/hai JWT cho một danh
 * tính. Chỉ bỏ khoảng trắng + ký tự điều khiển/định dạng
 * vô hình ở hai đầu — nội dung thật ở giữa (khoảng trắng
 * giữa tên, dấu tiếng Việt dạng kết hợp) giữ nguyên,
 * không gộp hai danh tính chỉ khác nhau ở giữa chuỗi.
 * Trắng toàn bộ/sai kiểu -> '' để caller fail-closed hoặc
 * lùi ứng viên kế như luật vòng 9.
 *
 * Vòng 14 S1 (residual vòng 13): ký tự vô hình/điều khiển
 * nằm GIỮA chuỗi ('acc<ZWSP>1', bidi override, variation
 * selector) trước đây lọt qua chuẩn hóa hai đầu vào thẳng
 * Account/UserCode/UserName xin cấp AuthCenter, mã tổ chức
 * và khóa cache/inflight — chuỗi đó không khớp tài khoản/
 * tổ chức thật hoặc khớp một danh tính lookalike khác,
 * cùng một người dạng sạch/dạng bẩn giữa thành hai JWT.
 * Nay sau khi bỏ hai đầu, còn ký tự Cc/Cf/Cs/variation
 * selector ở giữa thì coi như không hợp lệ ('') để caller
 * lùi ứng viên sạch hoặc fail-closed như trắng toàn bộ.
 * KHÔNG strip giữa chuỗi: strip sẽ gộp hai danh tính chỉ
 * khác nhau ký tự vô hình thành một, lookalike nhận token
 * của tài khoản sạch. Dấu tiếng Việt dạng kết hợp (Mn sau
 * chữ gốc) và khoảng trắng giữa tên là nội dung thật, giữ
 * nguyên.
 */
const INVISIBLE_IDENTITY_CHAR_RE =
  /[\p{Cc}\p{Cf}\p{Cs}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/u;

function trimIdentityEdges(value: string): string {
  return value.replace(
    /^[\s\p{Cc}\p{Cf}\p{Cs}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+|[\s\p{Cc}\p{Cf}\p{Cs}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+$/gu,
    '',
  );
}

export function normalizedIdentityText(value: unknown): string {
  if (isBlankIdentityText(value)) return '';
  const trimmed = trimIdentityEdges(value as string);
  return INVISIBLE_IDENTITY_CHAR_RE.test(trimmed) ? '' : trimmed;
}

/**
 * Vòng 68 S1 (residual họ enrich/menu/sso-admin): roleIdList
 * là trường danh tính duy nhất còn lấy thô — getMenuList dựa
 * `length > 0` để bỏ qua enrich nên danh sách toàn trắng/vô
 * hình/bẩn giữa chuỗi (sso-adopt chỉ lọc kiểu chuỗi) chặn mất
 * vai trò thật và xin menu bằng mã trắng/lookalike, mã thật
 * kẹp đệm hai đầu gửi nguyên văn lệch mã upstream;
 * ssoAdminIdentity cũng gửi danh sách thô vào Data mọi action
 * ssoadmin. Nay một luật dùng chung: từng mã qua
 * normalizedIdentityText (trắng/bẩn giữa chuỗi bị loại, không
 * strip giữa chuỗi để gộp lookalike thành mã thật), khử trùng
 * giữ thứ tự; không phải mảng -> [] để caller fail-closed
 * hoặc enrich như chưa có vai trò.
 */
export function normalizedIdentityCodeList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const entry of value) {
    const normalized = normalizedIdentityText(entry);
    if (normalized && !out.includes(normalized)) out.push(normalized);
  }
  return out;
}

/**
 * Vòng 69 S1 (residual vòng 68): cùng luật trên cho mọi danh
 * sách mã danh tính của operator (roleIdList/roleCodeList/
 * yfbmCodeList) — vòng 68 mới chuẩn hóa roleIdList ở phía đọc
 * (menu/sso-admin), hai danh sách còn lại vẫn vào snapshot
 * phiên dạng thô qua adopt SSO và switch-org. Tên
 * normalizedRoleIdList giữ cho consumer vòng 68.
 */
export function normalizedRoleIdList(value: unknown): string[] {
  return normalizedIdentityCodeList(value);
}

/**
 * Vòng 72 S1 (residual vòng 68–71): trường danh tính vô
 * hướng của operator còn vào snapshot phiên dạng thô ở hai
 * cửa nạp (normalizeOperator adopt SSO, switchOrgOperator)
 * dù danh sách mã đã chuẩn hóa vòng 69 — staffId/userName/
 * departmentCode/organizeId/topOrganizeId/appId kẹp đệm hai
 * đầu làm consumer chỉ trim() khớp trượt hồ sơ/cơ sở thật,
 * trắng toàn bộ và bẩn ký tự vô hình giữa chuỗi nằm trong
 * snapshot như mã lookalike. Trường phụ qua hàm này: đệm hai
 * đầu bị bỏ, trắng/bẩn giữa chuỗi/sai kiểu thành null
 * fail-closed như vắng mặt, không strip giữa chuỗi gộp
 * lookalike thành mã thật; khoảng trắng giữa tên và dấu
 * tiếng Việt dạng kết hợp giữ nguyên.
 */
export function normalizedIdentityFieldOrNull(value: unknown): string | null {
  return normalizedIdentityText(value) || null;
}

/**
 * Vòng 72 S1: ba trường danh tính chính userId/userCode/
 * rygh ở cửa nạp chỉ bỏ đệm hai đầu, trắng toàn bộ thành
 * null như vắng mặt — bẩn ký tự vô hình GIỮA chuỗi giữ
 * nguyên văn để chốt hasOperatorIdentity vòng 15/17 vẫn từ
 * chối cả phiên, thay vì lặng lẽ bỏ trường bẩn rồi mint
 * phiên bằng trường còn lại sạch.
 */
export function edgeTrimmedIdentityFieldOrNull(value: unknown): string | null {
  if (isBlankIdentityText(value)) return null;
  return trimIdentityEdges(value as string);
}

/**
 * Vòng 70 S1 (residual vòng 69): mã người thao tác ở đường
 * ghi QC còn thô — năm route ghi lấy `userCode ?? rygh ?? ''`
 * nguyên văn (phe-duyet chỉ trim) nên mã kẹp đệm/vô hình hai
 * đầu, mã trắng toàn bộ (userCode trắng chặn mất rygh thật
 * ở toán tử ??) và mã bẩn giữa chuỗi đều ghi thẳng lên
 * upstream thành CreatorCode/ApprovePerson/SendFrom/GroupTag
 * lệch mã thật hoặc danh tính rỗng. Mọi hàm ghi trong lib
 * (mrqc-api, manage-api) phải qua chốt này TRƯỚC khi chạm
 * upstream kể cả xin token: chuẩn hóa hai đầu bằng cùng luật
 * normalizedIdentityText vòng 13–14, trắng/toàn vô hình/bẩn
 * giữa chuỗi/sai kiểu fail-closed ném lỗi phiên thiếu mã
 * người thao tác (cùng thông điệp sso-admin) thay vì ghi
 * dưới mã lookalike; không strip giữa chuỗi để gộp lookalike
 * thành mã thật, mã sạch giữ nguyên văn.
 */
export function requireWriteActorCode(value: unknown): string {
  const normalized = normalizedIdentityText(value);
  if (!normalized) throw new Error('Phiên đăng nhập thiếu mã người thao tác');
  return normalized;
}

/**
 * Vòng 71 S1 (residual vòng 70): chốt vòng 70 nằm trong lib
 * nên route chọn ứng viên bằng `userCode ?? rygh ?? ''` vẫn
 * để userCode trắng/toàn vô hình (phiên hợp lệ khi userId
 * thật) chặn mất rygh thật rồi bị chặn, thay vì lùi rygh
 * sạch như hành vi gốc. Route ghi phải chọn ứng viên bằng
 * hàm này: userCode chuẩn hóa được thì thắng, trắng/bẩn giữa
 * chuỗi/sai kiểu lùi rygh sạch (cùng luật
 * normalizedIdentityText, đệm hai đầu bị bỏ, không strip
 * giữa chuỗi gộp lookalike), cả hai không dùng được thì
 * fail-closed ném lỗi phiên thiếu mã người thao tác trước
 * mọi upstream. requireWriteActorCode trong lib giữ nguyên
 * làm chốt thứ hai cho caller truyền thẳng một mã.
 */
export function resolveWriteActorCode(
  operator: Pick<OperatorModel, 'userCode' | 'rygh'>,
): string {
  return requireWriteActorCode(
    normalizedIdentityText(operator.userCode) ||
      normalizedIdentityText(operator.rygh),
  );
}

/**
 * Đầu vào cấp JWT user đã chuẩn hóa + khóa cache/inflight của
 * nó — một luật duy nhất cho getUserToken và
 * invalidateUserToken (vòng 53) để đường hủy cache không lệch
 * khóa với đường xin token. Danh tính trắng toàn bộ -> null
 * (caller xin token ném lỗi phiên, caller hủy cache trả
 * false); host AuthCenter đọc sau chốt trắng như thứ tự cũ.
 */
function userTokenIdentity(operator: OperatorModel): {
  effectiveAccount: string;
  userName: string;
  organizeId: string;
  key: string;
} | null {
  // Ứng viên theo thứ tự cũ, rồi chốt trắng + chuẩn hóa hai
  // đầu (vòng 13): userCode rỗng/trắng mà userName thật thì
  // account thật là userName đã chuẩn hóa.
  const effectiveAccount =
    normalizedIdentityText(operator.userCode) ||
    normalizedIdentityText(operator.userName);
  if (!effectiveAccount) return null;
  const userName = normalizedIdentityText(operator.userName) || effectiveAccount;
  const organizeId = normalizedUserOrganizeId(operator);
  // Vòng 42 S1 (residual vòng 37–38): host AuthCenter là một
  // phần đầu vào cấp token — khóa cũ chỉ gồm danh tính/tổ chức
  // nên đổi AUTHCENTER_URL (chuyển máy/khóa ký khác) vẫn trúng
  // JWT do AuthCenter cũ cấp tới hết tuổi cache 1 giờ, gỡ
  // AUTHCENTER_URL cũng trả token cũ vì cache-hit không đọc
  // env. Đọc host TRƯỚC khi xét cache (thiếu cấu hình thì
  // authCenterUrl ném, fail-closed như vòng 37–38) và đưa vào
  // khóa cache/inflight; quay lại host cũ vẫn trúng ô của host đó.
  const key = JSON.stringify([authCenterUrl(), effectiveAccount, userName, organizeId]);
  return { effectiveAccount, userName, organizeId, key };
}

export async function getUserToken(operator: OperatorModel): Promise<string> {
  const identity = userTokenIdentity(operator);
  if (!identity) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  const { effectiveAccount, userName, organizeId, key } = identity;
  const cached = freshCachedToken(cache, key);
  if (cached) return cached;
  const pending = inflight.get(key);
  if (pending) return pending;
  const promise = (async (): Promise<string> => {
  const res = await authClient().post(
    '/api/Auth/GetUserToken',
    {
      AppId: BFF_APP_ID,
      OrganizeId: organizeId,
      Timestamp: formatDotNetTimestamp(),
      Data: {
        TopOrganizeId: organizeId,
        UserCode: effectiveAccount,
        UserName: userName,
        Account: effectiveAccount,
        Timestamp: formatDotNetTimestamp(),
        KeyLicense: BASE_API_LICENSE,
      },
    },
    TokenSchema,
  );
  storeCachedToken(cache, key, res.Token);
  return res.Token;
  })();
  inflight.set(key, promise);
  try {
    return await promise;
  } finally {
    if (inflight.get(key) === promise) inflight.delete(key);
  }
}

/**
 * JWT dịch vụ cho các endpoint trang chủ BaseAPI (dot-160: tổ chức / khoa /
 * người dùng / menu / ứng dụng đã đăng ký).
 * - Ưu tiên tài khoản dịch vụ `svc-nextjs` (env `SVC_NEXTJS_ACCOUNT`, cùng
 *   credential các BFF parity dùng qua `SVC_NEXTJS_*`): AuthCenter
 *   `POST /api/Auth/GetUserToken`, caller `His.NextJS`, target `HIS.BaseAPI`.
 *   GetUserToken là luồng caller tin cậy của AuthCenter (không kiểm mật khẩu
 *   như Auth/GetToken của các API parity) nên BFF không gửi/không log mật khẩu
 *   dịch vụ ở đây; tránh CheckPwd lặp lại gây khóa tài khoản dịch vụ.
 * - Chưa cấu hình `SVC_NEXTJS_ACCOUNT` thì dùng app-token AuthCenter
 *   `GetAppToken {AppId:"His.NextJS", Data:"HIS.BaseAPI"}` (mẫu đã verify
 *   sống dot-78/79 cho GetsysDepartList) thay vì để trang chủ chặn cứng.
 * Token chỉ giữ trong bộ nhớ server-side, cache theo `exp`, không trả ra
 * browser, không ghi log.
 *
 * Vòng 10 S1 (residual vòng 9): trước đây chỉ một ô cache +
 * một inflight dùng chung mọi tổ chức — JWT xin cho tổ chức A
 * (GetUserToken mang TopOrganizeId=A) bị trả tiếp cho tổ chức
 * B tới khi hết hạn, hai lần xin song song khác tổ chức gộp
 * thành JWT của tổ chức xin trước, đổi SVC_NEXTJS_ACCOUNT
 * cũng không thoát cache cũ. Nay khóa cache/inflight là đúng
 * đầu vào cấp token: (tài khoản dịch vụ, tổ chức) cho
 * GetUserToken; app-token không mang tổ chức trong đầu vào
 * nên vẫn một ô dùng chung mọi tổ chức. Tổ chức
 * null/rỗng/trắng/vô hình là một ('') như đầu vào cấp thật,
 * tài khoản dịch vụ trắng/vô hình coi như chưa cấu hình.
 */
const serviceCache = new Map<string, CachedToken>();
/** dot-185: trang chủ gọi 5 endpoint song song — gộp xin token dịch vụ thành 1 request theo khóa. */
const serviceInflight = new Map<string, Promise<string>>();

/**
 * Đầu vào cấp JWT dịch vụ đã chuẩn hóa + khóa cache/inflight
 * — một luật duy nhất cho getServiceToken và
 * invalidateServiceToken (vòng 53).
 */
function serviceTokenIdentity(organizeId?: string | null): {
  org: string;
  account: string | null;
  key: string;
} {
  // Vòng 14 S1: cùng luật normalizedIdentityText — tổ chức/
  // tài khoản dịch vụ bẩn ký tự vô hình ở giữa coi như
  // rỗng/chưa cấu hình (lùi app-token như trắng vòng 10)
  // thay vì xin JWT cho danh tính lookalike.
  const org = normalizedIdentityText(organizeId);
  const account = normalizedIdentityText(process.env.SVC_NEXTJS_ACCOUNT) || null;
  // Vòng 42 S1: cùng luật host như getUserToken — token dịch
  // vụ/app-token của AuthCenter cũ không được trả tiếp sau khi
  // đổi/gỡ AUTHCENTER_URL.
  const baseUrl = authCenterUrl();
  const key = account
    ? JSON.stringify([baseUrl, 'user', account, org])
    : JSON.stringify([baseUrl, 'app']);
  return { org, account, key };
}

export async function getServiceToken(organizeId?: string | null): Promise<string> {
  const { org, account, key } = serviceTokenIdentity(organizeId);
  const cached = freshCachedToken(serviceCache, key);
  if (cached) return cached;
  const pending = serviceInflight.get(key);
  if (pending) return pending;
  const promise = (async (): Promise<string> => {
  const res = account
    ? await authClient().post(
        '/api/Auth/GetUserToken',
        {
          AppId: BFF_APP_ID,
          OrganizeId: org,
          Timestamp: formatDotNetTimestamp(),
          Data: {
            TopOrganizeId: org,
            UserCode: account,
            UserName: account,
            Account: account,
            Timestamp: formatDotNetTimestamp(),
            KeyLicense: BASE_API_LICENSE,
          },
        },
        TokenSchema,
      )
    : await authClient().post(
        '/api/Auth/GetAppToken',
        { AppId: BFF_APP_ID, Data: BASE_API_LICENSE },
        TokenSchema,
      );
  storeCachedToken(serviceCache, key, res.Token);
  return res.Token;
  })();
  serviceInflight.set(key, promise);
  try {
    return await promise;
  } finally {
    if (serviceInflight.get(key) === promise) serviceInflight.delete(key);
  }
}

/**
 * Vòng 53 S1 (residual vòng 40/51): cache JWT user/dịch vụ
 * BaseAPI chưa có đường hủy khi token chết phía máy chủ trước
 * hạn cache tối đa 1 giờ (bị thu hồi, tài khoản bị khóa, khóa
 * ký AuthCenter xoay) — app-token Manage vòng 40, token
 * MRQC.API vòng 51 và token EMR vòng 19 S2 đã tự hủy + xin lại
 * 1 lần, riêng họ JWT này mọi gọi BaseAPI hỏng 401/
 * INVALIDTOKEN lặp lại tới khi cache tự hết hạn. Nay:
 * - invalidateUserToken/invalidateServiceToken hủy đúng ô
 *   cache của danh tính/tổ chức đó, chỉ khi token truyền vào
 *   khớp token đang cache (không đá token mới của gọi song
 *   song đã xin lại); không truyền token thì hủy ô bất kể.
 *   Danh tính trắng/thiếu cấu hình AuthCenter -> false, không
 *   ném, để đường xử lý lỗi 401 không che mất lỗi gốc.
 * - callWithUserToken/callWithServiceToken bọc một lần gọi
 *   BaseAPI bằng JWT cache: bị từ chối xác thực (HTTP 401 của
 *   middleware JWT, hoặc envelope INVALIDTOKEN code 40000 /
 *   sub_code TOKEN_IS_EXPIRED — action chưa chạy nên thử lại
 *   an toàn kể cả đường ghi) thì hủy đúng token hỏng, xin lại
 *   1 lần qua getUserToken/getServiceToken (đã gộp inflight)
 *   và thử lại đúng 1 lần; thử lại vẫn bị từ chối thì hủy luôn
 *   token mới hỏng và ném lỗi tường minh. Lỗi khác (kể cả
 *   40001 FAILOfAuth — có thể là phân quyền, không phải token
 *   chết) giữ nguyên: không thử lại, không hủy cache.
 * Vòng 54 S1: caller thật (baseapi/sso-admin/users) đã nối
 * wrapper thay cho getUserToken/getServiceToken trực tiếp —
 * mọi gọi BaseAPI bằng JWT cache đều tự hủy/xin lại/thử lại
 * 1 lần khi token chết phía máy chủ.
 */
function invalidateCachedToken(
  map: Map<string, CachedToken>,
  key: string,
  token?: string,
): boolean {
  const cached = map.get(key);
  if (!cached || (token !== undefined && cached.token !== token)) return false;
  map.delete(key);
  return true;
}

export function invalidateUserToken(
  operator: OperatorModel,
  token?: string,
): boolean {
  try {
    const identity = userTokenIdentity(operator);
    return identity ? invalidateCachedToken(cache, identity.key, token) : false;
  } catch {
    return false;
  }
}

export function invalidateServiceToken(
  organizeId?: string | null,
  token?: string,
): boolean {
  try {
    const identity = serviceTokenIdentity(organizeId);
    return invalidateCachedToken(serviceCache, identity.key, token);
  } catch {
    return false;
  }
}

function isTokenRejectedError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 401 ||
      error.code === 40000 ||
      error.subCode === 'TOKEN_IS_EXPIRED')
  );
}

async function callWithCachedToken<T>(
  getToken: () => Promise<string>,
  invalidate: (token: string) => boolean,
  call: (token: string) => Promise<T>,
): Promise<T> {
  const token = await getToken();
  try {
    return await call(token);
  } catch (error) {
    if (!isTokenRejectedError(error)) throw error;
    invalidate(token);
    const fresh = await getToken();
    try {
      return await call(fresh);
    } catch (retryError) {
      if (isTokenRejectedError(retryError)) invalidate(fresh);
      throw retryError;
    }
  }
}

export function callWithUserToken<T>(
  operator: OperatorModel,
  call: (token: string) => Promise<T>,
): Promise<T> {
  return callWithCachedToken(
    () => getUserToken(operator),
    (token) => invalidateUserToken(operator, token),
    call,
  );
}

export function callWithServiceToken<T>(
  organizeId: string | null | undefined,
  call: (token: string) => Promise<T>,
): Promise<T> {
  return callWithCachedToken(
    () => getServiceToken(organizeId),
    (token) => invalidateServiceToken(organizeId, token),
    call,
  );
}

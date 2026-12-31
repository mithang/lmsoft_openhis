import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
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

let _authClient: ApiClient | null = null;
function authClient(): ApiClient {
  _authClient ??= new ApiClient({ baseUrl: authCenterUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _authClient;
}

/**
 * Đọc `exp` (giây epoch) từ payload JWT — chỉ đọc hạn để biết khi nào xin
 * lại, KHÔNG verify chữ ký (BFF không giữ secret của AuthCenter).
 */
export function decodeJwtExp(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) return null;
    const payload = JSON.parse(
      Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'),
    ) as { exp?: unknown };
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

interface CachedToken {
  token: string;
  expiresAtMs: number;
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
export async function getUserToken(operator: OperatorModel): Promise<string> {
  // Ứng viên theo thứ tự cũ, rồi chốt trắng: userCode rỗng/trắng
  // mà userName thật thì account thật là userName.
  const account = operator.userCode ?? operator.userName ?? '';
  const effectiveAccount = !isBlankIdentityText(account)
    ? account
    : !isBlankIdentityText(operator.userName)
      ? (operator.userName as string)
      : '';
  if (!effectiveAccount) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  const userName = isBlankIdentityText(operator.userName)
    ? effectiveAccount
    : (operator.userName as string);
  const organizeId = operator.topOrganizeId ?? '';
  const key = JSON.stringify([effectiveAccount, userName, organizeId]);
  const cached = cache.get(key);
  if (cached && cached.expiresAtMs - Date.now() > 60_000) return cached.token;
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
  const exp = decodeJwtExp(res.Token);
  cache.set(key, { token: res.Token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 });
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
 */
let cachedServiceToken: CachedToken | null = null;
/** dot-185: trang chủ gọi 5 endpoint song song — gộp xin token dịch vụ thành 1 request. */
let serviceInflight: Promise<string> | null = null;

export async function getServiceToken(organizeId?: string | null): Promise<string> {
  if (cachedServiceToken && cachedServiceToken.expiresAtMs - Date.now() > 60_000) {
    return cachedServiceToken.token;
  }
  if (serviceInflight) return serviceInflight;
  const promise = (async (): Promise<string> => {
  const org = organizeId?.trim() || '';
  const account = process.env.SVC_NEXTJS_ACCOUNT?.trim();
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
  const exp = decodeJwtExp(res.Token);
  cachedServiceToken = { token: res.Token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return res.Token;
  })();
  serviceInflight = promise;
  try {
    return await promise;
  } finally {
    if (serviceInflight === promise) serviceInflight = null;
  }
}

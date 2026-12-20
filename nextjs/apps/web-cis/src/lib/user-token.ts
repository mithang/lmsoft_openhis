import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { authCenterUrl } from './env';
import { sessionOrgCode } from './session-org';
import { firstNonBlank } from './text-normalize';
import { operatorAccount, userTokenCacheKey } from './operator-identity';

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

// dot-1607: token đệm trim, trắng bị chặn (trước qua min(1) rồi Bearer đệm/trắng).
const TokenSchema = z.object({ Token: z.string().trim().min(1) });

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
    // dot-1607: token đệm trim trước tách; exp không hữu hạn = không
    // đọc được hạn (trước đây NaN/Infinity làm hạn cache NaN, xin lại mãi).
    const parts = token.trim().split('.');
    if (parts.length !== 3 || !parts[1]) return null;
    const payload = JSON.parse(
      Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'),
    ) as { exp?: unknown };
    return typeof payload.exp === 'number' && Number.isFinite(payload.exp) ? payload.exp : null;
  } catch {
    return null;
  }
}

/** Hạn cache token (dot-1619): exp đã qua/âm hoặc exp*1000 tràn
 * Infinity từng làm cache giữ token hết hạn 60s (exp=0 lùi fallback)
 * hoặc không bao giờ xin lại (exp cực lớn). exp hợp lệ dùng đúng hạn
 * nhưng trần cache 1 giờ (TTL token đã verify); không có exp giữ
 * fallback 60s cũ; exp đã qua -> hạn = now (không tái dùng). */
export function tokenCacheExpiresAtMs(token: string, nowMs = Date.now()): number {
  const exp = decodeJwtExp(token);
  if (exp === null) return nowMs + 60_000;
  // dot-1631 (verify dot-1619 FAIL): exp cực lớn (1e308) nhân 1000
  // tràn Infinity nên nhánh không-hữu-hạn trả now (cache chết ngay,
  // xin token lại mỗi request) thay vì trần 1h như test khóa. So exp
  // (giây) với mốc giây trước khi nhân để không tràn.
  if (exp <= nowMs / 1000) return nowMs;
  if (exp >= (nowMs + 3_600_000) / 1000) return nowMs + 3_600_000;
  return exp * 1000;
}

interface CachedToken {
  token: string;
  expiresAtMs: number;
}
const cache = new Map<string, CachedToken>();
/** dot-185: gộp các lần xin token song song cùng user thành 1 request AuthCenter. */
const inflight = new Map<string, Promise<string>>();

/** JWT theo user thật; tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s). */
export async function getUserToken(operator: OperatorModel): Promise<string> {
  // dot-1578: khóa cache + account/org đã trim, trắng = thiếu lùi
  // fallback (userCode trắng lùi userName, top trắng lùi organizeId)
  // — trước đây cùng user mã đệm/trắng thành khóa cache khác và
  // account/org trắng gửi nguyên văn AuthCenter.
  const organizeId = sessionOrgCode(operator);
  const key = userTokenCacheKey(operator, organizeId);
  // dot-1756: dọn token hết hạn ngay khi vào, không chỉ khi xin mới
  // thành công — AuthCenter lỗi kéo dài từng giữ token chết vô hạn.
  for (const [k, v] of cache) {
    if (v.expiresAtMs <= Date.now()) cache.delete(k);
  }
  const cached = cache.get(key);
  if (cached && cached.expiresAtMs - Date.now() > 60_000) return cached.token;
  const pending = inflight.get(key);
  if (pending) return pending;
  const promise = (async (): Promise<string> => {
  const account = operatorAccount(operator);
  if (!account) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  const res = await authClient().post(
    '/api/Auth/GetUserToken',
    {
      AppId: BFF_APP_ID,
      OrganizeId: organizeId,
      Timestamp: formatDotNetTimestamp(),
      Data: {
        TopOrganizeId: organizeId,
        UserCode: account,
        UserName: firstNonBlank(operator.userName) || account,
        Account: account,
        Timestamp: formatDotNetTimestamp(),
        KeyLicense: BASE_API_LICENSE,
      },
    },
    TokenSchema,
  );
  // dot-1652: dọn token hết hạn mỗi lần ghi như session store
  // dot-1631 — cache theo user từng phình vô hạn theo lượt đăng nhập.
  for (const [k, v] of cache) {
    if (v.expiresAtMs <= Date.now()) cache.delete(k);
  }
  cache.set(key, { token: res.Token, expiresAtMs: tokenCacheExpiresAtMs(res.Token) });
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
/** Khóa cache token dịch vụ (dot-1619): token xin theo OrganizeId +
 * tài khoản dịch vụ — cache toàn cục cũ trả token của tổ chức A cho
 * tổ chức B tới hết hạn. Chế độ app-token không theo tổ chức. */
export function serviceTokenCacheKey(
  organizeId: string | null | undefined,
  account: string | null | undefined,
): string {
  const acc = (account ?? '').trim();
  // dot-1652: encode từng phần như userTokenCacheKey — '@' trong
  // tài khoản/tổ chức không va chạm khóa token tổ chức khác.
  return acc
    ? `${encodeURIComponent(acc)}@${encodeURIComponent((organizeId ?? '').trim())}`
    : 'app-token';
}

const serviceTokenCache = new Map<string, CachedToken>();
/** dot-185: trang chủ gọi 5 endpoint song song — gộp xin token dịch vụ thành 1 request (theo khóa tổ chức dot-1619). */
const serviceTokenInflight = new Map<string, Promise<string>>();

export async function getServiceToken(organizeId?: string | null): Promise<string> {
  const org = organizeId?.trim() || '';
  const account = process.env.SVC_NEXTJS_ACCOUNT?.trim();
  const key = serviceTokenCacheKey(org, account);
  // dot-1756: prune khi vào như cache user ở trên.
  for (const [k, v] of serviceTokenCache) {
    if (v.expiresAtMs <= Date.now()) serviceTokenCache.delete(k);
  }
  const cached = serviceTokenCache.get(key);
  if (cached && cached.expiresAtMs - Date.now() > 60_000) {
    return cached.token;
  }
  const pending = serviceTokenInflight.get(key);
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
  for (const [k, v] of serviceTokenCache) {
    if (v.expiresAtMs <= Date.now()) serviceTokenCache.delete(k);
  }
  serviceTokenCache.set(key, { token: res.Token, expiresAtMs: tokenCacheExpiresAtMs(res.Token) });
  return res.Token;
  })();
  serviceTokenInflight.set(key, promise);
  try {
    return await promise;
  } finally {
    if (serviceTokenInflight.get(key) === promise) serviceTokenInflight.delete(key);
  }
}

import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { authCenterUrl } from './env';
import { pickOrganizeId, resolveTopOrganizeId } from './catalog';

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

const TokenSchema = z.object({ Token: z.string().min(1) });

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
    // dot-1633: exp=1e999 parse thành Infinity -> cache token vô hạn,
    // không bao giờ xin lại sau khi token thật hết hạn; exp âm/0 cũng
    // không phải hạn thật. Chỉ số hữu hạn >0 mới là exp.
    const exp = (payload as { exp?: unknown } | null)?.exp;
    return typeof exp === 'number' && Number.isFinite(exp) && exp > 0 ? exp : null;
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

/** JWT theo user thật; tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s). */
export async function getUserToken(operator: OperatorModel): Promise<string> {
  // dot-1633: token hết hạn của user không quay lại nằm mãi trong cache —
  // quét xóa khi cache lớn để Map không phình vô hạn theo thời gian chạy.
  if (cache.size >= 500) {
    const now = Date.now();
    for (const [k, v] of cache) if (v.expiresAtMs <= now) cache.delete(k);
  }
  const account = pickOrganizeId(operator?.userCode, operator?.userName);
  const organizeId = operator ? resolveTopOrganizeId(operator) : '';
  const key = `${pickOrganizeId(operator?.userId, account)}@${organizeId}`;
  const cached = cache.get(key);
  if (cached && cached.expiresAtMs - Date.now() > 60_000) return cached.token;
  const pending = inflight.get(key);
  if (pending) return pending;
  const promise = (async (): Promise<string> => {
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
        UserName: pickOrganizeId(operator.userName, account),
        Account: account,
        Timestamp: formatDotNetTimestamp(),
        KeyLicense: BASE_API_LICENSE,
      },
    },
    TokenSchema,
  );
  // dot-1637: Token trắng qua min(1) rồi cache/gửi Bearer trắng.
  const token = res.Token.trim();
  if (!token) throw new Error('API gốc cấp mã truy cập không hợp lệ');
  const exp = decodeJwtExp(token);
  cache.set(key, { token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 });
  return token;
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
let cachedServiceToken: (CachedToken & { key: string }) | null = null;
/** dot-185: trang chủ gọi 5 endpoint song song — gộp xin token dịch vụ thành 1 request. */
let serviceInflight: { key: string; promise: Promise<string> } | null = null;

export async function getServiceToken(organizeId?: string | null): Promise<string> {
  // dot-1637: cache/inflight cũ không theo org+tài khoản — token mint
  // cho org A bị dùng lại cho org B (claims OrganizeId sai cơ sở).
  const org = typeof organizeId === 'string' ? organizeId.trim() : '';
  const account = process.env.SVC_NEXTJS_ACCOUNT?.trim();
  const key = `${account ?? ''}@${org}`;
  if (cachedServiceToken?.key === key && cachedServiceToken.expiresAtMs - Date.now() > 60_000) {
    return cachedServiceToken.token;
  }
  if (serviceInflight?.key === key) return serviceInflight.promise;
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
  const token = res.Token.trim();
  if (!token) throw new Error('API gốc cấp mã truy cập không hợp lệ');
  const exp = decodeJwtExp(token);
  cachedServiceToken = { key, token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return token;
  })();
  serviceInflight = { key, promise };
  try {
    return await promise;
  } finally {
    if (serviceInflight?.promise === promise) serviceInflight = null;
  }
}

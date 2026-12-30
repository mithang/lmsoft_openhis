import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { authCenterUrl } from './env';

/**
 * JWT theo user thật từ AuthCenter 8015 — dùng chung cho các BFF route cần
 * gọi BaseAPI có phân quyền (mẫu đầu tiên: GetRegAppList, dot-53 #58 ở
 * web-sso; dot-55 #60 danh mục dùng chung dùng lại y nguyên ở Base Web).
 *
 * Luồng (đã verify sống vòng BFF-APP-REG + probe dot-55):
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

// Vòng 20 S5: token AuthCenter là JWT/GUID ASCII không khoảng
// trắng — chuỗi trắng/chứa khoảng trắng/điều khiển là lệch đặc
// tả, từ chối tại schema thay vì đệm rồi gắn vào Authorization.
const TokenSchema = z.object({
  Token: z.string().regex(/^[!-~]+$/, 'mã truy cập không hợp lệ'),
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
    // Vòng 20 S5: cả ba phần phải là base64url không rỗng —
    // Buffer base64 bỏ qua ký tự lạ nên phần rác vẫn có thể
    // giải ra payload và đọc hạn giả.
    if (
      parts.length !== 3 ||
      !parts.every((p) => /^[A-Za-z0-9_-]+$/.test(p))
    ) {
      return null;
    }
    const payload: unknown = JSON.parse(
      Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'),
    );
    // dot-3372: exp lệch spec trước đây qua nguyên — Infinity làm
    // expiresAtMs=Infinity (token cache vĩnh viễn, không bao giờ xin
    // lại), lẻ/âm/0 thành hạn giả. Chỉ exp nguyên dương an toàn
    // (giây epoch AuthCenter) mới là hạn thật; còn lại null để
    // caller dùng fallback 60s như cũ, không cache vô hạn.
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
    const exp = (payload as { exp?: unknown }).exp;
    if (typeof exp !== 'number' || !Number.isSafeInteger(exp) || exp <= 0) {
      return null;
    }
    // Vòng 20 S5: JWT AuthCenter TTL 1 giờ — exp xa hơn 7 ngày
    // trong tương lai là lệch đặc tả; trả null để caller chỉ đệm
    // 60 giây như khi thiếu exp, không đệm gần vĩnh viễn.
    const maxExp = Math.floor(Date.now() / 1000) + 7 * 24 * 3600;
    return exp <= maxExp ? exp : null;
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
 * Vòng 24 S5: dọn mục đệm đã hết hạn mỗi lần truy cập — trước
 * đây JWT hết hạn nằm lại trong Map vô hạn (giữ bí mật quá hạn
 * trong bộ nhớ và Map chỉ tăng theo số danh tính/cơ sở từng xin).
 */
function pruneExpiredTokens(map: Map<string, CachedToken>): void {
  const now = Date.now();
  for (const [k, v] of map) {
    if (v.expiresAtMs <= now) map.delete(k);
  }
}

/** JWT theo user thật; tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s). */
export async function getUserToken(operator: OperatorModel): Promise<string> {
  // Vòng 20 S5: danh tính xin token là userCode đã trim — thiếu/
  // trắng thì từ chối, không lấy tên hiển thị làm Account. Khóa
  // đệm là bộ ba JSON [account, userId, cơ sở] không nhập nhằng:
  // khóa cũ `userId ?? userCode` ghép `@` khiến userId rỗng dùng
  // chung JWT giữa mọi người dùng cùng cơ sở và ranh giới `@`
  // trong giá trị làm hai cặp danh tính/cơ sở trùng một khóa.
  // Cơ sở: topOrganizeId đã trim, trắng/thiếu mới lùi organizeId.
  const account = operator.userCode?.trim() ?? '';
  if (!account) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  const userId = operator.userId?.trim() ?? '';
  const organizeId =
    operator.topOrganizeId?.trim() || operator.organizeId?.trim() || '';
  const userName = operator.userName?.trim() || account;
  // Vòng 24 S5: khóa đệm gồm cả userName hiệu lực — thân
  // GetUserToken ràng UserName nên hai phiên cùng mã/cơ sở khác
  // tên hiển thị không được dùng chung JWT mint cho tên đầu tiên.
  const key = JSON.stringify([account, userId, organizeId, userName]);
  pruneExpiredTokens(cache);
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
        UserCode: account,
        UserName: userName,
        Account: account,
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
// Vòng 20 S5: đệm theo [tài khoản dịch vụ, cơ sở] — thân
// GetUserToken ràng OrganizeId nên một ô đệm chung từng trả JWT
// mint cho cơ sở này khi caller xin cơ sở khác. Nhánh app-token
// (chưa cấu hình tài khoản) không ràng cơ sở nên dùng chung một
// khóa như cũ.
const serviceCache = new Map<string, CachedToken>();
/** dot-185: trang chủ gọi 5 endpoint song song — gộp xin token dịch vụ thành 1 request. */
const serviceInflight = new Map<string, Promise<string>>();

export async function getServiceToken(organizeId?: string | null): Promise<string> {
  const org = organizeId?.trim() || '';
  const account = process.env.SVC_NEXTJS_ACCOUNT?.trim() || '';
  const key = JSON.stringify([account, account ? org : '']);
  pruneExpiredTokens(serviceCache);
  const cached = serviceCache.get(key);
  if (cached && cached.expiresAtMs - Date.now() > 60_000) {
    return cached.token;
  }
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
  const exp = decodeJwtExp(res.Token);
  serviceCache.set(key, { token: res.Token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 });
  return res.Token;
  })();
  serviceInflight.set(key, promise);
  try {
    return await promise;
  } finally {
    if (serviceInflight.get(key) === promise) serviceInflight.delete(key);
  }
}

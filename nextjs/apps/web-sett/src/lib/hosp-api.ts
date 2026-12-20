import { createHash } from 'node:crypto';
import type { OperatorModel } from '@his-next/shared-types';
import { hospApiUrl, svcNextjsAccount, svcNextjsPassword } from './env';
import { bffNoteText } from './bff-envelope';
import { pickOrganizeId } from './catalog';

/**
 * dot-162 — client HOSP.API rút gọn cho Sett (copy thu hẹp mẫu
 * web-base-web lib/base-api.ts + visit-num.ts dot-147/161): chỉ dùng cho
 * đổi mật khẩu cá nhân User_SubmitPersonalPassword trên BaseController.
 * Contract: POST {HOSP_API_URL}/api/Base/User_SubmitPersonalPassword,
 * envelope {Token, TokenType:"base.api", Timestamp, OrganizeId, userCode,
 * userName, newpwd}; trả {code:10000,msg,data}. Token dịch vụ svc-nextjs
 * qua Auth/GetToken (credential chỉ qua env SVC_NEXTJS_*, BFF tự MD5;
 * token GUID Redis TTL trượt 20 phút nên cache 15 phút; token bị từ chối
 * thì xin mới + retry đúng 1 lần).
 * Identity lấy từ session đã kiểm chứng phía BFF — client không khai được
 * userCode/OrganizeId (route chỉ nhận newpwd/renewpwd). Backend chỉ đổi
 * mật khẩu của chính userCode trong envelope (RevisePassword(newpwd,
 * user.Id)); renewpwd chỉ để BFF đối chiếu khớp như action gốc
 * SubmitPersonalPassword(newpwd, renewpwd) nên không gửi xuống backend.
 * Gốc KHÔNG hỏi mật khẩu cũ — form không có oldPassword, ghi rõ trên UI.
 */

export const HOSP_TOKEN_TYPE = 'base.api';
const TOKEN_CACHE_MS = 15 * 60 * 1000;
const TOKEN_REFRESH_BEFORE_MS = 60_000;

/** Regex độ phức tạp gốc SubmitPersonalPassword: 6-16 ký tự, chữ + số. */
export const PERSONAL_PASSWORD_REGEX = /^(?![0-9]+$)(?![a-zA-Z]+$)[0-9A-Za-z]{6,16}$/;

/** Kiểm tra cặp mật khẩu như gốc; trả thông điệp lỗi hoặc null nếu đạt. */
export function validatePersonalPassword(newpwd: unknown, renewpwd: unknown): string | null {
  if (typeof newpwd !== 'string' || !newpwd.trim()) return 'Vui lòng nhập mật khẩu mới';
  if (typeof renewpwd !== 'string' || renewpwd !== newpwd) return 'Hai lần nhập mật khẩu không khớp';
  if (!PERSONAL_PASSWORD_REGEX.test(newpwd)) {
    return 'Mật khẩu chưa đủ phức tạp: 6-16 ký tự, phải bao gồm chữ cái và số';
  }
  return null;
}

export function formatHospTimestamp(d = new Date()): string {
  // dot-2050: Timestamp envelope là giờ tường naive (không múi giờ)
  // — gốc .NET gửi DateTime.Now trên server bệnh viện (ICT), backend
  // chỉ bắt buộc có Timestamp, không kiểm cửa sổ lệch giờ (mẫu Herp
  // dot-1693). Getter local trên container UTC lệch -7 giờ; nay quy
  // instant về Asia/Ho_Chi_Minh, giữ nguyên định dạng. Date invalid
  // fallback giờ hiện tại thay chuỗi NaN (mẫu Sett dot-1637).
  const safe = d instanceof Date && Number.isFinite(d.getTime()) ? d : new Date();
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(safe).map((p) => [p.type, p.value]),
  );
  const hour = String(Number(parts.hour) % 24).padStart(2, '0');
  return `${parts.year.padStart(4, '0')}-${parts.month}-${parts.day}T${hour}:${parts.minute}:${parts.second}`;
}

/**
 * Payload gửi backend: chỉ newpwd + envelope/identity đặt sau nên không
 * field nào của client ghi đè được userCode/OrganizeId/token.
 */
export function buildPersonalPasswordPayload(
  newpwd: string,
  token: string,
  operator: OperatorModel,
  now = new Date(),
): Record<string, unknown> {
  return {
    newpwd,
    OrganizeId: pickOrganizeId(operator?.organizeId, operator?.topOrganizeId),
    Token: token,
    TokenType: HOSP_TOKEN_TYPE,
    Timestamp: formatHospTimestamp(now),
    userCode: pickOrganizeId(operator?.userCode),
    userName: pickOrganizeId(operator?.userName),
  };
}

let cachedToken: { token: string; expiresAtMs: number } | null = null;
let inFlight: Promise<string> | null = null;

async function getHospToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAtMs - Date.now() > TOKEN_REFRESH_BEFORE_MS) {
    return cachedToken.token;
  }
  inFlight ??= (async () => {
    const passwordMd5 = createHash('md5').update(svcNextjsPassword(), 'utf-8').digest('hex');
    const res = await fetch(`${hospApiUrl()}/api/Auth/GetToken`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        Account: svcNextjsAccount(),
        Password: passwordMd5,
        TokenType: HOSP_TOKEN_TYPE,
        Timestamp: formatHospTimestamp(),
      }),
      signal: AbortSignal.timeout(30000),
    });
    const json = (await res.json().catch(() => null)) as {
      code?: number;
      msg?: string;
      sub_msg?: string;
      data?: { token?: string };
    } | null;
    // dot-1611: msg/sub_msg object/blank không thành "[object Object]";
    // token phải chuỗi có nội dung mới cache (blank/object -> lỗi thật).
    const token = bffNoteText(json?.data?.token)?.trim() ?? null; // dot-1633: token có khoảng trắng quanh không cache/gửi nguyên văn
    if (!res.ok || json?.code !== 10000 || !token) {
      throw new Error(
        bffNoteText(json?.sub_msg) ?? bffNoteText(json?.msg) ?? `API gốc cấp mã truy cập trả HTTP ${res.status}`,
      );
    }
    cachedToken = { token, expiresAtMs: Date.now() + TOKEN_CACHE_MS };
    return token;
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

function isTokenInvalid(msg: string): boolean {
  return /token/i.test(msg) && /(không hợp lệ|hết hạn|invalid|expired|bắt buộc|required)/i.test(msg);
}

async function postPersonalPassword(operator: OperatorModel, newpwd: string, token: string): Promise<string> {
  const res = await fetch(`${hospApiUrl()}/api/Base/User_SubmitPersonalPassword`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(buildPersonalPasswordPayload(newpwd, token, operator)),
    signal: AbortSignal.timeout(30000),
  });
  const json = (await res.json().catch(() => null)) as {
    code?: number;
    msg?: string;
    sub_msg?: string;
    data?: unknown;
  } | null;
  if (!res.ok || json?.code !== 10000) {
    throw new Error(bffNoteText(json?.sub_msg) ?? bffNoteText(json?.msg) ?? `API gốc trả HTTP ${res.status}`);
  }
  return bffNoteText(json.data) ?? 'Đặt lại mật khẩu thành công.';
}

/** Đổi mật khẩu của chính operator trong session qua HOSP.API. */
export async function submitPersonalPassword(operator: OperatorModel, newpwd: string): Promise<string> {
  if (!pickOrganizeId(operator?.userCode)) throw new Error('Không xác định được tài khoản hiện tại');
  const token = await getHospToken();
  try {
    return await postPersonalPassword(operator, newpwd, token);
  } catch (e) {
    // dot-2057: throw non-Error (object/mảng/bool) không qua String(e)
    // khớp giả 'token invalid' rồi retry ghi mật khẩu; chỉ message thật.
    const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
    if (!isTokenInvalid(msg)) throw e;
    if (cachedToken?.token === token) cachedToken = null;
    return postPersonalPassword(operator, newpwd, await getHospToken());
  }
}

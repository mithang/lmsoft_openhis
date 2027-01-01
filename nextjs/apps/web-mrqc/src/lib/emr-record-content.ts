import { createHash } from 'node:crypto';
import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { emrApiUrl, svcNextjsAccount, svcNextjsPassword } from './env';
import { formatMrqcTimestamp } from './mrqc-api';
import { rejectSecretFields } from './secret-guard';

/**
 * Vòng 18 S5 — đọc TOÀN VĂN hồ sơ cho MedicalCenter/PreView (mục 5).
 *
 * Gốc .NET: MedicalCenter/Index chọn dòng cây văn bản rồi gọi
 * FileOpen(seleRow.Mblj); partial PreView dùng DCSoft.Writer
 * (Windows/IE, không có bản .NET Core) LoadDocumentFromFile(Mblj) đọc
 * file XML của văn bản rồi LoadPrintPreview. Mblj do central API dựng
 * từ blxtml + blxtmc_yj + '.xml' (MedicalBlDmnService.MedicalCenterBlwsTree).
 *
 * Đường đọc tương đương đã tồn tại và đang dùng ở web-emr (dot-145):
 * EMR.API `POST api/Emr/GetRecordContent {blid, bllx, zyh}` kiểm tra
 * quan hệ hồ sơ theo OrganizeId + zyh (RequireRelation) rồi đọc file
 * HTML cùng văn bản (blxtml/SafeFileName(blxtmc_yj).html, containment
 * trong EmrFileRoot) — chỉ đọc, không khóa văn bản, không ghi backup
 * như web gốc. Vì vậy KHÔNG nhân bản logic đọc file vào MRQC.API
 * (MRQC.API không có repository EMR/EmrFileRoot; thêm vào là hai nơi
 * cùng đọc một kho file, lệch nhau khi cấu hình đổi).
 *
 * Xác thực mẫu web-emr: Auth/GetToken bằng tài khoản dịch vụ
 * svc-nextjs (credential chỉ qua env SVC_NEXTJS_*, BFF tự MD5),
 * TokenType='EMR', TTL cố định 2 giờ nên cache 100 phút. Identity
 * người dùng thật do BFF truyền từ phiên đã kiểm chứng; client không
 * khai được identity/tổ chức (envelope dựng phía server, xem dưới).
 */

export const EMR_RECORD_TOKEN_TYPE = 'EMR';
export const EMR_RECORD_APP_ID = 'His.NextJS';
/** Cache token 100 phút (TTL backend EMR cố định 2h, không trượt — web-emr dot-145). */
export const EMR_RECORD_TOKEN_CACHE_MS = 100 * 60 * 1000;

export interface RecordContentQuery {
  blid: string;
  bllx: string;
  zyh: string;
}

export interface RecordContentIdentity {
  userCode: string;
  rygh: string;
}

/**
 * Envelope request: khóa nghiệp vụ trước, envelope + identity canonical
 * sau — payload lạ không ghi đè được Token/AppId/identity/OrganizeId.
 */
export function buildRecordContentEnvelope(
  q: RecordContentQuery,
  token: string,
  identity: RecordContentIdentity,
  organizeId: string,
  now = new Date(),
): Record<string, unknown> {
  return {
    blid: q.blid,
    bllx: q.bllx,
    zyh: q.zyh,
    AppId: EMR_RECORD_APP_ID,
    OrganizeId: organizeId,
    Token: token,
    TokenType: EMR_RECORD_TOKEN_TYPE,
    Timestamp: formatMrqcTimestamp(now),
    userCode: identity.userCode,
    rygh: identity.rygh,
  };
}

/**
 * GetRecordContent luôn trả {html, meta} (html = File.ReadAllText,
 * '' là tệp rỗng thật; meta = MetaOf luôn object). Thiếu khóa/null/
 * sai kiểu là lệch spec backend — fail-closed để BFF trả lỗi rõ thay
 * vì hiển thị văn bản rỗng giả. Field meta giữ passthrough có kiểm
 * secret; route chỉ chọn subset hiển thị, không trả nguyên meta.
 */
export const RecordContentSchema = rejectSecretFields(
  z
    .object({
      html: z.string(),
      meta: z.object({}).passthrough(),
    })
    .passthrough(),
);
export type RecordContent = z.infer<typeof RecordContentSchema>;

/**
 * Làm sạch HTML văn bản phía server trước khi trả browser (mẫu
 * sanitizeRecordHtml của web-emr, bổ sung gỡ <style> để văn bản
 * không phủ giao diện cổng): gỡ script/iframe/object/embed/form/
 * link/meta/base/style, thuộc tính sự kiện on*, href/src javascript:.
 * Nội dung trình bày (bảng, đoạn văn, style inline) giữ nguyên.
 */
export function sanitizeRecordHtml(html: string): string {
  return html
    .replace(/<\s*(script|iframe|object|form|style)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
    .replace(/<\/?\s*(script|iframe|object|embed|form|link|meta|base|style)\b[^>]*\/?>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    // Vòng 19 S2: javascript: cả dạng không nháy và chèn khoảng
    // trắng/tab/newline trong scheme (trình duyệt bỏ qua các ký tự
    // đó khi phân giải URL nên vẫn chạy như javascript: thường).
    .replace(
      /\s(href|src)\s*=\s*("\s*j[\s]*a[\s]*v[\s]*a[\s]*s[\s]*c[\s]*r[\s]*i[\s]*p[\s]*t[\s]*:[^"]*"|'\s*j[\s]*a[\s]*v[\s]*a[\s]*s[\s]*c[\s]*r[\s]*i[\s]*p[\s]*t[\s]*:[^']*'|javascript:[^\s>]*)/gi,
      '',
    );
}

const GetTokenDataSchema = rejectSecretFields(
  z.object({ token: z.string().regex(/^[!-~]+$/, 'token không hợp lệ') }).passthrough(),
  ['token'],
);

let _client: ApiClient | null = null;
function client(): ApiClient {
  _client ??= new ApiClient({ baseUrl: emrApiUrl(), timeoutMs: 30000, maxRetries: 1 });
  return _client;
}

/**
 * Vòng 19 S2 (mẫu web-emr dot-145): cache token + GetToken đang bay
 * lưu trên globalThis — Next bundle mỗi route một instance module
 * riêng nên biến module không dùng chung toàn process; đồng thời
 * nhiều lần đọc lúc chưa có cache chỉ xin token 1 lần thay vì mỗi
 * request một GetToken (mỗi lần là một lần CheckPwd ở BaseAPI).
 */
interface EmrRecordTokenStore {
  cached: { token: string; expiresAtMs: number } | null;
  inFlight: Promise<string> | null;
}
const tokenStore: EmrRecordTokenStore = (() => {
  const g = globalThis as Record<symbol, EmrRecordTokenStore | undefined>;
  const key = Symbol.for('his-next.mrqc-emr-record-token-store');
  g[key] ??= { cached: null, inFlight: null };
  return g[key];
})();

/** Lỗi backend báo token không hợp lệ/hết hạn (để xin token mới + retry 1 lần). */
export function isEmrRecordTokenInvalidError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
  return /token/i.test(msg) && /(không hợp lệ|hết hạn|invalid|expired)/i.test(msg);
}

async function getEmrRecordToken(): Promise<string> {
  if (tokenStore.cached && tokenStore.cached.expiresAtMs - Date.now() > 60_000) {
    return tokenStore.cached.token;
  }
  tokenStore.inFlight ??= (async () => {
    const passwordMd5 = createHash('md5').update(svcNextjsPassword(), 'utf-8').digest('hex');
    const res = (await client().post(
      '/api/Auth/GetToken',
      {
        AppId: EMR_RECORD_APP_ID,
        Account: svcNextjsAccount(),
        Password: passwordMd5,
        TokenType: EMR_RECORD_TOKEN_TYPE,
        Timestamp: formatMrqcTimestamp(),
      },
      GetTokenDataSchema,
    )) as { token: string };
    tokenStore.cached = { token: res.token, expiresAtMs: Date.now() + EMR_RECORD_TOKEN_CACHE_MS };
    return res.token;
  })().finally(() => {
    tokenStore.inFlight = null;
  });
  return tokenStore.inFlight;
}

/** Bỏ cache token (chỉ khi vẫn là token vừa bị backend từ chối). */
function invalidateEmrRecordToken(token: string): void {
  if (tokenStore.cached?.token === token) tokenStore.cached = null;
}

/**
 * Đọc toàn văn một văn bản hồ sơ (chỉ đọc). Lỗi backend ném lên route.
 * Vòng 19 S2: token cache có thể chết trước mốc 100 phút (EMR.API
 * bật lại, Redis bị xóa) — backend báo token không hợp lệ thì bỏ
 * cache, xin token mới và retry đúng 1 lần (đọc thuần, request cũ
 * chưa được backend thực thi nên an toàn); lỗi khác ném nguyên.
 */
export async function getRecordContent(
  q: RecordContentQuery,
  identity: RecordContentIdentity,
  organizeId: string,
): Promise<RecordContent> {
  const token = await getEmrRecordToken();
  try {
    return await client().post(
      '/api/Emr/GetRecordContent',
      buildRecordContentEnvelope(q, token, identity, organizeId),
      RecordContentSchema,
    );
  } catch (e) {
    if (!isEmrRecordTokenInvalidError(e)) throw e;
    invalidateEmrRecordToken(token);
    const fresh = await getEmrRecordToken();
    return client().post(
      '/api/Emr/GetRecordContent',
      buildRecordContentEnvelope(q, fresh, identity, organizeId),
      RecordContentSchema,
    );
  }
}

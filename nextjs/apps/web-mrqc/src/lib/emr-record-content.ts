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
 *
 * Vòng 20 S1: trình duyệt parse thuộc tính cả khi dấu phân cách là
 * '/' (`<svg/onload=...>`) hoặc ngay sau dấu nháy đóng thuộc tính
 * trước (`<img src="x"onerror=...>`), và giải mã entity trong giá
 * trị thuộc tính trước khi phân giải URL (`&#106;avascript:`,
 * `java&#9;script:` vẫn chạy như javascript:). Vì vậy on* nhận mọi
 * dấu phân cách đó, còn thuộc tính URL (href/src/xlink:href/
 * formaction/action/background/poster) được giải mã entity + bỏ
 * tab/newline/ký tự điều khiển đầu rồi mới xét scheme nguy hiểm
 * (javascript/vbscript/livescript/mocha, data:text/html và
 * data:image/svg+xml ở thuộc tính điều hướng). animate/set (SMIL
 * gán href) gỡ hẳn; noscript/template chỉ gỡ thẻ, giữ nội dung
 * (giữ thẻ thì nội dung thành văn bản thô/trơ, hiện rỗng giả).
 * ping (gửi tracking khi bấm link) và style chứa
 * expression()/javascript:/behavior gỡ bỏ; ảnh nhúng data:image/*
 * và style trình bày thường giữ nguyên.
 */
const NAMED_ATTR_ENTITIES: Record<string, string> = {
  tab: '\t',
  newline: '\n',
  colon: ':',
  sol: '/',
};

function decodeAttrEntities(value: string): string {
  const fromCode = (code: number) =>
    Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_m, hex: string) => fromCode(parseInt(hex, 16)))
    .replace(/&#(\d+);?/g, (_m, dec: string) => fromCode(parseInt(dec, 10)))
    .replace(/&(tab|newline|colon|sol);/gi, (_m, name: string) => NAMED_ATTR_ENTITIES[name.toLowerCase()] ?? '');
}

function unquoteAttrValue(raw: string): string {
  return raw.length >= 2 && (raw.startsWith('"') || raw.startsWith("'")) ? raw.slice(1, -1) : raw;
}

/** URL thuộc tính có scheme chạy mã/điều hướng tới tài liệu mã hay không. */
function isDangerousAttrUrl(attr: string, rawValue: string): boolean {
  const url = decodeAttrEntities(rawValue)
    .replace(/[\t\n\r]/g, '')
    .replace(/^[\u0000-\u0020]+/, '')
    .toLowerCase();
  if (/^(javascript|vbscript|livescript|mocha):/.test(url)) return true;
  if (url.startsWith('data:')) {
    const mediaType = url.slice('data:'.length).split(/[;,]/, 1)[0].trim();
    if (mediaType === 'text/html' || mediaType === 'application/xhtml+xml') return true;
    // Ảnh SVG nhúng qua src/poster/background không chạy mã; qua
    // href/formaction/action thì bấm vào mở tài liệu SVG có mã.
    if (
      mediaType === 'image/svg+xml' &&
      attr !== 'src' &&
      attr !== 'poster' &&
      attr !== 'background'
    ) {
      return true;
    }
  }
  return false;
}

export function sanitizeRecordHtml(html: string): string {
  return html
    .replace(/<\s*(script|iframe|object|form|style|animate|set)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
    .replace(
      /<\/?\s*(script|iframe|object|embed|form|link|meta|base|style|animate|set|noscript|template)\b[^>]*\/?>/gi,
      '',
    )
    .replace(/([\s/"'])on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '$1')
    .replace(
      /([\s/"'])(xlink:href|href|src|formaction|action|background|poster)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,
      (match, sep: string, attr: string, raw: string) =>
        isDangerousAttrUrl(attr.toLowerCase(), unquoteAttrValue(raw)) ? sep : match,
    )
    .replace(/([\s/"'])ping\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '$1')
    .replace(
      /([\s/"'])style\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,
      (match, sep: string, raw: string) => {
        const value = decodeAttrEntities(unquoteAttrValue(raw))
          .replace(/[\t\n\r]/g, '')
          .toLowerCase();
        return /expression\s*\(|javascript:|vbscript:|behavior\s*:|-moz-binding/.test(value)
          ? sep
          : match;
      },
    );
}

/**
 * Meta hiển thị của toàn văn: chỉ chuỗi thật có nội dung (đã trim)
 * mới trả; rỗng/toàn khoảng trắng/sai kiểu thành null để giao diện
 * fallback ('—'/số nhập viện đã chọn) thay vì ô trống giả.
 */
export function recordMetaText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * Ngày lập (blrq là DateTime? phía EMR.API, serialize ISO): hiện
 * dd/MM/yyyy HH:mm thay vì chuỗi ISO thô có chữ T; giá trị không
 * phải ISO giữ nguyên như dữ liệu gốc, rỗng thành null.
 */
export function recordMetaDateText(value: unknown): string | null {
  const text = recordMetaText(value);
  if (!text) return null;
  const m =
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(
      text,
    );
  if (!m) return text;
  const [, year, month, day, hour, minute] = m;
  const monthNum = Number(month);
  const dayNum = Number(day);
  if (monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31) return text;
  if (hour !== undefined && (Number(hour) > 23 || Number(minute) > 59)) return text;
  const date = `${day}/${month}/${year}`;
  return hour !== undefined ? `${date} ${hour}:${minute}` : date;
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

/**
 * Vòng 20 S1 — thông báo lỗi toàn văn cho người dùng: EMR.API tắt/
 * không kết nối được, phản hồi quá lâu, HTTP lỗi, token dịch vụ bị
 * từ chối sau retry, thiếu cấu hình BFF đều thành câu tiếng Việt
 * có dấu rõ việc cần làm, không lộ message kỹ thuật ("HTTP 503",
 * "Internal Server Error", tên biến env, "Token..."). Lỗi nghiệp
 * vụ tiếng Việt của backend (vd "Không tìm thấy tệp bệnh án.")
 * giữ nguyên để người dùng biết đúng nguyên nhân.
 */
export function recordContentErrorMessage(e: unknown): string {
  const message = e instanceof Error ? e.message.trim() : '';
  const name = e instanceof Error ? e.name : '';
  const code =
    e !== null && typeof e === 'object' && typeof (e as { code?: unknown }).code === 'string'
      ? ((e as { code: string }).code as string)
      : '';
  if (/^Thiếu cấu hình/.test(message)) {
    return 'Hệ thống chưa được cấu hình đầy đủ để đọc toàn văn hồ sơ. Vui lòng liên hệ quản trị hệ thống.';
  }
  if (isEmrRecordTokenInvalidError(e)) {
    return 'Không xác thực được với hệ thống bệnh án điện tử để đọc toàn văn hồ sơ. Vui lòng thử lại sau.';
  }
  if (
    code === 'NETWORK' ||
    /fetch failed|failed to fetch|networkerror|load failed|network request failed/i.test(message)
  ) {
    return 'Không kết nối được hệ thống bệnh án điện tử để đọc toàn văn hồ sơ. Vui lòng thử lại sau.';
  }
  if (
    code === 'TIMEOUT' ||
    name === 'AbortError' ||
    name === 'TimeoutError' ||
    /timed?\s?out|abort/i.test(message)
  ) {
    return 'Hệ thống bệnh án điện tử phản hồi quá lâu khi đọc toàn văn hồ sơ. Vui lòng thử lại sau.';
  }
  if (code === 'BAD_SCHEMA') {
    return 'Dữ liệu toàn văn hồ sơ trả về không đúng định dạng. Vui lòng thử lại sau hoặc liên hệ quản trị hệ thống.';
  }
  // Message đã có dấu tiếng Việt là lỗi nghiệp vụ của backend/BFF.
  if (message && /[\u00c0-\u024f\u1e00-\u1eff]/.test(message)) return message;
  if (/^HTTP_\d+$/.test(code) || /^HTTP \d+$/.test(message)) {
    return 'Hệ thống bệnh án điện tử đang không sẵn sàng để đọc toàn văn hồ sơ. Vui lòng thử lại sau.';
  }
  return 'Không tải được toàn văn hồ sơ. Vui lòng thử lại sau.';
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

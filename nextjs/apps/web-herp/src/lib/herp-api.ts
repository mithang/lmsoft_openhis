import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { OperatorModel } from '@his-next/shared-types';
import { herpApiUrl, svcNextjsAccount, svcNextjsPassword } from './env';
import { herpVietnamTimestamp } from './herp-date';
import { identityText } from './identity-text';
import { HERP_UPLOAD_TOO_LARGE_MESSAGE, isHerpUploadTooLarge } from './upload';

/**
 * Client BFF gọi Herp.API 5336 — dot-146 (parity web .NET Herp).
 * Xác thực mẫu dot-143/145: `Auth/GetToken` bằng tài khoản dịch vụ
 * `svc-nextjs` (credential chỉ qua env SVC_NEXTJS_*, BFF tự MD5 lúc gọi),
 * TokenType='Herp'. Token Herp TTL trượt 20 phút (RedisTokenStore gốc) nên
 * cache 15 phút; token bị từ chối thì xin mới + retry đúng 1 lần (request
 * chưa được backend thực thi khi token invalid).
 *
 * Mỗi request POST `api/Herp/<Action>` bọc envelope
 * `{AppId, OrganizeId, Token, TokenType, Timestamp, identity...}` — identity
 * người dùng thật do BFF truyền từ phiên đã kiểm chứng; payload client không
 * ghi đè được envelope/identity (buildHerpEnvelope đặt envelope sau payload).
 * Giới hạn: backend tin identity do BFF truyền kèm svc token, BFF là biên
 * tin cậy duy nhất cho danh tính người dùng (như contract dot-145).
 */

export const HERP_TOKEN_TYPE = 'Herp';
export const HERP_APP_ID = 'His.NextJS';
export const HERP_TOKEN_CACHE_MS = 15 * 60 * 1000;
const TOKEN_REFRESH_BEFORE_MS = 60_000;

export interface HerpIdentity {
  userCode: string;
  rygh: string;
  userName: string;
  deptCode: string;
  deptName: string;
  staffId: string;
  warehouseId: string;
}

export function identityFromOperator(operator: OperatorModel): HerpIdentity {
  const extra = operator as Record<string, unknown>;
  // dot-2050: identity object/bool/không hữu hạn -> '' (guard ghi
  // chặn) thay '[object Object]' gửi xuống backend; số hữu hạn giữ.
  const str = (v: unknown) =>
    typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  return {
    userCode: str(operator.userCode),
    rygh: str(operator.rygh),
    userName: str(operator.userName),
    deptCode: str(operator.departmentCode ?? extra.deptCode),
    deptName: str(extra.departmentName ?? extra.deptName),
    staffId: str(operator.staffId),
    warehouseId: str(extra.warehouseId ?? extra.kfId),
  };
}

export function formatHerpTimestamp(d = new Date()): string {
  // dot-1693: giờ Việt Nam như DateTime.Now gốc (Lib Request.cs),
  // không lệch 7 giờ khi tiến trình Next chạy UTC.
  return herpVietnamTimestamp(d);
}

/** Payload trước, envelope + identity sau: client không ghi đè được. */
export function buildHerpEnvelope(
  payload: Record<string, unknown>,
  token: string,
  identity: HerpIdentity,
  organizeId: string,
  now = new Date(),
): Record<string, unknown> {
  // dot-2065: envelope/identity qua identityText — organizeId/token/
  // identity object/mảng/bool/Infinity (cast runtime) không thành
  // '[object Object]'/'true' gửi backend; deptCode/warehouseId payload
  // rác lùi identity thật thay vì thắng envelope.
  return {
    ...payload,
    AppId: HERP_APP_ID,
    OrganizeId: identityText(organizeId),
    Token: identityText(token),
    TokenType: HERP_TOKEN_TYPE,
    Timestamp: formatHerpTimestamp(now),
    userCode: identityText(identity.userCode),
    rygh: identityText(identity.rygh),
    userName: identityText(identity.userName),
    // deptCode/warehouseId là tham số lọc nghiệp vụ (chọn kho/khoa đích như
    // web gốc) nên payload được thắng; identity còn lại envelope ghi đè.
    deptCode: identityText(payload.deptCode) || identityText(identity.deptCode),
    deptName: identityText(identity.deptName),
    staffId: identityText(identity.staffId),
    warehouseId: identityText(payload.warehouseId) || identityText(identity.warehouseId),
  };
}

/** dot-2065: form field envelope upload — chỉ chuỗi/số hữu hạn qua
 * identityText; object/mảng/bool/Infinity thành '' thay vì
 * String(v ?? '') biến ['x'] thành 'x' giả / object thành
 * '[object Object]' trong multipart gửi Herp.API. */
export function herpEnvelopeFormEntries(
  envelope: Record<string, unknown>,
): [string, string][] {
  return Object.entries(envelope).map(([k, v]) => [k, identityText(v)]);
}

export const HerpRowSchema = z.record(z.string(), z.unknown());
export type HerpRow = z.infer<typeof HerpRowSchema>;

// dot-2076 (mẫu dot-2073/2074/2075): inline nullable cũ ném vỡ cả
// danh sách/envelope vì 1 field sai kiểu, z.number() còn cho
// Infinity/NaN lọt thành số giả. Chỉ chuỗi thật (nguyên văn) + số
// hữu hạn mới thành chuỗi, chỉ số hữu hạn thật mới là số; bool/
// Infinity/NaN/object/mảng -> null (thiếu), null/thiếu giữ nguyên.
const pageCount = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
        ? v
        : null,
  );
const pageNumber = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isSafeInteger(v) && v >= 1
        ? v
        : null,
  );

// dot-2108: dòng null/số/chuỗi/mảng lồng từng ném vỡ cả danh sách
// (z.record) hoặc crash render — lọc dòng object thật như dot-2104;
// records 1e21/nhỏ hơn dòng thật, total 0 cạnh dòng thật thành
// tổng/trang giả nên chốt ở transform dưới.
const pagedRows = z
  .array(z.unknown())
  .transform((rows) =>
    rows.filter(
      (r): r is Record<string, unknown> =>
        !!r && typeof r === 'object' && !Array.isArray(r),
    ),
  );

export const HerpPagedSchema = z
  .union([
    z
      .object({
        rows: pagedRows,
        total: pageCount,
        page: pageNumber,
        records: pageCount,
      })
      .passthrough(),
    pagedRows,
  ])
  .transform((v) =>
    Array.isArray(v)
      ? { rows: v, total: v.length, page: 1, records: v.length }
      : {
          rows: v.rows,
          total: v.total != null ? Math.max(v.total, v.rows.length > 0 ? 1 : 0) : v.rows.length,
          page: v.page ?? 1,
          records: Math.max(v.records ?? v.rows.length, v.rows.length),
        },
  );
export type HerpPaged = z.infer<typeof HerpPagedSchema>;

// dot-2114: kind 'rows' còn z.array(HerpRowSchema) trần — 1 dòng
// null/số/chuỗi/mảng lồng ném vỡ cả danh sách, trong khi pagedRows
// (dot-2108) cùng file đã lọc dòng object thật. Dòng gốc là entity
// object (List<VO> Herp.API); tái dùng pagedRows, data không phải
// mảng vẫn fail-closed như cũ.
export const HerpRowsSchema = pagedRows;

/** Kết quả ghi: {message,...} / bool / chuỗi / số / null — chuẩn hóa {result}. */
export const HerpAckSchema = z
  .union([z.boolean(), z.string(), z.number(), HerpRowSchema, z.null()])
  .transform((result) => ({ result }));
export type HerpAck = z.infer<typeof HerpAckSchema>;

const GetTokenDataSchema = z.object({ token: z.string().min(1) }).passthrough();

/**
 * dot-461: envelope Herp.API là {code,msg,sub_code,sub_msg,data} — lỗi
 * nghiệp vụ (vd tạo chứng từ nhiều dòng, duyệt chứng từ) là code=40004
 * (FAIL) kèm sub_msg tiếng Việt, msg=null, data=null (HerpController.Run
 * + Fail()). BusResultSchema/ApiClient dùng chung chỉ giữ {code,msg,data}
 * nên sub_msg bị strip và UI chỉ thấy "Lỗi nghiệp vụ (mã 40004)" — không
 * biết dòng nào/vì sao duyệt thất bại. Parse tại đây (như uploadHerpFile đã
 * làm) để giữ nguyên sub_msg; code != 10000 luôn throw, không bao giờ
 * thành ack thành công giả.
 */
type Row = Record<string, unknown>;

export function parseHerpEnvelope<T>(json: unknown, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>): T {
  if (!json || typeof json !== 'object' || typeof (json as Row).code !== 'number') {
    throw new Error('Dữ liệu trả về không đúng định dạng');
  }
  const env = json as { code: number; msg?: unknown; sub_msg?: unknown; data?: unknown };
  if (env.code !== 10000) {
    const detail =
      typeof env.sub_msg === 'string' && env.sub_msg.trim()
        ? env.sub_msg
        : typeof env.msg === 'string' && env.msg.trim()
          ? env.msg
          : `Lỗi nghiệp vụ (mã ${env.code})`;
    throw new Error(detail);
  }
  const parsed = dataSchema.safeParse(env.data ?? null);
  if (!parsed.success) throw new Error('Dữ liệu trả về không đúng định dạng');
  return parsed.data;
}

/** POST JSON tới Herp.API + parseHerpEnvelope; không retry ghi (tránh trùng chứng từ/duyệt lại), token-invalid retry ở callHerpPath. */
async function postHerpJson<T>(path: string, body: Record<string, unknown>, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${herpApiUrl()}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw new Error('Không kết nối được API gốc (mất kết nối hoặc quá thời gian chờ), vui lòng thử lại');
  }
  const json: unknown = await res.json().catch(() => null);
  if (json && typeof json === 'object' && typeof (json as Row).code === 'number') {
    return parseHerpEnvelope(json, dataSchema);
  }
  if (!res.ok) throw new Error(`API gốc trả HTTP ${res.status}`);
  throw new Error('Dữ liệu trả về không đúng định dạng');
}

interface HerpTokenStore {
  cached: { token: string; expiresAtMs: number } | null;
  inFlight: Promise<string> | null;
}
const tokenStore: HerpTokenStore = (() => {
  const g = globalThis as Record<symbol, HerpTokenStore | undefined>;
  const key = Symbol.for('his-next.herp-token-store');
  g[key] ??= { cached: null, inFlight: null };
  return g[key];
})();

export function herpTokenCacheValid(nowMs: number, expiresAtMs: number): boolean {
  return expiresAtMs - nowMs > TOKEN_REFRESH_BEFORE_MS;
}

export function isHerpTokenInvalidError(e: unknown): boolean {
  // dot-2057: throw non-Error (object/mảng/bool) không qua String(e)
  // khớp giả token-invalid rồi retry; chỉ message/chuỗi thật.
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
  return /token/i.test(msg) && /(không hợp lệ|hết hạn|invalid|expired|bắt buộc|required)/i.test(msg);
}

export async function getHerpToken(): Promise<string> {
  if (tokenStore.cached && herpTokenCacheValid(Date.now(), tokenStore.cached.expiresAtMs)) {
    return tokenStore.cached.token;
  }
  tokenStore.inFlight ??= (async () => {
    const passwordMd5 = createHash('md5').update(svcNextjsPassword(), 'utf-8').digest('hex');
    const res = await postHerpJson(
      '/api/Auth/GetToken',
      {
        AppId: HERP_APP_ID,
        Account: svcNextjsAccount(),
        Password: passwordMd5,
        TokenType: HERP_TOKEN_TYPE,
        Timestamp: formatHerpTimestamp(),
      },
      GetTokenDataSchema,
    );
    tokenStore.cached = { token: res.token, expiresAtMs: Date.now() + HERP_TOKEN_CACHE_MS };
    return res.token;
  })().finally(() => {
    tokenStore.inFlight = null;
  });
  return tokenStore.inFlight;
}

function invalidateHerpToken(token: string): void {
  if (tokenStore.cached?.token === token) tokenStore.cached = null;
}

export interface HerpCallContext {
  identity: HerpIdentity;
  organizeId: string;
}

// dot-2126: kind 'any' (z.unknown passthrough) go han — moi action
// spec .NET deu paged/rows/row/ack, khong con duong rac lot thang.
export type HerpResultKind = 'paged' | 'rows' | 'row' | 'ack';

/** Gọi 1 action Herp.API theo contract dot-146; kind quyết schema chuẩn hóa. */
export async function callHerp(
  action: string,
  payload: Record<string, unknown>,
  ctx: HerpCallContext,
  kind: HerpResultKind,
): Promise<unknown> {
  return callHerpPath(`/api/Herp/${action}`, payload, ctx, kind);
}

/**
 * dot-163: gọi Herp.API theo đường dẫn đầy đủ (vd /api/Default/SysConfigList)
 * — cùng envelope/token svc-nextjs như callHerp; action nghiệp vụ Herp/*
 * vẫn đi qua callHerp + allowlist herp-actions.
 */
export async function callHerpPath(
  path: string,
  payload: Record<string, unknown>,
  ctx: HerpCallContext,
  kind: HerpResultKind,
): Promise<unknown> {
  // dot-2084: schema chọn theo kind, T=unknown là OUTPUT, input unknown (mẫu post dot-2081) — không cast.
  const schema: z.ZodType<unknown, z.ZodTypeDef, unknown> =
    kind === 'paged'
      ? HerpPagedSchema
      : kind === 'rows'
        ? HerpRowsSchema
        : kind === 'row'
          ? HerpRowSchema.nullable()
          : HerpAckSchema;
  const token = await getHerpToken();
  try {
    return await postHerpJson(path, buildHerpEnvelope(payload, token, ctx.identity, ctx.organizeId), schema);
  } catch (e) {
    if (!isHerpTokenInvalidError(e)) throw e;
    invalidateHerpToken(token);
    const fresh = await getHerpToken();
    return postHerpJson(path, buildHerpEnvelope(payload, fresh, ctx.identity, ctx.organizeId), schema);
  }
}

/** Default/SysConfigList — Sys_Config Herp của tổ chức (zt='1', lọc keyword Code/Name, tối đa 100). Demo org có thể rỗng thật. */
export const getHerpSysConfigList = (keyword: string, ctx: HerpCallContext) =>
  callHerpPath('/api/Default/SysConfigList', { keyword }, ctx, 'rows') as Promise<HerpRow[]>;
/** Default/SysConfigSubmit — sửa Sys_Config.Value theo Code (đảo ngược được, không tạo dòng mới). */
export const submitHerpSysConfig = (code: string, value: string, ctx: HerpCallContext) =>
  callHerpPath('/api/Default/SysConfigSubmit', { code, value }, ctx, 'ack');
/** Default/GetSysLogGridJson — lưới Sys_Log HerpDb, lọc OrganizeId/TopOrganizeId của phiên + keyword Account. */
export const getHerpSysLogGrid = (
  keyword: string,
  page: number,
  rows: number,
  ctx: HerpCallContext,
) =>
  callHerpPath(
    '/api/Default/GetSysLogGridJson',
    { keyword, page, rows, topOrganizeId: ctx.organizeId },
    ctx,
    'paged',
  ) as Promise<HerpPaged>;
/** Default/GetSysRoleGridJson — lưới Sys_Role HerpDb đọc-only của tổ chức. */
export const getHerpSysRoleGrid = (
  keyword: string,
  page: number,
  rows: number,
  ctx: HerpCallContext,
) =>
  callHerpPath('/api/Default/GetSysRoleGridJson', { keyword, page, rows }, ctx, 'paged') as Promise<HerpPaged>;

/**
 * dot-164: upload multipart thật tới Herp.API (UploadLicenceFile /
 * UploadProductImage bọc app gốc). Envelope token + identity đi trong form
 * fields; token invalid thì xin mới + retry đúng 1 lần như callHerpPath.
 */
export async function uploadHerpFile(
  action: 'UploadLicenceFile' | 'UploadProductImage',
  file: File,
  ctx: HerpCallContext,
): Promise<{ path: string; fileName: string }> {
  // dot-533: chặn >5MB ngay tại lib với message thống nhất (xem lib/upload.ts),
  // trước khi xin token/gọi upstream.
  if (isHerpUploadTooLarge(file.size)) {
    throw new Error(HERP_UPLOAD_TOO_LARGE_MESSAGE);
  }
  const attempt = async (token: string) => {
    const form = new FormData();
    form.append('file', file, file.name);
    const envelope = buildHerpEnvelope({}, token, ctx.identity, ctx.organizeId);
    for (const [k, v] of herpEnvelopeFormEntries(envelope)) form.append(k, v);
    let res: Response;
    try {
      res = await fetch(`${herpApiUrl()}/api/Herp/${action}`, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(60000),
      });
    } catch {
      throw new Error('Không kết nối được API gốc khi tải tệp (mất kết nối hoặc quá thời gian chờ), vui lòng thử lại');
    }
    const json = (await res.json().catch(() => null)) as {
      code?: number;
      sub_msg?: string;
      msg?: string;
      data?: { path?: string; fileName?: string };
    } | null;
    if (!json || json.code !== 10000 || !json.data?.path) {
      throw new Error(
        typeof json?.sub_msg === 'string' && json.sub_msg.trim() ? json.sub_msg.trim() : (typeof json?.msg === 'string' && json.msg.trim() ? json.msg.trim() : `Tải lên thất bại (HTTP ${res.status})`),
      );
    }
    return { path: json.data.path, fileName: json.data.fileName ?? file.name };
  };
  const token = await getHerpToken();
  try {
    return await attempt(token);
  } catch (e) {
    if (!isHerpTokenInvalidError(e)) throw e;
    invalidateHerpToken(token);
    return attempt(await getHerpToken());
  }
}

/** dot-193: che secret trong Description + bỏ trường thừa (OrganizeId/CreateTime) khỏi lưới nhật ký trả browser. */
export function redactLogDescription(v: unknown): string {
  // dot-2056: mô tả nhật ký chỉ chuỗi/số hữu hạn — object/mảng/bool/
  // Infinity trước đây thành '[object Object]'/'true'/'Infinity'.
  if (typeof v !== 'string' && !(typeof v === 'number' && Number.isFinite(v))) return '';
  return String(v)
    .replace(/\b(password|passwd|pwd|mat\s*khau|token|secret|appsecret|authorization)\b(\s*[:=]\s*)\S+/gi, '$1$2***')
    .replace(/\bBearer\s+\S+/gi, 'Bearer ***');
}

export function sanitizeHerpSysLogGrid(data: unknown): unknown {
  const d = (data && typeof data === 'object' && !Array.isArray(data) ? data : {}) as {
    rows?: unknown; total?: unknown; page?: unknown; records?: unknown;
  };
  // dot-2108: dòng rác thành dòng trắng giả, total/page/records trần
  // (Infinity/1e21/lẻ/âm/chuỗi/object) qua thẳng client thành
  // Trang x/Infinity + nút Trang sau không khóa (mẫu dot-2104..2107).
  const rows = Array.isArray(d.rows)
    ? d.rows.filter(
        (r): r is Record<string, unknown> =>
          !!r && typeof r === 'object' && !Array.isArray(r),
      )
    : [];
  const safeCount = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  return {
    rows: rows.map((raw) => {
      const r = raw;
      const pick = (a: string, b: string) => r[a] ?? r[b] ?? null;
      return {
        Date: pick('Date', 'date'), Account: pick('Account', 'account'),
        NickName: pick('NickName', 'nickName'), Type: pick('Type', 'type'),
        IPAddress: pick('IPAddress', 'ipAddress'), ModuleName: pick('ModuleName', 'moduleName'),
        Result: pick('Result', 'result'), Description: redactLogDescription(pick('Description', 'description')),
      };
    }),
    total: Math.max(safeCount(d.total, 0) ?? 1, rows.length > 0 ? 1 : 0),
    page: safeCount(d.page, 1) ?? 1,
    records: Math.max(safeCount(d.records, 0) ?? rows.length, rows.length),
  };
}

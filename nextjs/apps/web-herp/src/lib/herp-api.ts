import { createHash } from 'node:crypto';
import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import type { OperatorModel } from '@his-next/shared-types';
import { herpApiUrl, svcNextjsAccount, svcNextjsPassword } from './env';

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
  const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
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
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** Payload trước, envelope + identity sau: client không ghi đè được. */
export function buildHerpEnvelope(
  payload: Record<string, unknown>,
  token: string,
  identity: HerpIdentity,
  organizeId: string,
  now = new Date(),
): Record<string, unknown> {
  return {
    ...payload,
    AppId: HERP_APP_ID,
    OrganizeId: organizeId,
    Token: token,
    TokenType: HERP_TOKEN_TYPE,
    Timestamp: formatHerpTimestamp(now),
    userCode: identity.userCode,
    rygh: identity.rygh,
    userName: identity.userName,
    // deptCode/warehouseId là tham số lọc nghiệp vụ (chọn kho/khoa đích như
    // web gốc) nên payload được thắng; identity còn lại envelope ghi đè.
    deptCode: typeof payload.deptCode === 'string' && payload.deptCode ? payload.deptCode : identity.deptCode,
    deptName: identity.deptName,
    staffId: identity.staffId,
    warehouseId:
      typeof payload.warehouseId === 'string' && payload.warehouseId ? payload.warehouseId : identity.warehouseId,
  };
}

export const HerpRowSchema = z.record(z.string(), z.unknown());
export type HerpRow = z.infer<typeof HerpRowSchema>;

export const HerpPagedSchema = z
  .union([
    z
      .object({
        rows: z.array(HerpRowSchema),
        total: z.number().nullable().optional(),
        page: z.number().nullable().optional(),
        records: z.number().nullable().optional(),
      })
      .passthrough(),
    z.array(HerpRowSchema),
  ])
  .transform((v) =>
    Array.isArray(v)
      ? { rows: v, total: v.length, page: 1, records: v.length }
      : { rows: v.rows, total: v.total ?? v.rows.length, page: v.page ?? 1, records: v.records ?? v.rows.length },
  );
export type HerpPaged = z.infer<typeof HerpPagedSchema>;

/** Kết quả ghi: {message,...} / bool / chuỗi / số / null — chuẩn hóa {result}. */
export const HerpAckSchema = z
  .union([z.boolean(), z.string(), z.number(), HerpRowSchema, z.null()])
  .transform((result) => ({ result }));
export type HerpAck = z.infer<typeof HerpAckSchema>;

const GetTokenDataSchema = z.object({ token: z.string().min(1) }).passthrough();

let _client: ApiClient | null = null;
function client(): ApiClient {
  _client ??= new ApiClient({ baseUrl: herpApiUrl(), timeoutMs: 30000, maxRetries: 1 });
  return _client;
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
  const msg = e instanceof Error ? e.message : String(e ?? '');
  return /token/i.test(msg) && /(không hợp lệ|hết hạn|invalid|expired|bắt buộc|required)/i.test(msg);
}

export async function getHerpToken(): Promise<string> {
  if (tokenStore.cached && herpTokenCacheValid(Date.now(), tokenStore.cached.expiresAtMs)) {
    return tokenStore.cached.token;
  }
  tokenStore.inFlight ??= (async () => {
    const passwordMd5 = createHash('md5').update(svcNextjsPassword(), 'utf-8').digest('hex');
    const res = await client().post(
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

export type HerpResultKind = 'paged' | 'rows' | 'row' | 'ack' | 'any';

/** Gọi 1 action Herp.API theo contract dot-146; kind quyết schema chuẩn hóa. */
export async function callHerp(
  action: string,
  payload: Record<string, unknown>,
  ctx: HerpCallContext,
  kind: HerpResultKind,
): Promise<unknown> {
  const schema =
    kind === 'paged'
      ? (HerpPagedSchema as unknown as z.ZodType<unknown>)
      : kind === 'rows'
        ? (z.array(HerpRowSchema) as unknown as z.ZodType<unknown>)
        : kind === 'row'
          ? (HerpRowSchema.nullable() as unknown as z.ZodType<unknown>)
          : kind === 'ack'
            ? (HerpAckSchema as unknown as z.ZodType<unknown>)
            : (z.unknown() as z.ZodType<unknown>);
  const token = await getHerpToken();
  try {
    return await client().post(`/api/Herp/${action}`, buildHerpEnvelope(payload, token, ctx.identity, ctx.organizeId), schema);
  } catch (e) {
    if (!isHerpTokenInvalidError(e)) throw e;
    invalidateHerpToken(token);
    const fresh = await getHerpToken();
    return client().post(`/api/Herp/${action}`, buildHerpEnvelope(payload, fresh, ctx.identity, ctx.organizeId), schema);
  }
}

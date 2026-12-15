import { createHash } from 'node:crypto';
import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import type { OperatorModel } from '@his-next/shared-types';
import { hospApiUrl, svcNextjsAccount, svcNextjsPassword } from './env';

/**
 * Client BFF gọi BaseController trên HOSP.API 5333 — dot-147 (Base parity).
 * Contract: POST {HOSP_API_URL}/api/Base/<Controller>_<ActionGốc>
 * (vd SysMedicineUnit_GetGridJson), body envelope
 * {Token, TokenType:"base.api", Timestamp, OrganizeId, userCode, userName,
 * ...params phẳng: keyword, keyValue, entity:{...}}; trả {code:10000,msg,data}
 * với data là list / {rows,total} / object / {message} khi ghi (ApiClient
 * unwrap + throw khi code != 10000).
 * Token svc-nextjs qua Auth/GetToken như hosp-api.ts (credential chỉ qua env
 * SVC_NEXTJS_*, BFF tự MD5 lúc gọi; token GUID Redis TTL trượt 20 phút nên
 * cache 15 phút; token bị từ chối thì xin mới + retry đúng 1 lần — request
 * chưa được backend thực thi khi token invalid).
 * Identity người dùng thật + OrganizeId do BFF truyền từ phiên đã kiểm chứng;
 * payload client không ghi đè được envelope/identity (buildBaseEnvelope đặt
 * envelope sau payload). Backend tin identity kèm svc token — BFF là biên
 * tin cậy duy nhất cho danh tính người dùng (như contract dot-145/146).
 */

export const BASE_TOKEN_TYPE = 'base.api';
export const BASE_TOKEN_CACHE_MS = 15 * 60 * 1000;
const TOKEN_REFRESH_BEFORE_MS = 60_000;

export interface BaseIdentity {
  userCode: string;
  userName: string;
}

export function identityFromOperator(operator: OperatorModel): BaseIdentity {
  const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
  return { userCode: str(operator.userCode), userName: str(operator.userName) };
}

export function formatBaseTimestamp(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** Payload trước, envelope + identity sau: client không ghi đè được. */
export function buildBaseEnvelope(
  payload: Record<string, unknown>,
  token: string,
  identity: BaseIdentity,
  organizeId: string,
  now = new Date(),
): Record<string, unknown> {
  return {
    ...payload,
    OrganizeId: organizeId,
    Token: token,
    TokenType: BASE_TOKEN_TYPE,
    Timestamp: formatBaseTimestamp(now),
    userCode: identity.userCode,
    userName: identity.userName,
  };
}

export const BaseRowSchema = z.record(z.string(), z.unknown());
export type BaseRow = z.infer<typeof BaseRowSchema>;

export const BasePagedSchema = z
  .union([
    z
      .object({
        rows: z.array(BaseRowSchema),
        total: z.number().nullable().optional(),
        page: z.number().nullable().optional(),
        records: z.number().nullable().optional(),
      })
      .passthrough(),
    z.array(BaseRowSchema),
  ])
  .transform((v) =>
    Array.isArray(v)
      ? { rows: v, total: v.length, page: 1, records: v.length }
      : { rows: v.rows, total: v.total ?? v.rows.length, page: v.page ?? 1, records: v.records ?? v.total ?? v.rows.length },
  );
export type BasePaged = z.infer<typeof BasePagedSchema>;

/** Kết quả ghi: {message} / bool / chuỗi / số / null — chuẩn hóa {result}. */
export const BaseAckSchema = z
  .union([z.boolean(), z.string(), z.number(), BaseRowSchema, z.null()])
  .transform((result) => ({ result }));
export type BaseAck = z.infer<typeof BaseAckSchema>;

const GetTokenDataSchema = z.object({ token: z.string().min(1) }).passthrough();

let _client: ApiClient | null = null;
function client(): ApiClient {
  _client ??= new ApiClient({ baseUrl: hospApiUrl(), timeoutMs: 30000, maxRetries: 1 });
  return _client;
}

interface BaseTokenStore {
  cached: { token: string; expiresAtMs: number } | null;
  inFlight: Promise<string> | null;
}
const tokenStore: BaseTokenStore = (() => {
  const g = globalThis as Record<symbol, BaseTokenStore | undefined>;
  const key = Symbol.for('his-next.base-token-store');
  g[key] ??= { cached: null, inFlight: null };
  return g[key];
})();

export function baseTokenCacheValid(nowMs: number, expiresAtMs: number): boolean {
  return expiresAtMs - nowMs > TOKEN_REFRESH_BEFORE_MS;
}

export function isBaseTokenInvalidError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? '');
  return /token/i.test(msg) && /(không hợp lệ|hết hạn|invalid|expired|bắt buộc|required)/i.test(msg);
}

export async function getBaseToken(): Promise<string> {
  if (tokenStore.cached && baseTokenCacheValid(Date.now(), tokenStore.cached.expiresAtMs)) {
    return tokenStore.cached.token;
  }
  tokenStore.inFlight ??= (async () => {
    const passwordMd5 = createHash('md5').update(svcNextjsPassword(), 'utf-8').digest('hex');
    const res = await client().post(
      '/api/Auth/GetToken',
      {
        Account: svcNextjsAccount(),
        Password: passwordMd5,
        TokenType: BASE_TOKEN_TYPE,
        Timestamp: formatBaseTimestamp(),
      },
      GetTokenDataSchema,
    );
    tokenStore.cached = { token: res.token, expiresAtMs: Date.now() + BASE_TOKEN_CACHE_MS };
    return res.token;
  })().finally(() => {
    tokenStore.inFlight = null;
  });
  return tokenStore.inFlight;
}

function invalidateBaseToken(token: string): void {
  if (tokenStore.cached?.token === token) tokenStore.cached = null;
}

export interface BaseCallContext {
  identity: BaseIdentity;
  organizeId: string;
}

export type BaseResultKind = 'paged' | 'rows' | 'row' | 'ack' | 'any';

/** Gọi 1 action BaseController theo contract dot-147; kind quyết schema chuẩn hóa. */
export async function callBase(
  action: string,
  payload: Record<string, unknown>,
  ctx: BaseCallContext,
  kind: BaseResultKind,
): Promise<unknown> {
  const schema =
    kind === 'paged'
      ? (BasePagedSchema as unknown as z.ZodType<unknown>)
      : kind === 'rows'
        ? (z.array(BaseRowSchema) as unknown as z.ZodType<unknown>)
        : kind === 'row'
          ? (BaseRowSchema.nullable() as unknown as z.ZodType<unknown>)
          : kind === 'ack'
            ? (BaseAckSchema as unknown as z.ZodType<unknown>)
            : (z.unknown() as z.ZodType<unknown>);
  const token = await getBaseToken();
  try {
    return await client().post(`/api/Base/${action}`, buildBaseEnvelope(payload, token, ctx.identity, ctx.organizeId), schema);
  } catch (e) {
    if (!isBaseTokenInvalidError(e)) throw e;
    invalidateBaseToken(token);
    const fresh = await getBaseToken();
    return client().post(`/api/Base/${action}`, buildBaseEnvelope(payload, fresh, ctx.identity, ctx.organizeId), schema);
  }
}

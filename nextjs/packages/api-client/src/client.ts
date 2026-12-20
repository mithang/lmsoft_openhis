import { BusResultSchema, type BusResult } from '@his-next/shared-types';
import { z } from 'zod';
import { ApiError, envelopeErrorMessage } from './errors.js';
import { redactBody, redactHeaders } from './redact.js';

export interface ApiClientOptions {
  baseUrl: string;
  /** Timeout mỗi request (ms). Mặc định 15000. */
  timeoutMs?: number;
  /** Số lần retry cho lỗi transport/5xx (không retry 4xx, không retry lỗi nghiệp vụ). Mặc định 1. */
  maxRetries?: number;
  /** Header mặc định (vd Authorization). Giá trị sẽ bị redact khi log. */
  defaultHeaders?: Record<string, string>;
  /** Hàm log (đã redact). Mặc định console.warn/error. */
  logger?: { warn: (...a: unknown[]) => void; error: (...a: unknown[]) => void };
}

const DEFAULT_TIMEOUT_MS = 15000;

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function newTraceId(): string {
  return `trace-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

type Rec = Record<string, unknown>;

function asRecord(v: unknown): Rec | undefined {
  return v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : undefined;
}

/** Trường string không rỗng (đã trim); kiểu khác/rỗng/toàn khoảng trắng => undefined. */
function strField(rec: Rec | undefined, ...keys: string[]): string | undefined {
  if (!rec) return undefined;
  for (const key of keys) {
    const v = rec[key];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return undefined;
}

interface ErrorDetail {
  message?: string | undefined;
  subCode?: string | undefined;
  subMsg?: string | undefined;
}

/**
 * Chi tiết lỗi từ 1 record envelope/wrapper/AjaxResult: ưu tiên sub_msg,
 * rồi msg, rồi message/Message. Message mặc định "OK" của Result.cs không
 * phải chi tiết lỗi — bỏ qua để không hiện "OK" cho lỗi wrapper.
 */
function errorDetail(rec: Rec | undefined): ErrorDetail {
  const subMsg = strField(rec, 'sub_msg');
  const message = subMsg ?? strField(rec, 'msg') ?? strField(rec, 'message', 'Message');
  return {
    message: message && message.toUpperCase() !== 'OK' ? message : undefined,
    subCode: strField(rec, 'sub_code'),
    subMsg,
  };
}

/** Đọc JSON không ném: body rỗng/HTML/hỏng => {ok:false} (fail-closed ở nơi gọi). */
async function readJson(res: Response): Promise<{ ok: true; value: unknown } | { ok: false }> {
  const jsonFn = (res as { json?: unknown }).json;
  if (typeof jsonFn !== 'function') return { ok: false };
  try {
    return { ok: true, value: await (jsonFn as () => Promise<unknown>).call(res) };
  } catch {
    return { ok: false };
  }
}

/** ApiError cho HTTP !ok: giữ sub_msg/msg/sub_code trong body lỗi nếu có, code vẫn HTTP_<status>. */
async function httpError(res: Response, traceId: string, retryable: boolean): Promise<ApiError> {
  const body = await readJson(res);
  const outer = body.ok ? asRecord(body.value) : undefined;
  const inner = asRecord(outer?.['busData'] ?? outer?.['BusData']);
  const detail = errorDetail(outer);
  const innerDetail = errorDetail(inner);
  return new ApiError(detail.message ?? innerDetail.message ?? `HTTP ${res.status}`, {
    code: `HTTP_${res.status}`,
    status: res.status,
    traceId,
    retryable,
    subCode: detail.subCode ?? innerDetail.subCode,
    subMsg: detail.subMsg ?? innerDetail.subMsg,
  });
}

/**
 * AjaxResult {state:'error', message, code} của ExceptionHandleMiddleware
 * (HTTP 200, vd Herp.API): fail-closed kèm message/code gốc thay vì
 * BAD_SCHEMA chung chung. state khác (success/warning/info) không map ở đây.
 */
function ajaxError(rec: Rec | undefined, status: number, traceId: string): ApiError | null {
  if (!rec || rec['state'] !== 'error') return null;
  const detail = errorDetail(rec);
  const code = strField(rec, 'code') ?? detail.subCode ?? 'AJAX_ERROR';
  return new ApiError(detail.message ?? 'Xử lý nghiệp vụ thất bại', {
    code,
    status,
    traceId,
    retryable: false,
    subCode: detail.subCode ?? strField(rec, 'code'),
    subMsg: detail.subMsg,
  });
}

/**
 * Client tập trung gọi API .NET.
 * - Envelope: mọi response kỳ vọng dạng BusResult<T> {code, msg, sub_code, sub_msg, data};
 *   code != 10000 => ApiError giữ sub_msg/sub_code (dot-493).
 * - Retry: chỉ lỗi mạng/timeout/5xx, tối đa maxRetries, backoff 300ms * (lần+1).
 * - KHÔNG retry lỗi nghiệp vụ (code != 10000) và 4xx.
 * - Log không chứa secret: header/body đều qua redact.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly defaultHeaders: Record<string, string>;
  private readonly logger: { warn: (...a: unknown[]) => void; error: (...a: unknown[]) => void };

  constructor(opts: ApiClientOptions) {
    if (!opts.baseUrl) throw new Error('ApiClient: baseUrl bắt buộc (lấy từ env, vd BASE_API_URL)');
    this.baseUrl = opts.baseUrl.replace(/\/+$/, '');
    this.timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxRetries = opts.maxRetries ?? 1;
    this.defaultHeaders = opts.defaultHeaders ?? {};
    this.logger = opts.logger ?? { warn: console.warn, error: console.error };
  }

  /**
   * POST JSON, parse + validate BusResult<T>.
   * dot-2081: khai rõ input unknown để T là kiểu OUTPUT sau transform
   * (schema guard shared-types dot-2077/2078: unknown -> boolean/string).
   * ZodType<T> cũ suy T thành kiểu INPUT nên mọi portal dùng
   * OperatorModelSchema vỡ tsc (isRoot/userId thành unknown) dù runtime
   * đúng vì ở đây safeParse rồi trả parsed data. Mẫu callManage dot-2075;
   * sửa một chỗ này thay postParsed từng portal (dot-2079 MRQC giữ nguyên,
   * vẫn tương thích). Caller khai rõ post<T> + cast ZodType<T> vẫn hợp lệ.
   */
  async post<T>(path: string, body: unknown, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>, opts?: { headers?: Record<string, string> }): Promise<T> {
    const traceId = newTraceId();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Trace-Id': traceId,
      ...this.defaultHeaders,
      ...(opts?.headers ?? {}),
    };
    const url = `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
    let lastError: unknown = null;
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
      try {
        const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: ctrl.signal });
        clearTimeout(timer);
        if (!res.ok) {
          const err = await httpError(res, traceId, res.status >= 500 && attempt < this.maxRetries);
          if (res.status >= 500 && attempt < this.maxRetries) { lastError = err; await sleep(300 * (attempt + 1)); continue; }
          throw err;
        }
        const bodyJson = await readJson(res);
        if (!bodyJson.ok) {
          // Body không phải JSON (HTML/rỗng): fail-closed, KHÔNG retry POST
          // như lỗi mạng và không lộ SyntaxError tiếng Anh ra UI.
          throw new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: res.status, traceId, retryable: false });
        }
        const json: unknown = bodyJson.value;
        const outer = asRecord(json);
        // BaseAPI trả HTTP 200 kể cả khi lỗi auth: {HttpStatus:401, Message, BusData:null}.
        // Phải kiểm tra httpStatus trong wrapper TRƯỚC khi unwrap busData.
        // httpStatus dạng chuỗi số ("401") cũng phải fail-closed, không lọt success.
        const rawWrappedStatus = outer?.['httpStatus'] ?? outer?.['HttpStatus'];
        const wrappedStatus =
          typeof rawWrappedStatus === 'number'
            ? rawWrappedStatus
            : typeof rawWrappedStatus === 'string' && rawWrappedStatus.trim()
              ? Number(rawWrappedStatus)
              : Number.NaN;
        if (Number.isFinite(wrappedStatus) && wrappedStatus >= 400) {
          const innerDetail = errorDetail(asRecord(outer?.['busData'] ?? outer?.['BusData']));
          const outerDetail = errorDetail(outer);
          throw new ApiError(outerDetail.message ?? innerDetail.message ?? `Lỗi máy chủ (mã ${wrappedStatus})`, {
            code: `HTTP_${wrappedStatus}`,
            status: wrappedStatus,
            traceId,
            retryable: false,
            subCode: outerDetail.subCode ?? innerDetail.subCode,
            subMsg: outerDetail.subMsg ?? innerDetail.subMsg,
          });
        }
        // BaseAPI bọc response: {httpStatus, message, busData:{code,msg,data}, timeOut}
        // (Result.BuildResult — đã verify live 2026-12-11). Chấp nhận cả 2 dạng.
        const envelopeJson: unknown =
          outer && 'busData' in outer ? outer['busData'] : outer && 'BusData' in outer ? outer['BusData'] : json;
        const ajax = ajaxError(asRecord(envelopeJson), res.status, traceId) ?? ajaxError(outer, res.status, traceId);
        if (ajax) throw ajax;
        const parsed = BusResultSchema(dataSchema).safeParse(envelopeJson);
        if (!parsed.success) {
          this.logger.error('[api-client] response sai schema', { traceId, path, issues: parsed.error.issues.map((i) => i.message) });
          throw new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: res.status, traceId });
        }
        const envelope = parsed.data as unknown as BusResult<T>;
        if (envelope.code !== 10000) {
          throw new ApiError(envelopeErrorMessage(envelope.code, envelope), {
            code: envelope.code,
            status: res.status,
            traceId,
            retryable: false,
            subCode: envelope.sub_code?.trim() || undefined,
            subMsg: envelope.sub_msg?.trim() || undefined,
          });
        }
        return envelope.data as T;
      } catch (e) {
        clearTimeout(timer);
        if (e instanceof ApiError) { if (e.retryable && attempt < this.maxRetries) { await sleep(300 * (attempt + 1)); continue; } throw e; }
        if (e instanceof Error && e.name === 'AbortError') {
          lastError = new ApiError('Hết thời gian chờ phản hồi', { code: 'TIMEOUT', traceId, retryable: true });
        } else {
          lastError = new ApiError(e instanceof Error ? e.message : 'Lỗi mạng', { code: 'NETWORK', traceId, retryable: true });
        }
        if (attempt < this.maxRetries) { await sleep(300 * (attempt + 1)); continue; }
        this.logger.error('[api-client] request thất bại', { traceId, path, headers: redactHeaders(headers), body: redactBody(body) });
        throw lastError;
      }
    }
    throw lastError instanceof Error ? lastError : new ApiError('Lỗi không xác định', { code: 'UNKNOWN', traceId });
  }

  /** GET JSON thô (dùng cho endpoint không theo envelope BusResult — hạn chế dùng). dot-2081: cùng lý do output-type như post. */
  async getJson<T>(path: string, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>, opts?: { headers?: Record<string, string> }): Promise<T> {
    const traceId = newTraceId();
    const headers: Record<string, string> = { 'X-Trace-Id': traceId, ...this.defaultHeaders, ...(opts?.headers ?? {}) };
    const url = `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
    try {
      const res = await fetch(url, { headers, signal: ctrl.signal });
      if (!res.ok) throw await httpError(res, traceId, false);
      const bodyJson = await readJson(res);
      if (!bodyJson.ok) throw new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: res.status, traceId });
      const parsed = dataSchema.safeParse(bodyJson.value);
      if (!parsed.success) throw new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: res.status, traceId });
      return parsed.data;
    } finally {
      clearTimeout(timer);
    }
  }
}

/** Tạo client cho BaseAPI .NET từ env (server-side only — không lộ baseUrl nội bộ ra browser). */
export function createBaseApiClient(opts: { baseUrl: string; appId?: string }): ApiClient {
  return new ApiClient({ baseUrl: opts.baseUrl });
}

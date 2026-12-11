import { BusResultSchema, type BusResult } from '@his-next/shared-types';
import { z } from 'zod';
import { ApiError, dotNetCodeToMessage } from './errors.js';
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

/**
 * Client tập trung gọi API .NET.
 * - Envelope: mọi response kỳ vọng dạng BusResult<T> {code, msg, data}; code != 10000 => ApiError.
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

  /** POST JSON, parse + validate BusResult<T>. */
  async post<T>(path: string, body: unknown, dataSchema: z.ZodType<T>, opts?: { headers?: Record<string, string> }): Promise<T> {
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
          if (res.status >= 500 && attempt < this.maxRetries) { lastError = new ApiError(`HTTP ${res.status}`, { code: `HTTP_${res.status}`, status: res.status, traceId, retryable: true }); await sleep(300 * (attempt + 1)); continue; }
          throw new ApiError(`HTTP ${res.status}`, { code: `HTTP_${res.status}`, status: res.status, traceId, retryable: false });
        }
        const json: unknown = await res.json();
        // BaseAPI trả HTTP 200 kể cả khi lỗi auth: {HttpStatus:401, Message, BusData:null}.
        // Phải kiểm tra httpStatus trong wrapper TRƯỚC khi unwrap busData.
        if (json !== null && typeof json === 'object') {
          const outer = json as Record<string, unknown>;
          const wrappedStatus = (outer['httpStatus'] ?? outer['HttpStatus']) as number | undefined;
          const wrappedMsg = (outer['message'] ?? outer['Message']) as string | undefined;
          if (typeof wrappedStatus === 'number' && wrappedStatus >= 400) {
            throw new ApiError(wrappedMsg || `Lỗi máy chủ (mã ${wrappedStatus})`, { code: `HTTP_${wrappedStatus}`, status: wrappedStatus, traceId, retryable: false });
          }
        }
        // BaseAPI bọc response: {httpStatus, message, busData:{code,msg,data}, timeOut}
        // (Result.BuildResult — đã verify live 2026-12-11). Chấp nhận cả 2 dạng.
        const envelopeJson: unknown =
          json !== null && typeof json === 'object' && 'busData' in (json as Record<string, unknown>)
            ? (json as Record<string, unknown>)['busData']
            : json !== null && typeof json === 'object' && 'BusData' in (json as Record<string, unknown>)
              ? (json as Record<string, unknown>)['BusData']
              : json;
        const parsed = BusResultSchema(dataSchema).safeParse(envelopeJson);
        if (!parsed.success) {
          this.logger.error('[api-client] response sai schema', { traceId, path, issues: parsed.error.issues.map((i) => i.message) });
          throw new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: res.status, traceId });
        }
        const envelope = parsed.data as unknown as BusResult<T>;
        if (envelope.code !== 10000) {
          throw new ApiError(dotNetCodeToMessage(envelope.code, envelope.msg ?? undefined), { code: envelope.code, status: res.status, traceId, retryable: false });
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

  /** GET JSON thô (dùng cho endpoint không theo envelope BusResult — hạn chế dùng). */
  async getJson<T>(path: string, dataSchema: z.ZodType<T>, opts?: { headers?: Record<string, string> }): Promise<T> {
    const traceId = newTraceId();
    const headers: Record<string, string> = { 'X-Trace-Id': traceId, ...this.defaultHeaders, ...(opts?.headers ?? {}) };
    const url = `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
    try {
      const res = await fetch(url, { headers, signal: ctrl.signal });
      if (!res.ok) throw new ApiError(`HTTP ${res.status}`, { code: `HTTP_${res.status}`, status: res.status, traceId });
      const parsed = dataSchema.safeParse(await res.json());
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

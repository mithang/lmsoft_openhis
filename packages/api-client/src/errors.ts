/** Error mapping thống nhất. `code` là mã nghiệp vụ .NET (vd 10000/40000) hoặc mã transport. */
export class ApiError extends Error {
  readonly code: number | string;
  readonly status?: number | undefined;
  readonly traceId?: string | undefined;
  readonly retryable: boolean;
  constructor(message: string, opts: { code: number | string; status?: number; traceId?: string; retryable?: boolean }) {
    super(message);
    this.name = 'ApiError';
    this.code = opts.code;
    this.status = opts.status;
    this.traceId = opts.traceId;
    this.retryable = opts.retryable ?? false;
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

/** Mã .NET: 10000 = SUCCESS. 40000 INVALIDTOKEN, 40001 FAILOfAuth, 20000 ERROR. */
export function dotNetCodeToMessage(code: number, fallbackMsg?: string): string {
  switch (code) {
    case 10000: return 'Thành công';
    case 40000: return 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại';
    case 40001: return 'Xác thực thất bại';
    case 20000: return fallbackMsg || 'Lỗi hệ thống, vui lòng thử lại sau';
    default: return fallbackMsg || `Lỗi nghiệp vụ (mã ${code})`;
  }
}

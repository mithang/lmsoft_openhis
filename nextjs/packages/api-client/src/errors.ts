/** Error mapping thống nhất. `code` là mã nghiệp vụ .NET (vd 10000/40000) hoặc mã transport. */
export class ApiError extends Error {
  readonly code: number | string;
  readonly status?: number | undefined;
  readonly traceId?: string | undefined;
  readonly retryable: boolean;
  /** sub_code của envelope ResponseBaseOld (vd TOKEN_IS_EXPIRED), nếu backend trả. */
  readonly subCode?: string | undefined;
  /** sub_msg gốc của envelope (chi tiết nghiệp vụ), nếu backend trả. */
  readonly subMsg?: string | undefined;
  constructor(
    message: string,
    opts: {
      code: number | string;
      status?: number;
      traceId?: string;
      retryable?: boolean;
      subCode?: string | undefined;
      subMsg?: string | undefined;
    },
  ) {
    super(message);
    this.name = 'ApiError';
    this.code = opts.code;
    this.status = opts.status;
    this.traceId = opts.traceId;
    this.retryable = opts.retryable ?? false;
    this.subCode = opts.subCode;
    this.subMsg = opts.subMsg;
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

/** Mã .NET: 10000 = SUCCESS. 40000 INVALIDTOKEN, 40001 FAILOfAuth, 20000 ERROR. */
export function dotNetCodeToMessage(code: number, fallbackMsg?: string): string {
  const fallback = fallbackMsg?.trim();
  switch (code) {
    case 10000: return 'Thành công';
    case 40000: return 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại';
    case 40001: return 'Xác thực thất bại';
    case 20000: return fallback || 'Lỗi hệ thống, vui lòng thử lại sau';
    default: return fallback || `Lỗi nghiệp vụ (mã ${code})`;
  }
}

/**
 * Message lỗi envelope {code,msg,sub_code,sub_msg} (dot-493, cùng quy ước
 * dot-461 Herp / dot-464 OR): ưu tiên sub_msg rồi msg nghiệp vụ (toàn khoảng
 * trắng coi như trống); thiếu cả hai thì giữ sub_code trong message thay vì
 * chỉ còn mã số; cuối cùng mới tới message chuẩn theo code. Riêng 40000/40001
 * giữ message auth chuẩn hoá như trước (sub_msg/sub_code vẫn được ApiError
 * giữ ở field riêng cho nơi gọi cần phân biệt).
 */
export function envelopeErrorMessage(
  code: number,
  detail?: { msg?: string | null; sub_msg?: string | null; sub_code?: string | null },
): string {
  if (code === 40000 || code === 40001) return dotNetCodeToMessage(code);
  const message = detail?.sub_msg?.trim() || detail?.msg?.trim();
  if (message) return message;
  const subCode = detail?.sub_code?.trim();
  if (subCode) return `Lỗi nghiệp vụ ${subCode} (mã ${code})`;
  return dotNetCodeToMessage(code);
}

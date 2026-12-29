/**
 * dot-3090 (pilot vòng 61 + 100 FAIL): Sett.API 7002 tắt/shed
 * theo lệnh một portal (web-base-hosp là portal đầu tiên) nên
 * BFF /api/noi-tru/benh-nhan trả 502 trần như hạ tầng hỏng.
 *
 * Quyết định senior tự approve (mẫu dot-3075 combination-vendor-
 * missing): chỉ lỗi KHÔNG TỚI ĐƯỢC Sett.API mới thành degrade
 * trung thực. Trong getInHosPatients (ward-bed.ts), fetch ném
 * (connection refused/timeout AbortSignal) là đường duy nhất
 * tạo SettApiError code 0; Sett.API còn sống mà trả HTTP
 * 401/500, envelope lỗi (vd 20000) hay payload SUCCESS lệch
 * spec đều mang code khác và giữ nguyên fail-closed 502 ở
 * route. Helper nhận diện cấu trúc (không import ward-bed để
 * tránh vòng phụ thuộc): đúng Error tên SettApiError + code 0.
 *
 * Degrade = danh sách rỗng kèm ghi chú tiếng Việt có dấu nói
 * rõ chưa xác định được bệnh nhân nội trú — không phải rỗng
 * thật (40004 mới là 0 dòng thật), không bịa/seed bệnh nhân,
 * không trình dữ liệu giả như thật. Bật lại Sett.API (hết lệnh
 * shed/production) thì dữ liệu thật tự trở lại, nhánh này
 * không còn kích hoạt.
 */

export const SETT_API_UNAVAILABLE_KIND = 'SETT_API_UNAVAILABLE';

export const SETT_API_UNAVAILABLE_NOTICE =
  'Dịch vụ Sett.API (danh sách bệnh nhân nội trú) hiện không khả dụng trong môi trường này (có thể đang tắt) nên chưa xác định được bệnh nhân nội trú và giường đang có bệnh nhân. Danh sách đang rỗng tạm thời, không phải không có bệnh nhân nội trú và không phải dữ liệu bệnh nhân thật. Cần bật lại Sett.API rồi thử lại.';

export interface SettUnavailableDegrade {
  kind: typeof SETT_API_UNAVAILABLE_KIND;
  notice: string;
  data: [];
}

/**
 * Chỉ SettApiError code 0 (fetch không tới được Sett.API:
 * connection refused/timeout) mới degrade; mọi lỗi thật khác
 * trả null để route giữ 502 fail-closed.
 */
export function settUnavailableDegrade(
  error: unknown,
): SettUnavailableDegrade | null {
  if (!(error instanceof Error)) return null;
  if (error.name !== 'SettApiError') return null;
  const shaped = error as Error & { code?: unknown };
  if (shaped.code !== 0) return null;
  return {
    kind: SETT_API_UNAVAILABLE_KIND,
    notice: SETT_API_UNAVAILABLE_NOTICE,
    data: [],
  };
}

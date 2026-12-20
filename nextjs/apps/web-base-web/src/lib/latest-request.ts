/**
 * dot-1938: latest-wins cho các request bất đồng bộ của
 * BaseCrudClient (mirror seqRef của DiagnoseLookup).
 *
 * Trước đây load/openEdit/loadCheckPanel và các loader cây/
 * selector không có guard thứ tự: bấm Sửa dòng A (GetFormJson
 * chậm) rồi Sửa dòng B (nhanh) thì editingId đã là B nhưng
 * response A về sau ghi đè form/initialForm bằng dữ liệu A —
 * Lưu sẽ ghi dữ liệu A vào bản ghi B. Tương tự list tìm kiếm/
 * phân trang/autoSearch về ngược thứ tự hiện trang cũ, panel
 * checkbox liên hệ của dòng cũ ghi đè dòng mới (lưu nhầm
 * payload), loader cây/selector lỗi cũ ghi đè trạng thái ready
 * mới khóa select. Mỗi luồng giữ một guard riêng: begin() cấp
 * token cho request mới nhất, response chỉ được ghi state khi
 * isLatest(token); invalidate() hủy request đang chờ khi người
 * dùng hủy form/panel hoặc bỏ chọn loại. Thuần, để test khóa.
 */
export interface LatestRequest {
  /** Bắt đầu request mới, trả token; mọi token cũ thành stale. */
  begin(): number;
  /** true khi token vẫn là request mới nhất của luồng. */
  isLatest(token: number): boolean;
  /** Hủy request đang chờ (token hiện tại thành stale). */
  invalidate(): void;
}

export function createLatestRequest(): LatestRequest {
  let seq = 0;
  return {
    begin: () => ++seq,
    isLatest: (token) => token === seq,
    invalidate: () => {
      seq += 1;
    },
  };
}

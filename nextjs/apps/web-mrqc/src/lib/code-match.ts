/**
 * So khớp/dedupe mã đệm khoảng trắng còn lại (dot-1919, cùng lớp
 * dropdown dot-1897/dot-1912) — client-safe, không kéo server-only.
 *
 * Các mã dưới đây đều là chuỗi nguyên văn từ schema BFF
 * (nullableStr không trim) nhưng đích so khớp/ghi lại chuẩn hóa:
 * - DonXinClient: Id đơn xin đệm char ('A1   ') vào tập đã chọn
 *   nguyên văn, join(',') thành shbhlist đệm — BFF don-xin/phe-duyet
 *   (dot-1681) đòi mọi đoạn id === id.trim() và không trùng nên phê
 *   duyệt luôn 400; hai dòng 'A1'/'A1   ' cũng thành hai mục chọn
 *   cho cùng một đơn. Nay khóa chọn là mã đã trim (Set tự dedupe),
 *   Id trắng/vắng không chọn được (trước đây chọn được nhưng gửi đi
 *   chắc chắn bị BFF từ chối).
 * - ChamDiemClient: ô qxs khóa theo Code nguyên văn và entity gửi
 *   mọi dòng — hai dòng Code '1'/'1   ' thành hai ô số lỗi riêng rồi
 *   BFF cham-diem trim Code (dot-1840) + kiểm trùng sau trim nên cả
 *   lần lưu 400. Nay dedupe dòng theo Code đã trim giữ dòng đầu
 *   (như option dropdown giữ option đầu), khóa qxs/entity là mã trim.
 *   Dòng Code trắng/vắng giữ nguyên (không giấu dữ liệu; BFF vẫn
 *   từ chối Code rỗng như cũ).
 * - HangMucClient: bấm Sửa điền zklx nguyên văn vào select chỉ có
 *   option '1'/'2' — zklx đệm '1   ' làm select trống, kiểm bắt buộc
 *   trim vẫn qua, rồi BFF hang-muc z.enum(['1','2']) không trim từ
 *   chối 400. Nay điền mã đã trim; mã lạ thật vẫn nguyên văn (select
 *   trống + BFF chặn như cũ).
 * - BllxTree: IsRoot chuỗi đệm '1   ' so exact '1' trượt nên hiện mã
 *   thô thay vì nhãn 'Gốc'. Nay trim trước khi so; giá trị khác giữ
 *   nguyên văn hiển thị như cũ.
 *
 * Chỉ trim, không gộp biến thể hoa/thường ('a1'/'A1' vẫn tách —
 * quyết định riêng như departmentCode dot-1897).
 */
export function trimmedCode(value: unknown): string {
  return value === null || value === undefined ? '' : String(value).trim();
}

export function dedupeRowsByTrimmedCode<T extends Record<string, unknown>>(
  rows: readonly T[],
  field: string,
): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const row of rows) {
    const code = trimmedCode(row[field]);
    if (code !== '') {
      if (seen.has(code)) continue;
      seen.add(code);
    }
    out.push(row);
  }
  return out;
}

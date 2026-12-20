/**
 * dot-2060: identity/mã/href/ô sửa từ dữ liệu gốc — chỉ chuỗi (trim)
 * và số hữu hạn; bool/object/mảng/số không hữu hạn/chuỗi trắng ->
 * '' như thiếu dữ liệu (mẫu dot-2053/2054/2058 identityText
 * Base HOSP/Base Web). Trước đây String(...) biến object thành
 * '[object Object]', mảng ['1'] thành mã '1', bool thành 'true',
 * Infinity thành id/href/giá trị ghi chọn/gửi được.
 * Khác mẫu trước một điểm có chủ đích (yêu cầu dot-2060): chuỗi
 * 'Infinity'/'NaN' dạng chữ cũng -> '' ngay trong identityText
 * (isNonFiniteText dot-2054) vì các điểm dùng vòng này đều là
 * id/href/ô số — mã thật không mang hai giá trị đó.
 */
export function identityText(v: unknown): string {
  if (typeof v === 'string') {
    const s = v.trim();
    return isNonFiniteText(s) ? '' : s;
  }
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/** dot-2054: chuỗi số không hữu hạn dạng chữ ('Infinity'/'NaN')
 * cũng là rác như số Infinity/NaN thật. */
export function isNonFiniteText(s: string): boolean {
  return /^[+-]?(Infinity|NaN)$/.test(s.trim());
}

/** dot-2063: giá trị khởi tạo ô sửa form — chuỗi nguyên văn (không
 * trim, giữ '001'/khoảng trắng có nghĩa), số hữu hạn và bool hợp lệ
 * (checkbox/'true' gốc EMR) thành chữ; object/mảng/NaN/Infinity ->
 * '' như thiếu dữ liệu thay vì '[object Object]'/'true' giả rồi Lưu
 * ghi đè bản ghi thật. */
export function scalarFormText(v: unknown): string {
  if (typeof v === 'string') return v;
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/** dot-2065: mã số nội bộ (ypId) — số nguyên không âm hữu hạn hoặc
 * chuỗi toàn chữ số (trim) giữ nguyên văn ('0980'); mảng ['980']/
 * object/bool/Infinity/NaN/chuỗi 'Infinity'/số thập phân/âm -> ''
 * như thiếu mã, không thành mã giả tra BFF (regex ^\\d+$ phía route). */
export function numericIdText(v: unknown): string {
  if (typeof v === 'number') {
    return Number.isInteger(v) && v >= 0 ? String(v) : '';
  }
  if (typeof v === 'string') {
    const s = v.trim();
    return /^\d+$/.test(s) ? s : '';
  }
  return '';
}

/** dot-2065: ô cấp/số hiển thị (yjbmjb) — chuỗi thật (trim, chặn
 * 'Infinity'/'NaN')/số hữu hạn giữ; null/object/mảng/bool/
 * Infinity/NaN -> '—' thay String(...) hiện 'true'/'1' giả từ [1]. */
export function finiteCellText(v: unknown): string {
  const s = identityText(v);
  return s === '' ? '—' : s;
}

/** dot-2065: khóa React từ identity đã guard + index — mã thật vẫn
 * phân biệt dòng trùng mã, mã rác thành 'row-<index>' thay khóa
 * '[object Object]' trùng nhau mọi dòng. */
export function identityRowKey(id: unknown, index: number): string {
  const s = identityText(id);
  return s === '' ? `row-${index}` : `${s}-${index}`;
}

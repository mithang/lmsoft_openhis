/**
 * dot-1382 — hiển thị ô bảng danh mục (CatalogClient), helper thuần để test.
 *
 * Shape thật sys-items (BaseAPI GetItemDetailsList →
 * SysItemExtendVO { Type, List<SysItemDetailVO>? Items },
 * SysItemDetailVO { Name?, Code?, zt? }, JSON camelCase):
 *   { type: 'OrganizeType', items: [{ name, code, zt: '1' }, …] }
 * `items` là MẢNG object, không phải dictionary. Bản cũ dùng
 * Object.keys(mảng) cho format 'keys' → hiện chỉ số "0, 1, 2, …"
 * thay mã mục; 'count' đúng ngẫu nhiên vì keys(mảng).length = độ dài.
 *
 * dot-1454: port ý đồ dot-1149 vào đây (dot-1149 nguyên trạng conflict
 * CatalogClient sau khi tách helper này, không merge/cherry-pick; dot-1454
 * supersede dot-1149 khi merge) — fallback cột text dùng
 * formatCellValue(value, field) như base-hosp CatalogClient:20-37 thay
 * String(value): tiền/ngày/zt format theo field, object/mảng JSON thay
 * [object Object], mã/ID giữ nguyên. Cột tường minh thắng fallback:
 * valueLabels (dot-1410) hit trả nhãn, count/keys (dot-1382) giữ nguyên.
 */
import { formatCellValue } from '@his-next/i18n';
import { isNonFiniteText } from './identity-text';

export type CatalogCellFormat = 'text' | 'count' | 'keys';

function itemLabel(item: unknown): string {
  if (item === null || item === undefined) return '';
  if (typeof item === 'object') {
    const rec = item as Record<string, unknown>;
    // Mã mục là khóa hiển thị; thiếu code thì dự phòng tên (cả camel/Pascal).
    for (const field of ['code', 'Code', 'name', 'Name']) {
      const v = rec[field];
      // dot-2052: mã/tên object/bool/không hữu hạn bỏ qua lùi field
      // kế thay nhãn '[object Object]'/'true'/'Infinity'.
      if (typeof v === 'string' && v.trim() !== '') return v.trim(); // dot-1966
      if (typeof v === 'number' && Number.isFinite(v)) return String(v);
    }
    return '';
  }
  if (typeof item === 'string') return item.trim();
  return typeof item === 'number' && Number.isFinite(item) ? String(item) : '';
}

export function catalogCellText(
  value: unknown,
  format: CatalogCellFormat | undefined,
  valueLabels?: Record<string, string>,
  /** Field dữ liệu của cột (c.field ?? c.key) để formatCellValue nhận diện tiền/ngày/zt/mã. */
  field?: string,
): string {
  if (value === null || value === undefined || value === '') return '—';
  // dot-1966: đệm trắng nạp/so/nhãn như BaseCrud dot-1925 —
  // zt ' 1 ' phải ra nhãn, toàn trắng là rỗng '—', mã lạ trim.
  if (typeof value === 'string' && value.trim() === '') return '—';
  // dot-1410: nhãn Việt theo mã giá trị (zt/yplx) khi cột khai báo;
  // mã ngoài map giữ nguyên mã thô (trung thực, không đoán).
  if (valueLabels && (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')) {
    // dot-2052: object/mảng không tra nhãn bằng '[object Object]';
    // rơi xuống count/keys/formatCellValue như không khai nhãn.
    // dot-2054: số không hữu hạn/bool không khai nhãn true/false
    // ở cột mã là rác -> '—', không Có/Infinity giả.
    if (typeof value === 'number' && !Number.isFinite(value)) return '—';
    const code = String(value).trim();
    // Vòng 45 S4: hasOwn như cổng allowlist dot-523 — mã lạ
    // 'toString'/'__proto__' từng khớp hàm/object kế thừa
    // Object.prototype thay vì giữ nguyên mã; nhãn own hỏng
    // (không phải chuỗi không trống) rơi xuống giữ mã thật.
    const label = Object.hasOwn(valueLabels, code)
      ? valueLabels[code]
      : undefined;
    if (typeof label === 'string' && label !== '') return label;
    if (typeof value === 'boolean') return '—';
    if (typeof value === 'string') return isNonFiniteText(code) ? '—' : code;
  }
  // Vòng 45 S4: mảng thưa có lỗ — length đếm cả lỗ thành tổng
  // giả và map bỏ qua lỗ giấu dòng thiếu; lệch spec -> '—' như
  // scalar rác, [] đặc thật vẫn '0 mục'.
  const sparseArray =
    Array.isArray(value) &&
    Array.from({ length: value.length }, (_, i) => i).some(
      (i) => !(i in value),
    );
  if (format === 'count') {
    if (Array.isArray(value)) return sparseArray ? '—' : `${value.length} mục`;
    if (typeof value === 'object') return `${Object.keys(value as Record<string, unknown>).length} mục`;
    // dot-2052: scalar count/keys bool/không hữu hạn -> '—'.
    return typeof value === 'string' ? value : typeof value === 'number' && Number.isFinite(value) ? String(value) : '—';
  }
  if (format === 'keys') {
    if (Array.isArray(value)) {
      if (sparseArray) return '—';
      const labels = [...new Set(value.map(itemLabel).filter((s) => s !== ''))]; // dot-1966: ' 1 '/'1' một mã
      if (labels.length === 0) return '—';
      const joined = labels.join(', ');
      // dot-2045: như CIS dot-2044 — cắt 150 ký tự phải báo tổng
      // số mục, không chỉ '…' giấu phần còn lại.
      return joined.length > 150
        ? `${joined.slice(0, 150)}… (tổng ${labels.length} mục)`
        : joined;
    }
    if (typeof value === 'object') {
      const keys = [...new Set(Object.keys(value as Record<string, unknown>).map((k) => k.trim()).filter(Boolean))];
      if (keys.length === 0) return '—';
      const joined = keys.join(', ');
      return joined.length > 150
        ? `${joined.slice(0, 150)}… (tổng ${keys.length} mục)`
        : joined;
    }
    // dot-2052: scalar count/keys bool/không hữu hạn -> '—'.
    return typeof value === 'string' ? value : typeof value === 'number' && Number.isFinite(value) ? String(value) : '—';
  }
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  // dot-2054: text thường hết JSON object/mảng + Infinity/NaN
  // (count/keys ở trên giữ nguyên vì đó là format khai tường minh).
  if (typeof value === 'number')
    return Number.isFinite(value) ? formatCellValue(value, field) : '—';
  if (typeof value === 'string') {
    const t = value.trim();
    return t === '' || isNonFiniteText(t) ? '—' : formatCellValue(t, field);
  }
  return '—';
}

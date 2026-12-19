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
 */

export type CatalogCellFormat = 'text' | 'count' | 'keys';

function itemLabel(item: unknown): string {
  if (item === null || item === undefined) return '';
  if (typeof item === 'object') {
    const rec = item as Record<string, unknown>;
    // Mã mục là khóa hiển thị; thiếu code thì dự phòng tên (cả camel/Pascal).
    for (const field of ['code', 'Code', 'name', 'Name']) {
      const v = rec[field];
      if (v !== null && v !== undefined && String(v).trim() !== '') return String(v);
    }
    return '';
  }
  return String(item);
}

export function catalogCellText(
  value: unknown,
  format: CatalogCellFormat | undefined,
  valueLabels?: Record<string, string>,
): string {
  if (value === null || value === undefined || value === '') return '—';
  // dot-1410: nhan Viet theo ma gia tri (zt/yplx) khi cot khai bao;
  // ma ngoai map giu nguyen ma tho (trung thuc, khong doan).
  if (valueLabels) {
    const label = valueLabels[String(value)];
    if (label) return label;
  }
  if (format === 'count') {
    if (Array.isArray(value)) return `${value.length} mục`;
    if (typeof value === 'object') return `${Object.keys(value as Record<string, unknown>).length} mục`;
    return String(value);
  }
  if (format === 'keys') {
    if (Array.isArray(value)) {
      const labels = value.map(itemLabel).filter((s) => s !== '');
      if (labels.length === 0) return '—';
      const joined = labels.join(', ');
      return joined.length > 150 ? `${joined.slice(0, 150)}…` : joined;
    }
    if (typeof value === 'object') {
      const keys = Object.keys(value as Record<string, unknown>);
      if (keys.length === 0) return '—';
      const joined = keys.join(', ');
      return joined.length > 150 ? `${joined.slice(0, 150)}…` : joined;
    }
    return String(value);
  }
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  return String(value);
}

/**
 * dot-1346: hàng trường/giá trị cho LookupPanel object-mode khi panel khai
 * `columns` tường minh — chỉ hiện đúng key đã khai theo thứ tự khai, nhãn
 * tiếng Việt của panel (không qua fieldLabel fallback 'Trường dữ liệu').
 * Key chấm (vd TemplateEntity.sfmbmc của SysChargeTemplateInfoVM) đi vào
 * object lồng; giá trị null/rỗng/object/mảng bị bỏ như nhánh cũ.
 */
export interface LookupColumn {
  key: string;
  label: string;
}

export function lookupObjectRows(
  result: Record<string, unknown>,
  columns: LookupColumn[],
  format: (value: unknown, key: string) => string,
): { field: string; value: string }[] {
  const rows: { field: string; value: string }[] = [];
  for (const col of columns) {
    let value: unknown = result;
    for (const part of col.key.split('.')) {
      if (!value || typeof value !== 'object') {
        value = undefined;
        break;
      }
      value = (value as Record<string, unknown>)[part];
    }
    if (value === null || value === undefined || value === '' || typeof value === 'object') continue;
    rows.push({ field: col.label, value: format(value, col.key.split('.').pop() ?? col.key) });
  }
  return rows;
}

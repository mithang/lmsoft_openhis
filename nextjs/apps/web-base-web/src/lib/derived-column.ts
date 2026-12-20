/**
 * dot-1856: cột suy từ field khác của dòng, đúng formatter gốc
 * .NET mà API không trả sẵn giá trị cột.
 *
 * - SysTCMSyndrome/Index (HOSP) cột AllowEdit "Cho phép sửa"
 *   hiện thật, formatter không đọc cellvalue mà suy từ
 *   rowData.OrganizeId:
 *   `!(!!!rowData.OrganizeId || rowData.OrganizeId === '*')`
 *   ? toggle-on : toggle-off — bản ghi chung (OrganizeId rỗng
 *   hoặc '*') không được sửa, bản ghi của cơ sở cụ thể được
 *   sửa; btn_edit gốc chặn lặng khi toggle-off. API
 *   SysTCMSyndrome_GetGridJson trả entity gồm OrganizeId
 *   (SysTCMSyndromeEntity.OrganizeId) nhưng không có AllowEdit
 *   như Organize (dot-1842)/ItemsData (dot-1815) nên FE phải
 *   tự suy. SysDiagnosis formatter giống hệt nhưng cột
 *   hidden:true và check trong btn_edit đã comment — không
 *   port cột ẩn đó.
 * - Chặn nút Sửa generic theo AllowEdit: btn_edit gốc của
 *   SysTCMSyndrome/Organize/ItemsData đều return lặng khi
 *   AllowEdit toggle-off. rowAllowEdit gom cả 2 nguồn: field
 *   AllowEdit khai derived thì suy từ dòng, không derived thì
 *   đọc row.AllowEdit (bool API trả); trang không khai field
 *   AllowEdit thì undefined = không chặn như cũ.
 * Thuần, để test khóa. Chỉ hiển thị/chặn nút, không vào
 * form/payload (field khai kèm hideInForm).
 */

import { identityText } from './identity-text';

export interface DerivedColumnSpec {
  /** Field của dòng làm nguồn suy, vd 'OrganizeId'. */
  sourceField: string;
  kind: 'allowEditByOrganizeId';
}

/** dot-1856: nguyên văn điều kiện formatter AllowEdit gốc TCM:
 * được sửa khi OrganizeId có giá trị và khác '*'. */
export function derivedColumnValue(
  spec: DerivedColumnSpec,
  row: Record<string, unknown>,
): boolean {
  const source = row[spec.sourceField];
  // dot-1966: OrganizeId toàn trắng/' * ' là bản ghi chung
  // như rỗng/'*' — không mở Sửa; nhãn AllowEdit trim cùng so.
  // dot-2054: OrganizeId object/mảng/bool/Infinity là rác như
  // rỗng — không mở Sửa giả (String(['x']) trước đây qua).
  const s = identityText(source);
  return s !== '' && s !== '*';
}

/**
 * dot-1856: dòng có được sửa theo cột AllowEdit của config
 * không — undefined khi config không khai field AllowEdit
 * (không chặn), còn lại true/false đúng toggle gốc. Giá trị
 * row.AllowEdit lạ/rỗng coi như toggle-off, khớp valueLabels
 * '' -> 'Không được sửa' của dot-1815/dot-1842.
 */
export function rowAllowEdit(
  fields: readonly {
    name: string;
    hideInForm?: boolean;
    derived?: DerivedColumnSpec;
  }[],
  row: Record<string, unknown>,
): boolean | undefined {
  const field = fields.find((f) => f.name === 'AllowEdit' && f.hideInForm);
  if (!field) return undefined;
  if (field.derived) return derivedColumnValue(field.derived, row);
  const value = row.AllowEdit;
  // dot-2054: AllowEdit mảng ['true']/object không mở Sửa giả.
  const s = identityText(value);
  return value === true || s === 'true' || s === '1'; // dot-1966 đệm trắng khớp nhãn
}

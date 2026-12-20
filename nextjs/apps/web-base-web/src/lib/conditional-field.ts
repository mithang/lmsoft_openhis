/**
 * dot-1733: field chỉ hiện/bắt buộc khi field khác nhận đúng giá trị,
 * như handler gốc SysChargeItem Form: `$("#sfdlCode").change(...)` —
 * sfdlCode == "13" (nhóm phẫu thuật) thì hiện hàng ssdj + thêm class
 * required; khác "13" thì bỏ required, `$("#ssdj").val("")` và ẩn
 * hàng. FE trước đây khai ssdj required vô điều kiện nên hạng mục
 * không phải phẫu thuật cũng bị ép chọn cấp phẫu thuật mới lưu được.
 * Nay khai `visibleWhen: { field: 'sfdlCode', value: '13' }` trên
 * ssdj: ẩn khỏi form khi điều kiện không thỏa, giá trị bị xóa như
 * gốc, submit gửi `ssdj: ''` tường minh (formSerialize gốc cũng post
 * ssdj rỗng; entity.ssdj là string nên xóa thật giá trị cũ khi đổi
 * nhóm khỏi "13"). Chỉ ẩn ssdj, không ẩn `py` cùng hàng trSSDJ gốc:
 * py required ở mọi trang + tự sinh dot-1722, ẩn đi chỉ chặn sửa tay.
 * Thuần, để test khóa.
 */
export interface VisibleWhen {
  field: string;
  value: string;
}

/** dot-1733: field không khai visibleWhen luôn hiện; khai thì chỉ
 * hiện khi form[field] đúng value (như `== "13"` gốc, không ép
 * số). dot-1925: so sau trim đệm trắng vì submit trim field
 * nguồn trước khi gửi — sfdlCode nạp "13 " gửi đi là "13" nên
 * ssdj phải hiện/giữ như nhóm phẫu thuật, không bị xóa oan;
 * giá trị khác hẳn ("14", "1 3") vẫn ẩn + xóa như gốc. */
export function isFieldVisible(
  field: { visibleWhen?: VisibleWhen },
  form: Record<string, string>,
): boolean {
  if (!field.visibleWhen) return true;
  return (form[field.visibleWhen.field] ?? '').trim() === field.visibleWhen.value;
}

/** dot-1733: xóa giá trị mọi field đang ẩn theo visibleWhen (mirror
 * `$("#ssdj").val("")` khi đổi sfdlCode khỏi "13", kể cả lúc nạp form
 * sửa bản ghi có ssdj cũ mà nhóm không còn là "13"); field hiện và
 * field không khai visibleWhen giữ nguyên. */
export function applyConditionalClear(
  fields: Array<{ name: string; visibleWhen?: VisibleWhen }>,
  form: Record<string, string>,
): Record<string, string> {
  const next = { ...form };
  for (const f of fields) {
    if (f.visibleWhen && !isFieldVisible(f, next)) next[f.name] = '';
  }
  return next;
}

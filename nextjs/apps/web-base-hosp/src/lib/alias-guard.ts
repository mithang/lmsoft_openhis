/**
 * dot-2659 review120 slice3 (X-22/X-23): guard alias khóa
 * padded/fullwidth/zero-width dùng chung cho họ audit-submit/
 * relation còn lại sau core/catalog dot-2656. matchingKeys
 * từng họ chỉ lower-case nên ' keyValue'/'ｋeyValue'/
 * 'key\u200bValue'/' zt'/' CreatorCode' không khớp và bị cắt
 * lặng lẽ khi rebuild allowlist — sửa thành tạo mới, zt/
 * parent/FK ý định mất, audit/identity alias biến mất;
 * tier1 phía sau chỉ thấy payload đã cắt nên không cứu được.
 * Khóa mà dạng gấp (NFKC + bỏ zero-width + trim + lower)
 * trùng tên đã biết nhưng bản thân không phải alias hoa/
 * thường thật là mơ hồ đích, fail-closed. Khóa lạ không
 * trùng tên đã biết giữ hành vi cắt cũ của từng họ.
 *
 * Chuẩn app HIS/EMR tương tự (Planning, senior tự approve):
 * OpenMRS/Bahmni audit do hệ thống đóng + validate phía
 * server; tham số trùng/mơ hồ (parameter pollution) phải
 * chặn tường minh thay vì chọn/cắt lặng. Không đổi flow/
 * nhãn/nghiệp vụ, lỗi tiếng Việt của từng họ giữ nguyên.
 */

/** Tên audit/identity/scope mọi họ đều cắt; alias gấp của
 *  chúng cũng mơ hồ như alias khóa/field. */
export const AUDIT_IDENTITY_LOWERS: ReadonlySet<string> = new Set([
  'creatorcode',
  'lastmodifiercode',
  'createtime',
  'lastmodifytime',
  'organizeid',
  'scopeorganizeid',
  'orgscope',
]);

export function hasFoldedAliasKey(
  record: Record<string, unknown>,
  knownLowers: ReadonlySet<string>,
): boolean {
  return Object.keys(record).some((key) => {
    const folded = key
      .normalize('NFKC')
      .replace(/[\u200b-\u200d\ufeff]/g, '')
      .trim()
      .toLowerCase();
    return (
      (knownLowers.has(folded) || AUDIT_IDENTITY_LOWERS.has(folded)) &&
      key.toLowerCase() !== folded
    );
  });
}

/**
 * Khóa/FK chuỗi chứa whitespace nội bộ/phẩy/control/
 * zero-width hoặc placeholder cây '&nbsp;' là identity/FK
 * không thể tồn tại (tiền lệ core/catalog dot-2656,
 * relation/delete-form dot-2601). Đầu vào đã trim.
 */
export function isBadKeyText(value: string): boolean {
  return (
    value.length > 256 ||
    value.toLowerCase() === '&nbsp;' ||
    // eslint-disable-next-line no-control-regex
    /[\s,\u0000-\u001f\u007f\u200b-\u200d\ufeff]/.test(value)
  );
}

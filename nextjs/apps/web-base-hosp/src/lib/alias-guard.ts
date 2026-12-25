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

/**
 * dot-2713 review130: gấp tên khóa gỡ đủ tập ẩn/control/
 * lone-surrogate/noncharacter như phía giá trị dot-2706 —
 * trước chỉ gỡ 200B-200D/FEFF nên 'key\u2060Value'/
 * 'key\u202eValue'/'Creator\u2066Code' bị cắt lặng lẽ.
 */
export function hasFoldedAliasKey(
  record: Record<string, unknown>,
  knownLowers: ReadonlySet<string>,
): boolean {
  return Object.keys(record).some((key) => {
    const folded = key
      .normalize('NFKC')
      .replace(
        // eslint-disable-next-line no-control-regex, no-misleading-character-class
        /[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff9-\ufffb\ud800-\udfff\ufdd0-\ufdef\ufffe\uffff\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}]/gu,
        '',
      )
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
 * dot-2706 review129: thêm ký tự ẩn còn lại (soft hyphen,
 * ALM/LRM/RLM, bidi 202A-202E/2066-2069, word joiner
 * 2060-206F, variation selector, filler, tag astral, C1)
 * + fullwidth FF01-FF65/FFE0-FFEF — audit-display dot-2702
 * đã coi dạng này là identity giả mạo không thể tồn tại,
 * mã nhìn như thật nhưng SQL CI không khớp FK thật nào.
 * Dấu tiếng Việt/CJK/'*'/'-_.' legacy vẫn qua.
 * dot-2713 review130: + FFFD/noncharacter FDD0-FDEF/
 * FFFE/FFFF/cuối mặt phẳng + lone surrogate (ký tự hỏng,
 * tiền lệ notice dot-2686) — không khớp FK thật nào.
 */
export function isBadKeyText(value: string): boolean {
  return (
    value.length > 256 ||
    value.toLowerCase() === '&nbsp;' ||
    // eslint-disable-next-line no-control-regex, no-misleading-character-class
    /[\s,\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uff01-\uff65\uffa0\uffe0-\uffef\ufff9-\ufffb\ufffd\ufdd0-\ufdef\ufffe\uffff\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}\u{1fffe}\u{1ffff}\u{2fffe}\u{2ffff}\u{3fffe}\u{3ffff}\u{4fffe}\u{4ffff}\u{5fffe}\u{5ffff}\u{6fffe}\u{6ffff}\u{7fffe}\u{7ffff}\u{8fffe}\u{8ffff}\u{9fffe}\u{9ffff}\u{afffe}\u{affff}\u{bfffe}\u{bffff}\u{cfffe}\u{cffff}\u{dfffe}\u{dffff}\u{efffe}\u{effff}\u{ffffe}\u{fffff}\u{10fffe}\u{10ffff}]/u.test(value) ||
    // dot-2713 review130: lone surrogate la ky tu hong (notice dot-2686).
    /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(value)
  );
}

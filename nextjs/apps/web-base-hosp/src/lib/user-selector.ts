/**
 * dot-2484 (review62 slice2, A348 Selector/A344
 * GetSysUserSelectorTree): validate param đọc cây chọn người
 * dùng đúng Selector.cshtml gốc (from/isContansChildOrg/
 * keyValue/isShowEmpty/isExpand; organizeId client khai bị
 * sanitize bỏ, backend lấy tổ chức phiên). HOSP.API PBool coi
 * mọi chuỗi lạ khác 1/true/on là false im lặng nên
 * isShowEmpty=garbage trước đây lặng lẽ thành false; from lạ
 * hoặc from="rolerelatioinuser" thiếu keyValue trả cây không
 * đánh dấu checkstate như thật. Ép fail-closed phía BFF:
 * bool chỉ true/false/1/0 (chuẩn hóa 'true'/'false' tại chỗ,
 * khóa trùng khác case mâu thuẫn bị chặn), from chỉ vắng mặt
 * hoặc đúng "rolerelatioinuser" kèm keyValue vai trò không
 * trắng, keyValue không kèm from bị chặn.
 */
const BOOL_PARAMS = ['isshowempty', 'isexpand', 'iscontanschildorg'] as const;

function boolValue(v: unknown): boolean | null {
  if (typeof v === 'boolean') return v;
  if (typeof v !== 'string') return null;
  const s = v.trim().toLowerCase();
  if (s === 'true' || s === '1') return true;
  if (s === 'false' || s === '0') return false;
  return null;
}

export function validateUserSelectorRead(
  payload: Record<string, unknown>,
): string | null {
  for (const name of BOOL_PARAMS) {
    let seen: boolean | null = null;
    for (const key of Object.keys(payload)) {
      if (key.toLowerCase() !== name) continue;
      const parsed = boolValue(payload[key]);
      if (parsed === null) return 'Tùy chọn cây chọn người dùng không hợp lệ';
      if (seen !== null && seen !== parsed) {
        return 'Tùy chọn cây chọn người dùng không hợp lệ';
      }
      seen = parsed;
      payload[key] = String(parsed);
    }
  }

  let from: string | null = null;
  let keyValue: string | null = null;
  for (const key of Object.keys(payload)) {
    const lower = key.toLowerCase();
    if (lower !== 'from' && lower !== 'keyvalue') continue;
    const v = payload[key];
    if (typeof v !== 'string' || !v.trim()) {
      return 'Tham số cây chọn người dùng không hợp lệ';
    }
    const trimmed = v.trim();
    if (lower === 'from') {
      if (from !== null && from !== trimmed) {
        return 'Tham số cây chọn người dùng không hợp lệ';
      }
      from = trimmed;
      payload[key] = trimmed;
    } else {
      if (keyValue !== null && keyValue !== trimmed) {
        return 'Tham số cây chọn người dùng không hợp lệ';
      }
      keyValue = trimmed;
      payload[key] = trimmed;
    }
  }
  if (from === null) {
    return keyValue === null
      ? null
      : 'Tham số cây chọn người dùng không hợp lệ';
  }
  if (from !== 'rolerelatioinuser' || keyValue === null) {
    return 'Tham số cây chọn người dùng không hợp lệ';
  }
  return null;
}

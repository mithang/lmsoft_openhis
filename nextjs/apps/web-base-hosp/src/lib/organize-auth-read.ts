/**
 * dot-2512 (review71 A111/A117 Organize_GetAuthOrganizeList):
 * validate param đọc checkbox tổ chức đúng hai bản gốc —
 * Areas {appid} (mọi tổ chức zt=1, checkstate theo ứng dụng)
 * và non-Areas {keyValue, authType=module|modulebutton} (top
 * org, checkstate ItemType 1/2). HOSP.API chọn nhánh theo
 * appid có mặt trước: thiếu appid/keyValue trả danh sách
 * unchecked giả như thật, authType rác lặng lẽ thành module,
 * appid+keyValue xung đột ưu tiên appid lặng lẽ, P() ép
 * bool/mảng/object thành chuỗi khóa. Ép fail-closed phía BFF:
 * đúng một nhánh, khóa chuỗi không trắng (số hữu hạn chuẩn hóa
 * chuỗi), alias appid/appId nhất quán, authType chỉ
 * module|modulebutton kèm keyValue, field lạ bị chặn. Hàm sửa
 * payload đã sanitize về đúng tham số gốc chuẩn hóa, trả lỗi
 * tiếng Việt không echo giá trị client, hoặc null khi hợp lệ.
 */
const INVALID = 'Tham số cơ sở ủy quyền không hợp lệ';
const KNOWN = new Set(['appid', 'keyvalue', 'authtype', 'orgscope']);

/** Giá trị khóa nhất quán qua các alias khác hoa/thường. */
function keyValueOf(
  payload: Record<string, unknown>,
  lowerName: string,
): string | null | undefined {
  let found: string | null = null;
  for (const key of Object.keys(payload)) {
    if (key.toLowerCase() !== lowerName) continue;
    const value = payload[key];
    const parsed =
      typeof value === 'string'
        ? value.trim()
        : typeof value === 'number' && Number.isSafeInteger(value)
          ? String(value)
          : '';
    if (!parsed || parsed.length > 200) return undefined;
    if (found !== null && found !== parsed) return undefined;
    found = parsed;
  }
  return found;
}

export function validateOrganizeAuthRead(
  payload: Record<string, unknown>,
): string | null {
  for (const key of Object.keys(payload)) {
    if (!KNOWN.has(key.toLowerCase())) return INVALID;
  }
  const appid = keyValueOf(payload, 'appid');
  const keyValue = keyValueOf(payload, 'keyvalue');
  const authType = keyValueOf(payload, 'authtype');
  if (appid === undefined || keyValue === undefined || authType === undefined) {
    return INVALID;
  }

  let kept: Record<string, unknown>;
  if (appid !== null) {
    if (keyValue !== null || authType !== null) return INVALID;
    kept = { appid };
  } else {
    if (
      keyValue === null ||
      (authType !== 'module' && authType !== 'modulebutton')
    ) {
      return INVALID;
    }
    kept = { authType, keyValue };
  }

  for (const key of Object.keys(payload)) {
    if (key !== 'orgScope') delete payload[key];
  }
  Object.assign(payload, kept);
  return null;
}

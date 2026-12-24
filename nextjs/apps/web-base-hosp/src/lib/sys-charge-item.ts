/**
 * dot-2468 review vòng 57 slice 2 (SysChargeItem A240 YbbxblForm,
 * A452 Index, A453 Form, A454 Details): SubmitForm đã ép required
 * form gốc ở dot-2457, còn 3 action chưa có validator BFF.
 * UpdateZt gốc chỉ toggle zt 0/1 theo sfxmId (Index.cshtml
 * toggleZt), API PInt(sfxmId,keyValue)+P(zt) ghi thẳng zt bất kỳ
 * vào entity. SaveYbblValue gốc lưới ybbxblForm xzmc + zfbl/fyxe/
 * cxbl numeric 0-100 rỗng bị chặn, lưu entity+xmbm+xmmc; API
 * entityList thiếu/không mảng -> list rỗng -> service xóa toàn bộ
 * Sh_Ybfyxzbl của xmbm rồi insert 0 dòng (mất cấu hình), xmbm/
 * xmmc rỗng + tỉ lệ ngoài 0-100/bool lọt DB. GetYbbxblData gốc
 * keyValue=xmdm bắt buộc có hạng mục đã chọn. BFF ép fail-closed
 * phía server; hàm sửa payload đã sanitize, trả lỗi tiếng Việt
 * hoặc null khi hợp lệ.
 */

const INT_RE = /^-?\d+$/;
const DECIMAL_RE = /^\d+(\.\d+)?$/;

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function requiredText(
  payload: Record<string, unknown>,
  name: string,
  label: string,
): string | null {
  const value = payload[name];
  if (typeof value !== 'string' || value.trim() === '') {
    return `Vui lòng nhập ${label}`;
  }
  payload[name] = value.trim();
  return null;
}

/** A452 toggle Hiệu lực: khóa nguyên dương + zt đúng 0/1 gốc. */
export function validateSysChargeItemUpdateZt(
  payload: Record<string, unknown>,
): string | null {
  let key: number | null = null;
  for (const name of ['sfxmId', 'keyValue']) {
    const value = payload[name];
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    const n =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && INT_RE.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(n) || n <= 0 || n > 2147483647) {
      return 'Bản ghi hạng mục thu phí không hợp lệ';
    }
    key = n;
    payload[name] = n;
  }
  if (key === null) return 'Bản ghi hạng mục thu phí không hợp lệ';
  const zt = payload.zt;
  const ztText =
    typeof zt === 'string'
      ? zt.trim()
      : typeof zt === 'number' && Number.isInteger(zt)
        ? String(zt)
        : '';
  if (ztText !== '0' && ztText !== '1') {
    return 'Trường Hiệu lực không hợp lệ';
  }
  payload.zt = ztText;
  return null;
}

/** A240 đọc tỉ lệ BHYT: keyValue = mã hạng mục đã chọn ở Index. */
export function validateSysChargeItemYbbxblRead(
  payload: Record<string, unknown>,
): string | null {
  return requiredText(payload, 'keyValue', 'Mã hạng mục phí');
}

const YBBL_RATE_FIELDS = [
  { name: 'zfbl', label: 'Tỷ lệ tự trả (%)' },
  { name: 'fyxe', label: 'Hạn mức phí' },
  { name: 'cxbl', label: 'Tỷ lệ vượt hạn (%)' },
] as const;

/** A240 lưu tỉ lệ BHYT: entityList không rỗng, tỉ lệ 0-100 gốc. */
export function validateSysChargeItemSaveYbbl(
  payload: Record<string, unknown>,
): string | null {
  const xmbmError = requiredText(payload, 'xmbm', 'Mã hạng mục phí');
  if (xmbmError) return xmbmError;
  const xmmcError = requiredText(payload, 'xmmc', 'Tên hạng mục phí');
  if (xmmcError) return xmmcError;
  // API nhận entityList/list/data; UI Next gửi entityList. Alias
  // nào có mặt cũng phải hợp lệ, không để alias rỗng xóa cấu hình.
  let list: unknown;
  for (const name of ['entityList', 'list', 'data']) {
    if (payload[name] !== undefined) {
      list = payload[name];
      break;
    }
  }
  if (!Array.isArray(list) || list.length === 0) {
    return 'Chưa có dòng tỉ lệ BHYT để lưu';
  }
  for (const row of list) {
    if (!isPlainRecord(row)) return 'Dòng tỉ lệ BHYT không hợp lệ';
    for (const name of ['xzId', 'xzmc'] as const) {
      const value = row[name];
      if (typeof value !== 'string' || value.trim() === '') {
        return 'Dòng tỉ lệ BHYT không hợp lệ';
      }
      row[name] = value.trim();
    }
    for (const field of YBBL_RATE_FIELDS) {
      const value = row[field.name];
      const n =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && DECIMAL_RE.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (!Number.isFinite(n) || n < 0 || n > 100) {
        return `${field.label} phải là số từ 0 đến 100`;
      }
      if (typeof value === 'string') row[field.name] = value.trim();
    }
  }
  return null;
}

/**
 * dot-2411 (review vòng 15): cây cách dùng liên quan dạng bào chế.
 * Gốc CorrelationUsage.cshtml: treeview GetDosageTree {jxCode} ->
 * Node phẳng id=yfId, text=yfmc, value=yfCode, parentId null,
 * checkstate = số lần yfCode xuất hiện trong csv liên hệ hiện tại
 * (HOSP.API BaseController.Catalog cùng semantics, chỉ cách dùng
 * zt="1"), showcheck=true, hasChildren=false. Lưu submitUsage
 * {jxCode, yfCode=csv mã đã tích} thay toàn bộ liên hệ (repo xóa
 * theo jxCode rồi insert 1 dòng csv; csv rỗng = xóa hết).
 * Parser fail-closed: dòng hỏng/trùng id/trùng mã -> ném để panel
 * không mở lưu trên cây thiếu (lưu cây thiếu = xóa liên hệ thật).
 *
 * dot-2489 review vòng 64 slice 1 (A297 CorrelationUsage): BFF
 * fail-closed phía server — GetDosageTree thiếu/lệch jxCode chặn
 * 400 thay vì cây không tích giả (API P(jxCode) rỗng -> không
 * khớp liên hệ nào); SubmitUsage thiếu yfCode tường minh chặn
 * thay vì PList rỗng xóa hết liên hệ lặng lẽ (UI luôn gửi yfCode,
 * '' tường minh = xóa hết có confirm), mã trùng/phần tử rác/
 * yfCode-yfCodeList lệch nhau chặn, chuẩn hóa payload về đúng
 * {jxCode, yfCode: csv} trước upstream. Khóa quét mọi hoa/thường
 * như ExtraToken/P gốc.
 */
import { isBadKeyText } from './alias-guard';

export interface DosageOption {
  id: string;
  text: string;
  value: string;
}

const fail = (): never => {
  throw new Error('Máy chủ trả cây cách dùng không hợp lệ');
};

export function dosageTreeFromRows(data: unknown): {
  options: DosageOption[];
  selected: string[];
} {
  if (!Array.isArray(data)) fail();
  const options: DosageOption[] = [];
  const selected: string[] = [];
  const seenIds = new Set<string>();
  const seenValues = new Set<string>();
  for (const r of data as unknown[]) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) fail();
    const row = r as Record<string, unknown>;
    const id = typeof row.id === 'string' ? row.id.trim() : '';
    const text = typeof row.text === 'string' ? row.text.trim() : '';
    const value = typeof row.value === 'string' ? row.value.trim() : '';
    if (!id || !text || !value) fail();
    if (row.parentId !== null) fail();
    if (row.hasChildren !== false || row.showcheck !== true) fail();
    if (
      typeof row.checkstate !== 'number' ||
      !Number.isSafeInteger(row.checkstate) ||
      row.checkstate < 0
    ) {
      fail();
    }
    if (seenIds.has(id) || seenValues.has(value)) fail();
    seenIds.add(id);
    seenValues.add(value);
    options.push({ id, text, value });
    if ((row.checkstate as number) > 0) selected.push(value);
  }
  return { options, selected };
}

/** jxCode của dòng dạng bào chế đã chọn; thiếu/rác thì chặn trước
 * khi gọi cây (gốc mở modal keyValue rỗng -> cây không tích, lưu
 * ghi liên hệ cho jxCode rỗng/undefined). */
export function dosageTreeParams(jxCode: unknown): { jxCode: string } {
  const code = typeof jxCode === 'string' ? jxCode.trim() : '';
  if (!code) throw new Error('Vui lòng chọn dạng bào chế có mã dạng bào chế');
  return { jxCode: code };
}

/** csv yfCode đúng String(getCheckedValues()) gốc: theo thứ tự cây,
 * chỉ mã tồn tại trong cây đã tải, không trùng; rỗng = '' tường
 * minh để backend xóa hết liên hệ như gốc bỏ tích hết. */
export function dosageUsageCsv(options: DosageOption[], selected: string[]): string {
  const chosen = new Set(selected.map((v) => v.trim()).filter(Boolean));
  return options
    .map((o) => o.value)
    .filter((v) => chosen.has(v))
    .join(',');
}

function matchingKeys(
  payload: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(payload).filter((k) => k.toLowerCase() === lowerName);
}

/** jxCode mọi case: chuỗi không trắng duy nhất, chuẩn hóa tại chỗ. */
function jxCodeOf(payload: Record<string, unknown>): string | null {
  let found: string | null = null;
  for (const key of matchingKeys(payload, 'jxcode')) {
    const value = payload[key];
    if (typeof value !== 'string' || value.trim() === '') return null;
    const code = value.trim();
    // dot-2700 review128: jxCode mã rác chặn ở tier1 như
    // pharmacy strict phía trước (isBadKeyText dot-2668).
    if (isBadKeyText(code)) return null;
    if (found !== null && found !== code) return null;
    found = code;
    if (key !== 'jxCode') delete payload[key];
  }
  if (found !== null) payload.jxCode = found;
  return found;
}

export function validateDosageTreeRead(
  payload: Record<string, unknown>,
): string | null {
  if (jxCodeOf(payload) === null) {
    return 'Vui lòng chọn dạng bào chế có mã dạng bào chế';
  }
  return null;
}

/** Một nguồn yfCode/yfCodeList -> danh sách mã; null = lệch dạng. */
function usageCodesOf(value: unknown): string[] | null {
  const parts =
    typeof value === 'string'
      ? value.trim() === ''
        ? []
        : value.split(',')
      : Array.isArray(value)
        ? value
        : null;
  if (parts === null) return null;
  const codes: string[] = [];
  for (const part of parts) {
    if (typeof part !== 'string') return null;
    const code = part.trim();
    if (!code || code.includes(',') || isBadKeyText(code)) return null;
    // dot-2700 review128: trùng khác hoa/thường là cùng một
    // FK dưới SQL CI, chặn như trùng đúng tên (pharmacy
    // strict dot-2668 đã chặn, tier1 lệch lớp).
    if (codes.some((c) => c.toLowerCase() === code.toLowerCase())) {
      return null;
    }
    codes.push(code);
  }
  return codes;
}

export function validateDosageUsageSubmit(
  payload: Record<string, unknown>,
): string | null {
  if (jxCodeOf(payload) === null) {
    return 'Vui lòng chọn dạng bào chế có mã dạng bào chế';
  }
  let found: string[] | null = null;
  for (const keyName of ['yfcode', 'yfcodelist'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const codes = usageCodesOf(payload[key]);
      if (codes === null) return 'Danh sách cách dùng liên quan không hợp lệ';
      if (
        found !== null &&
        (found.length !== codes.length ||
          found.some((code, i) => code !== codes[i]))
      ) {
        return 'Danh sách cách dùng liên quan không hợp lệ';
      }
      found = codes;
      if (key !== 'yfCode') delete payload[key];
    }
  }
  if (found === null) {
    return 'Danh sách cách dùng liên quan không hợp lệ';
  }
  payload.yfCode = found.join(',');
  return null;
}

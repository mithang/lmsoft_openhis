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
 */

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

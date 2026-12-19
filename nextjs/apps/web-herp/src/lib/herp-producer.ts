/**
 * Floating selector Nhà sản xuất của Product/Form gốc (dot-1632) —
 * thay select Producers nạp toàn bộ (dot-1589) bằng đúng cơ chế
 * gốc: ô hiện #supplierName, hidden #supplierId,
 * newtouchBatchFloatingSelector clickautotrigger gọi
 * GET /SupplierManage/Supplier/GetProducers với
 * reqData.keyword = $("#supplierName").val() (chữ đang gõ, nguyên
 * văn), colModel [{name 'Nhà sản xuất'}, {Id hidden}], chọn dòng
 * (itemdbclickhandler) ghi supplierName = data-name,
 * supplierId = data-Id. Submit gốc gửi cả supplierId +
 * supplierName.
 *
 * Qua BFF action Producers (HerpController.Producers cùng
 * GysSupplierRepo.GetList(OrganizeId, keyword, Producer, Enable),
 * nhận keyword/keyWord/key) — chỉ gọi khi bấm/gõ vào ô, không nạp
 * toàn bộ khi mở trang/form như select cũ.
 */

export const PRODUCER_SELECTOR_ACTION = 'Producers';

export interface ProducerOption {
  /** Id nhà sản xuất — giá trị hidden #supplierId gốc, gửi payload. */
  id: string;
  /** Tên nhà sản xuất — hiện trong ô #supplierName, gửi kèm derived. */
  name: string;
}

/** Query BFF cho selector: keyword là chữ đang gõ, nguyên văn như gốc. */
export function buildProducerQuery(keyword: string): Record<string, string> {
  return { action: PRODUCER_SELECTOR_ACTION, keyword };
}

/**
 * Map danh sách nhà sản xuất thật thành option name + Id ẩn đúng
 * colModel gốc. Bỏ dòng thiếu Id (không có mã để ghi hidden
 * supplierId), name thiếu thì hiện Id, trùng Id giữ cả hai dòng
 * như gốc. Dữ liệu không phải mảng/{rows} -> [] (không bịa).
 */
export function mapProducerOptions(data: unknown): ProducerOption[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object'
      && Array.isArray((data as { rows?: unknown }).rows)
      ? (data as { rows: unknown[] }).rows
      : null;
  if (!rows) return [];
  const out: ProducerOption[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const r = row as Record<string, unknown>;
    const rawId = r.Id ?? r.id;
    if (rawId == null || String(rawId).trim() === '') continue;
    const id = String(rawId);
    const name = r.name == null || String(r.name).trim() === ''
      ? id
      : String(r.name);
    out.push({ id, name });
  }
  return out;
}

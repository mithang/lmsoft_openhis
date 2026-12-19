/**
 * dot-1418 (residual dot-1403): cyfs đọc dictionary SysItem Type='cqfs' THẬT
 * rồi join Code -> Name, không hardcode option cũ đã comment ở CIS
 * OutAreaForm (từ 20190313 chuyển sang từ điển bảo trì được, DB hiện hành
 * có thể khác option cũ).
 *
 * Nguồn thật: BaseAPI `POST api/system/GetItemDetailsList`
 * (HIS.BaseAPI SystemController.GetItemDetailsListAsync ->
 * SysConfigDmnService.GetItemDetailsList(orgId): SysItemsDetail zt='1' và
 * OrganizeId in {'*', orgId}, nhóm theo SysItems.Code = Type, mục
 * {Name, Code, zt} sắp px). Đây cũng là nguồn top.clients.itemDetails gốc
 * CIS lọc `value.Type === "cqfs"` rồi option value=Code, text=Name.
 * Wire camelCase {type, items:[{name, code, zt}]} (probe dot-121 web-pds:
 * 72 loại/388 mục); helper nhận cả PascalCase gốc để không vỡ nếu
 * serializer đổi casing.
 *
 * Hiển thị: có trong dictionary -> Name thật; dictionary đã tải mà mã lạ
 * -> `Mã X (chưa xác minh ý nghĩa)`; chưa tải/lỗi tải (map null) -> mã gốc
 * nguyên văn (không bịa, không nuốt mã). Payload/filter không đổi — chỉ
 * Column.format hiển thị.
 */

export interface CqfsItem {
  code: string;
  name: string;
}

type LooseRecord = Record<string, unknown>;

function asRecord(v: unknown): LooseRecord | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as LooseRecord) : null;
}

function pick(rec: LooseRecord, camel: string, pascal: string): unknown {
  return rec[camel] ?? rec[pascal];
}

function textOf(v: unknown): string {
  if (v === null || v === undefined) return '';
  return String(v).trim();
}

/**
 * Trích đúng nhóm Type='cqfs' từ GetItemDetailsList. Nhóm khác, mục thiếu
 * Code/Name bị bỏ; Code trùng giữ mục đầu (thứ tự px backend trả) để kết
 * quả ổn định. Không có nhóm cqfs -> [] (dictionary rỗng thật, không seed).
 */
export function extractCqfsItems(groups: unknown): CqfsItem[] {
  if (!Array.isArray(groups)) return [];
  const items: CqfsItem[] = [];
  const seen = new Set<string>();
  for (const rawGroup of groups) {
    const group = asRecord(rawGroup);
    // Khớp chính xác như gốc CIS `value.Type === "cqfs"` (không trim Type:
    // probe dot-121 có type trailing-space là khóa hệ thống khác).
    if (!group || pick(group, 'type', 'Type') !== 'cqfs') continue;
    const rawItems = pick(group, 'items', 'Items');
    if (!Array.isArray(rawItems)) continue;
    for (const rawItem of rawItems) {
      const item = asRecord(rawItem);
      if (!item) continue;
      const code = textOf(pick(item, 'code', 'Code'));
      const name = textOf(pick(item, 'name', 'Name'));
      if (!code || !name || seen.has(code)) continue;
      seen.add(code);
      items.push({ code, name });
    }
  }
  return items;
}

/** Map Code -> Name từ mục cqfs đã trích (BFF trả về FE). */
export function cqfsNameMap(items: readonly CqfsItem[] | null | undefined): Map<string, string> {
  const map = new Map<string, string>();
  for (const item of items ?? []) {
    const code = textOf(item?.code);
    const name = textOf(item?.name);
    if (code && name && !map.has(code)) map.set(code, name);
  }
  return map;
}

/**
 * Nhãn cyfs theo dictionary đã tải.
 * - map null/undefined (chưa tải xong hoặc lỗi tải): mã gốc nguyên văn.
 * - map có mã: Name thật từ SysItem cqfs.
 * - map đã tải nhưng mã lạ: giữ mã + ghi chú chưa xác minh.
 * - rỗng/null: 'Chưa có dữ liệu' (như các nhãn Pat dot-1403).
 */
export function cyfsLabel(
  value: unknown,
  names: ReadonlyMap<string, string> | null | undefined,
): string {
  const code = textOf(value);
  if (!code) return 'Chưa có dữ liệu';
  if (!names) return code;
  return names.get(code) ?? `Mã ${code} (chưa xác minh ý nghĩa)`;
}

/**
 * Parse response BFF GET /api/dictionary/cqfs ở FE. Sai shape/ok=false ->
 * null để cột hiện mã gốc, không throw làm vỡ panel Pat.
 */
export function parseCqfsResponse(json: unknown): Map<string, string> | null {
  const rec = asRecord(json);
  if (!rec || rec.ok !== true || !Array.isArray(rec.data)) return null;
  const items: CqfsItem[] = [];
  for (const raw of rec.data) {
    const item = asRecord(raw);
    if (!item) return null;
    const code = textOf(item.code);
    const name = textOf(item.name);
    if (!code || !name) return null;
    items.push({ code, name });
  }
  return cqfsNameMap(items);
}

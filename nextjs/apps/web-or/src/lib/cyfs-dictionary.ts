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
 *
 * dot-1556: tổng quát hóa helper theo Type cho lxrgx (residual
 * dot-1542/dot-1551 "enum shbq/lxrgx chưa chắc" — nay chắc chắn gốc):
 * lxrgx là MÃ dictionary SysItem Type='RelativeType', không phải text tự
 * do — Sett inpatientRegister.cshtml `#lxrgx` bindSelect
 * `$.itemDetails.getItems('RelativeType')` option value=Code, text=Name
 * (PatientBasic.js `#jjllrgx` cùng mẫu, BookingService.Reg ghi
 * mz_gh.lxrgx = jjllrgx); CIS TreatmentDmnService join
 * V_C_Sys_ItemsDetail CateCode='RelativeType' AND Code = gh.lxrgx;
 * zy_brxxk.lxrgx (nguồn GetPatInfo OR đọc thẳng) do CIS
 * EntryRegistrationDmnService copy từ InPatientDetailQuery
 * contPerRel (mã; contPerRelValue mới là tên hiển thị, cùng cặp
 * zjlx/zjlxValue, sex/sexValue trong InPatientDetailQueryDto).
 * Cùng nguồn GetItemDetailsList như cqfs nên dùng chung helper;
 * shbq ngược lại là text tự do gốc (input type=text, Len 200) — giữ thô.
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
  // dot-1763: alias camel ''/toàn khoảng trắng qua ?? che alias PascalCase
  // thật (code/name/org/zt) -> mục bị bỏ oan; chọn alias có nội dung đầu
  // tiên, mảng/object tính là có nội dung (items), hết thì undefined.
  for (const v of [rec[camel], rec[pascal]]) {
    if (v === null || v === undefined) continue;
    if (typeof v === 'string' && v.trim() === '') continue;
    if (Array.isArray(v) && v.length === 0) continue;
    return v;
  }
  return undefined;
}

function textOf(v: unknown): string {
  // dot-2056: chỉ mã/tên scalar — object/mảng/bool/Infinity trước đây
  // String() thành '[object Object]'/'1'/'true' làm code/name giả.
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/**
 * Trích đúng nhóm Type cho trước từ GetItemDetailsList (dot-1556 tổng
 * quát hóa từ cqfs dot-1418). Nhóm khác, mục thiếu Code/Name bị bỏ; Code
 * trùng giữ mục đầu (thứ tự px backend trả) để kết quả ổn định. Không có
 * nhóm -> [] (dictionary rỗng thật, không seed).
 */
export function extractItemDetailsItems(groups: unknown, type: string): CqfsItem[] {
  if (!Array.isArray(groups)) return [];
  const items: CqfsItem[] = [];
  const seen = new Set<string>();
  for (const rawGroup of groups) {
    const group = asRecord(rawGroup);
    // Khớp chính xác như gốc CIS `value.Type === "cqfs"` (không trim Type:
    // probe dot-121 có type trailing-space là khóa hệ thống khác).
    if (!group || pick(group, 'type', 'Type') !== type) continue;
    const rawItems = pick(group, 'items', 'Items');
    if (!Array.isArray(rawItems)) continue;
    for (const rawItem of rawItems) {
      const item = asRecord(rawItem);
      if (!item) continue;
      // dot-1768: mục dictionary zt có giá trị khác '1'/'true' là ngừng
      // dùng (backend GetItemDetailsList đã lọc zt='1' như department
      // dot-1763) -> không đưa vào nhãn/select; zt rỗng là vắng mặt.
      const zt = textOf(pick(item, 'zt', 'Zt')).toLowerCase();
      if (zt !== '' && zt !== '1' && zt !== 'true') continue;
      const code = textOf(pick(item, 'code', 'Code'));
      const name = textOf(pick(item, 'name', 'Name'));
      // dot-1776: Code trùng khác hoa/thường là cùng mục dictionary.
      if (!code || !name || seen.has(code.toLowerCase())) continue;
      seen.add(code.toLowerCase());
      items.push({ code, name });
    }
  }
  return items;
}

/** Trích nhóm Type='cqfs' (cyfs, dot-1418). */
export function extractCqfsItems(groups: unknown): CqfsItem[] {
  return extractItemDetailsItems(groups, 'cqfs');
}

/** Map Code -> Name từ mục dictionary đã trích (BFF trả về FE). */
export function itemNameMap(items: readonly CqfsItem[] | null | undefined): Map<string, string> {
  const map = new Map<string, string>();
  const seen = new Set<string>();
  for (const item of items ?? []) {
    const code = textOf(item?.code);
    const name = textOf(item?.name);
    // dot-1776: giữ mục đầu theo mã không phân biệt hoa/thường, khóa map
    // giữ nguyên văn mã mục đầu như cũ.
    if (code && name && !seen.has(code.toLowerCase())) {
      seen.add(code.toLowerCase());
      map.set(code, name);
    }
  }
  return map;
}

/** Map Code -> Name cqfs (dot-1418). */
export function cqfsNameMap(items: readonly CqfsItem[] | null | undefined): Map<string, string> {
  return itemNameMap(items);
}

/**
 * Nhãn mã dictionary SysItem theo map đã tải (cyfs dot-1418, lxrgx
 * RelativeType dot-1556).
 * - map null/undefined (chưa tải xong hoặc lỗi tải): mã gốc nguyên văn.
 * - map có mã: Name thật từ SysItem.
 * - map đã tải nhưng mã lạ: giữ mã + ghi chú chưa xác minh.
 * - rỗng/null: '—' (dot-1424, nhất quán ô rỗng cột không format).
 */
export function itemDictionaryLabel(
  value: unknown,
  names: ReadonlyMap<string, string> | null | undefined,
): string {
  const code = textOf(value);
  if (!code) return '—';
  if (!names) return code;
  // dot-1776: mã dòng dữ liệu khác hoa/thường với dictionary vẫn khớp
  // (khớp chính xác thắng trước), không ghi chưa xác minh oan.
  if (names.has(code)) return names.get(code)!;
  for (const [k, v] of names) {
    if (k.toLowerCase() === code.toLowerCase()) return v;
  }
  return `Mã ${code} (chưa xác minh ý nghĩa)`;
}

/** Nhãn cyfs theo dictionary cqfs đã tải (dot-1418). */
export function cyfsLabel(
  value: unknown,
  names: ReadonlyMap<string, string> | null | undefined,
): string {
  return itemDictionaryLabel(value, names);
}

/**
 * Parse response BFF GET /api/dictionary/* ở FE. Sai shape/ok=false ->
 * null để cột hiện mã gốc, không throw làm vỡ panel Pat.
 */
export function parseItemDictionaryResponse(json: unknown): Map<string, string> | null {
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
  return itemNameMap(items);
}

/** Parse response BFF GET /api/dictionary/cqfs ở FE (dot-1418). */
export function parseCqfsResponse(json: unknown): Map<string, string> | null {
  return parseItemDictionaryResponse(json);
}

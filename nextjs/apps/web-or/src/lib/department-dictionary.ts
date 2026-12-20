/**
 * dot-1623 (residual ks/DeptCode dot-1574/1586/1594/1606/1615 để lại
 * "chưa có danh mục khoa trong allowlist parity"): danh mục khoa THẬT đã
 * có sẵn qua BaseAPI `POST api/organize/GetsysDepartList`
 * (OrgServiceController -> SysDepartmentDmnService.GetList ->
 * Sys_Department, entity [SugarTable("Sys_Department")]; web-or đã gọi
 * getDepartList cho trang chủ/connection-status, web-base-web/hosp đã
 * probe live). Không cần allowlist parity OR.API mới, không backend mới.
 *
 * Namespace Code chắc chắn: ks = pat.DeptCode (OPApplyDmnService writer
 * ety.ks = pat.DeptCode), zy_brxxk.DeptCode join V_S_Sys_Department
 * e.Code cùng OrganizeId zt='1' (CIS EntryRegistrationDmnService /
 * InpatientPatientDmnService), mẫu phí mb.ks = d.code V_S_Sys_Department
 * (OR SysChargeItemDmnService). Nên ks/DeptCode join Sys_Department.Name
 * theo Code là đúng gốc.
 *
 * LỆCH VENDOR (probe web-base-web/hosp catalog.ts): GetList(keyword) bỏ
 * qua OrganizeId, trả TOÀN BỘ khoa zt='1' mọi org -> BFF PHẢI lọc chặt
 * organizeId thuộc org của session (không giữ dòng thiếu org, không
 * fallback org demo) trước khi trả {code, name}[] xuống browser.
 * Hiển thị như dictionary cqfs dot-1418: có tên -> Name thật; đã tải mà
 * mã lạ -> `Mã X (chưa xác minh ý nghĩa)`; chưa tải/lỗi (map null) ->
 * mã gốc nguyên văn; rỗng -> '—'. Payload/filter/key không đổi.
 */
import { itemDictionaryLabel, type CqfsItem } from './cyfs-dictionary';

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
 * Trích {code, name} từ GetsysDepartList, lọc chặt theo org session:
 * chỉ dòng organizeId khớp một org session (không phân biệt hoa/thường),
 * zt nếu có phải '1', Code/Name không rỗng, Code trùng giữ mục đầu.
 * Org session rỗng -> [] (không đoán org, không lộ khoa org khác).
 */
export function extractDepartmentItems(
  rows: unknown,
  sessionOrgIds: readonly (string | null | undefined)[],
): CqfsItem[] {
  const orgs = new Set(
    sessionOrgIds.map((o) => textOf(o).toLowerCase()).filter(Boolean),
  );
  if (!Array.isArray(rows) || orgs.size === 0) return [];
  const items: CqfsItem[] = [];
  const seen = new Set<string>();
  for (const raw of rows) {
    const rec = asRecord(raw);
    if (!rec) continue;
    const org = textOf(pick(rec, 'organizeId', 'OrganizeId')).toLowerCase();
    if (!org || !orgs.has(org)) continue;
    const zt = pick(rec, 'zt', 'Zt');
    // dot-1763: zt ''/toàn khoảng trắng là vắng mặt (backend GetList đã
    // lọc zt='1'), không phải ngừng dùng; zt có giá trị khác '1' vẫn bỏ.
    // dot-1797: bản sao sót của cyfs/menu dot-1768 — zt 'True'/true
    // (.NET bool) là hiệu lực, trước đây khoa bị bỏ khỏi dictionary.
    const ztCode = textOf(zt).toLowerCase();
    if (ztCode !== '' && ztCode !== '1' && ztCode !== 'true') continue;
    const code = textOf(pick(rec, 'code', 'Code'));
    const name = textOf(pick(rec, 'name', 'Name'));
    // dot-1776: mã khoa trùng khác hoa/thường là cùng khoa (lọc khoa
    // users.ts đã khớp không phân biệt hoa-thường).
    if (!code || !name || seen.has(code.toLowerCase())) continue;
    seen.add(code.toLowerCase());
    items.push({ code, name });
  }
  return items;
}

/** Map Code -> Name khoa từ mục đã trích (BFF trả về FE). */
export function departmentNameMap(
  items: readonly CqfsItem[] | null | undefined,
): Map<string, string> {
  const map = new Map<string, string>();
  const seen = new Set<string>();
  for (const item of items ?? []) {
    const code = textOf(item?.code);
    const name = textOf(item?.name);
    if (code && name && !seen.has(code.toLowerCase())) {
      seen.add(code.toLowerCase());
      map.set(code, name);
    }
  }
  return map;
}

/**
 * Parse response BFF GET /api/dictionary/department ở FE. Sai shape/
 * ok=false -> null để cột hiện mã khoa gốc, không throw vỡ panel.
 */
export function parseDepartmentResponse(json: unknown): Map<string, string> | null {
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
  return departmentNameMap(items);
}

/** Nhãn cột ks/DeptCode theo map khoa đã tải (mẫu itemDictionaryLabel). */
export function departmentNameLabel(
  value: unknown,
  names: ReadonlyMap<string, string> | null | undefined,
): string {
  return itemDictionaryLabel(value, names);
}

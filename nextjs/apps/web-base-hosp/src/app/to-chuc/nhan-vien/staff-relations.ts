/**
 * dot-2402 (A205/A206/A209/A214/A218/A219/A220/A221): quan hệ nhân
 * viên — Vị trí / Khu bệnh / Phòng khám, đối chiếu Web MVC gốc
 * StaffController + Views/Staff/{Index,Duties,WardInfo,ConsultInfo}:
 * - Index 3 nút btn_dutys/btn_wards/btn_consult: phải chọn 1 dòng
 *   nhân viên (chưa chọn -> "Vui lòng chọn một bản ghi"), mở modal
 *   Duties/WardInfo/ConsultInfo?keyValue=Id; consult kèm
 *   ksCode=DepartmentCode của dòng đã chọn.
 * - Duties: treeview checkbox /Duty/GetDutyList {staffId=keyValue}
 *   (Node id=Duty.Id, text=Name, value=Code,
 *   checkstate=Count Sys_StaffDuty), submit
 *   /Staff/UpdateStaffDuty?keyValue {dutyList: csv id}.
 * - WardInfo: /Staff/GetWardInfo {staffId} (Node id=value=bqCode,
 *   text=bqmc, checkstate=Count Sys_StaffWard; nhân viên không tồn
 *   tại/OrganizeId rỗng -> []), submit UpdateStaffWard
 *   {wardList: csv bqCode} — rỗng = xóa hết liên kết
 *   (SysStaffDmnService.UpdateStaffWard lọc rỗng/trùng, xóa cũ thừa).
 * - ConsultInfo: /Staff/GetConsultInfo {staffId, ksCode} (phòng khám
 *   hiệu lực của khoa nhân viên, Node id=value=zsCode, text=zsmc,
 *   checkstate=Count Sys_StaffConsult), submit UpdateStaffConsult
 *   {zsCode: csv} — service gốc xóa dòng cũ zt=1 đầu tiên rồi chèn 1
 *   dòng zsCode=csv (giữ nguyên semantics, không tự chuẩn hóa).
 * - Lưới gốc có DDL cơ sở (_OrganizeIdDDLToolbarSearchView ->
 *   Organize/GetChildTreeSelectJson, cây con của org quyền; admin
 *   = Top_OrganizeId) và GetGridJson lọc theo OrganizeId đã chọn
 *   (dot-2412): panel chọn cơ sở tương tự, BFF chỉ cho
 *   Staff_GetGridJson đọc org thuộc cây con của org phiên.
 * HOSP.API BaseController Duty_GetDutyList + Staff_GetWardInfo/
 * UpdateStaffWard/GetConsultInfo/UpdateStaffConsult/UpdateStaffDuty
 * và allowlist BFF /api/base đã có; file này là logic thuần + gọi BFF
 * cho UI nhan-vien, test mock fetch/fixture, ghi chỉ khi người dùng
 * bấm lưu trên form.
 */

import { isConsistentPagedCounts } from '@/lib/pagination';

export type RelationKind = 'duty' | 'ward' | 'consult';

export interface RelationSpec {
  kind: RelationKind;
  title: string;
  readAction: string;
  writeAction: string;
  listField: 'dutyList' | 'wardList' | 'zsCode';
  /** ward/consult Node gốc id=value=mã; duty id=Duty.Id, value=Code. */
  valueEqualsId: boolean;
  clearText: string;
}

export const RELATION_SPECS: Record<RelationKind, RelationSpec> = {
  duty: {
    kind: 'duty',
    title: 'Vị trí nhân viên',
    readAction: 'Duty_GetDutyList',
    writeAction: 'Staff_UpdateStaffDuty',
    listField: 'dutyList',
    valueEqualsId: false,
    clearText: 'Bỏ chọn hết sẽ xóa toàn bộ vị trí của nhân viên này. Tiếp tục lưu?',
  },
  ward: {
    kind: 'ward',
    title: 'Thông tin khu bệnh',
    readAction: 'Staff_GetWardInfo',
    writeAction: 'Staff_UpdateStaffWard',
    listField: 'wardList',
    valueEqualsId: true,
    clearText:
      'Bỏ chọn hết sẽ xóa toàn bộ liên kết khu bệnh của nhân viên này. Tiếp tục lưu?',
  },
  consult: {
    kind: 'consult',
    title: 'Thông tin phòng khám',
    readAction: 'Staff_GetConsultInfo',
    writeAction: 'Staff_UpdateStaffConsult',
    listField: 'zsCode',
    valueEqualsId: true,
    clearText:
      'Bỏ chọn hết sẽ xóa liên kết phòng khám của nhân viên này. Tiếp tục lưu?',
  },
};

export interface StaffOption {
  id: string;
  gh: string;
  name: string;
  departmentCode: string;
  departmentName: string;
}

export interface RelationOption {
  /** Mã gửi đi khi lưu: Duty.Id / bqCode / zsCode như getCheckedNodes gốc. */
  code: string;
  name: string;
  /** Mã phụ hiển thị (Code của vị trí); ward/consult rỗng vì id=value. */
  sub: string;
}

export interface RelationSelection {
  options: RelationOption[];
  selected: string[];
}

/** Fetch tối thiểu để test mock; component truyền fetch thật của browser. */
export type StaffRelationsFetch = (
  input: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  },
) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

const MALFORMED = 'Dữ liệu nhân viên trả về không đúng định dạng, chưa thể hiển thị/lưu';
const NO_STAFF = 'Vui lòng chọn một bản ghi';

/** identity từ dữ liệu gốc: chỉ chuỗi (trim) / số hữu hạn, còn lại ''. */
function identityText(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/** checkstate gốc là int Count: chỉ số nguyên >=0 / chuỗi nguyên mới hợp lệ. */
function checkstateCount(v: unknown): number | null {
  if (typeof v === 'number') {
    return Number.isInteger(v) && v >= 0 ? v : null;
  }
  if (typeof v === 'string' && /^\d+$/.test(v.trim())) {
    return Number(v.trim());
  }
  return null;
}

/**
 * Rows Node của 3 modal gốc -> option checkbox + tập đang liên kết.
 * Fail-closed: data không phải mảng, dòng thiếu mã/tên, checkstate
 * hỏng, hoặc ward/consult value lệch id (gốc id=value=bqCode/zsCode)
 * đều ném lỗi thay vì hiện rỗng/thiếu giả — lưu từ trạng thái thiếu
 * sẽ xóa liên kết thật. Duty value=Code khác id=Duty.Id nên giữ làm
 * mã phụ hiển thị, mã gửi đi vẫn là id như getCheckedNodes gốc.
 * Trùng mã gộp 1 option (giữ tên đầu), selected OR checkstate.
 * Mảng rỗng hợp lệ như gốc (nhân viên sai / chưa có dữ liệu hiệu
 * lực -> []), UI khóa nút lưu riêng vì không phân biệt được.
 */
export function selectionFromRows(
  data: unknown,
  kind: RelationKind,
): RelationSelection {
  const spec = RELATION_SPECS[kind];
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const options: RelationOption[] = [];
  const seen = new Set<string>();
  const checked = new Set<string>();
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error(MALFORMED);
    }
    const r = row as Record<string, unknown>;
    const code = identityText(r.id);
    const name = identityText(r.text);
    const count = checkstateCount(r.checkstate);
    if (!code || !name || count === null) throw new Error(MALFORMED);
    const value = identityText(r.value);
    if (spec.valueEqualsId && value && value !== code) {
      throw new Error(MALFORMED);
    }
    if (count > 0) checked.add(code);
    if (!seen.has(code)) {
      seen.add(code);
      options.push({
        code,
        name,
        sub: !spec.valueEqualsId && value && value !== code ? value : '',
      });
    }
  }
  return {
    options,
    selected: options.filter((o) => checked.has(o.code)).map((o) => o.code),
  };
}

/**
 * Paged Staff_GetGridJson {rows,total,page,records} -> option chọn
 * nhân viên. Đúng spec HOSP.API Paged() / Pagination gốc
 * (dot-2408, verify386): records = tổng số bản ghi, total = tổng
 * số trang (ceil(records/rows)), records=0 <=> total=0 — demo 14
 * nhân viên rows=500 trả total=1, records=14, đọc total như tổng
 * bản ghi sẽ ném MALFORMED và khóa select rỗng. Cùng kiểm tra
 * BasePagedSchema (lib/base-api): records/total nguyên an toàn
 * >= 0, page nguyên >= 1, records >= rows.length; thiếu/chuỗi/lẻ/
 * âm đều ném (chọn nhầm nhân viên sẽ ghi quan hệ sai người). Tên
 * trống hiện theo gh/Id như lưới gốc vẫn chọn được dòng đó. Trùng
 * Id giữ dòng đầu. Trả records (không phải total trang) để UI cảnh
 * báo danh sách bị cắt ở 500 dòng đầu.
 */
export function staffOptionsFromPaged(data: unknown): {
  options: StaffOption[];
  records: number;
} {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(MALFORMED);
  }
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.rows)) throw new Error(MALFORMED);
  // dot-2533 (review78 X-12): cùng bất biến total/records/page
  // với BasePagedSchema qua lib/pagination — total giả bị chặn.
  if (!isConsistentPagedCounts(d.rows.length, d.total, d.page, d.records)) {
    throw new Error(MALFORMED);
  }
  const records = d.records as number; // đã qua isConsistentPagedCounts
  const options: StaffOption[] = [];
  const seen = new Set<string>();
  for (const row of d.rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error(MALFORMED);
    }
    const r = row as Record<string, unknown>;
    const id = identityText(r.Id);
    if (!id) throw new Error(MALFORMED);
    if (seen.has(id)) continue;
    seen.add(id);
    const gh = identityText(r.gh);
    options.push({
      id,
      gh,
      name: identityText(r.Name) || gh || id,
      departmentCode: identityText(r.DepartmentCode),
      departmentName: identityText(r.DepartmentName),
    });
  }
  return { options, records };
}

/**
 * csv như String(getCheckedNodes()) gốc: quét theo thứ tự hiển thị
 * (option), bỏ mã lạ/trùng; rỗng = '' (xóa hết liên kết).
 */
export function csvForSelection(
  options: RelationOption[],
  selected: Iterable<string>,
): string {
  const picked = new Set<string>();
  for (const raw of selected) {
    const code = raw.trim();
    if (code) picked.add(code);
  }
  return options
    .filter((o) => picked.has(o.code))
    .map((o) => o.code)
    .join(',');
}

/** Bỏ hết liên kết đang có là ghi xóa toàn bộ — hỏi xác nhận trước khi lưu. */
export function needsClearConfirm(
  initial: string[],
  selected: string[],
): boolean {
  return initial.length > 0 && selected.length === 0;
}

async function bffData(
  fetchFn: StaffRelationsFetch,
  input: string,
  init?: Parameters<StaffRelationsFetch>[1],
): Promise<unknown> {
  const res = await fetchFn(input, init);
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: unknown;
    error?: unknown;
  } | null;
  if (!res.ok || json?.ok !== true) {
    throw new Error(
      typeof json?.error === 'string' && json.error.trim()
        ? json.error.trim()
        : `Lỗi ${res.status}`,
    );
  }
  return json.data;
}

export interface OrganizeOption {
  id: string;
  name: string;
  /** '' = gốc cây (org quyền của phiên, mặc định DDL gốc). */
  parentId: string;
}

/**
 * Node Organize_GetChildTreeSelectJson {id,text,parentId} -> option
 * chọn cơ sở như DDL gốc Staff/Index. Gốc cây parentId null (API
 * đặt null cho node org quyền), node con parentId = Id cha.
 * Fail-closed: không mảng, dòng thiếu id/text, parentId không
 * chuỗi/null đều ném — hiện thiếu cơ sở giả sẽ giấu nhân viên của
 * cơ sở bị thiếu. Trùng Id giữ dòng đầu. Mảng rỗng hợp lệ (org
 * quyền không còn hiệu lực) — UI giữ phạm vi phiên.
 */
export function organizeOptionsFromRows(data: unknown): OrganizeOption[] {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const options: OrganizeOption[] = [];
  const seen = new Set<string>();
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error(MALFORMED);
    }
    const r = row as Record<string, unknown>;
    const id = identityText(r.id);
    const name = identityText(r.text);
    if (!id || !name) throw new Error(MALFORMED);
    if (r.parentId != null && typeof r.parentId !== 'string') {
      throw new Error(MALFORMED);
    }
    if (seen.has(id)) continue;
    seen.add(id);
    options.push({ id, name, parentId: identityText(r.parentId) });
  }
  return options;
}

/** Mặc định DDL gốc: gốc cây (org quyền); không có gốc -> dòng đầu. */
export function defaultOrganizeId(options: OrganizeOption[]): string {
  return (options.find((o) => !o.parentId) ?? options[0])?.id ?? '';
}

export async function fetchOrganizeOptions(
  fetchFn: StaffRelationsFetch,
): Promise<OrganizeOption[]> {
  const data = await bffData(
    fetchFn,
    '/api/base?action=Organize_GetChildTreeSelectJson',
    { headers: { accept: 'application/json' } },
  );
  return organizeOptionsFromRows(data);
}

export async function fetchStaffOptions(
  fetchFn: StaffRelationsFetch,
  keyword = '',
  organizeId = '',
): Promise<{ options: StaffOption[]; records: number }> {
  const qs = new URLSearchParams({
    action: 'Staff_GetGridJson',
    page: '1',
    rows: '500',
  });
  const kw = keyword.trim();
  if (kw) qs.set('keyword', kw);
  // Cơ sở đã chọn ở DDL như OrganizeId gốc; BFF validate thuộc cây
  // con của org phiên rồi mới đổi envelope (marker scopeOrganizeId
  // không lên upstream, client không khai thẳng OrganizeId).
  const org = organizeId.trim();
  if (org) qs.set('scopeOrganizeId', org);
  const data = await bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  return staffOptionsFromPaged(data);
}

export async function fetchRelation(
  fetchFn: StaffRelationsFetch,
  kind: RelationKind,
  staff: { id: string; departmentCode: string },
): Promise<RelationSelection> {
  const id = staff.id.trim();
  if (!id) throw new Error(NO_STAFF);
  const qs = new URLSearchParams({
    action: RELATION_SPECS[kind].readAction,
    staffId: id,
  });
  // btn_consult gốc truyền ksCode=DepartmentCode của dòng nhân viên;
  // duty/ward không có tham số này.
  if (kind === 'consult') qs.set('ksCode', staff.departmentCode.trim());
  const data = await bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  return selectionFromRows(data, kind);
}

/**
 * Lưu quan hệ đúng payload gốc: keyValue=Id nhân viên, field theo
 * modal (dutyList/wardList/zsCode) = csv đã chọn ('' = xóa hết).
 * Chỉ gọi khi người dùng bấm lưu trên form đã nạp thành công; trả
 * csv đã gửi để UI đối chiếu.
 */
export async function saveRelation(
  fetchFn: StaffRelationsFetch,
  kind: RelationKind,
  staffId: string,
  options: RelationOption[],
  selected: Iterable<string>,
): Promise<string> {
  const id = staffId.trim();
  if (!id) throw new Error(NO_STAFF);
  const spec = RELATION_SPECS[kind];
  const csv = csvForSelection(options, selected);
  await bffData(fetchFn, '/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      action: spec.writeAction,
      keyValue: id,
      [spec.listField]: csv,
    }),
  });
  return csv;
}

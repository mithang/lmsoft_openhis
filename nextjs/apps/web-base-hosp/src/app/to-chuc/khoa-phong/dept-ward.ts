/**
 * dot-2392 (A058/A060/A062): quan hệ khoa–khu bệnh, đối chiếu Web MVC gốc
 * DepartmentController + Views/Department/{Index,WardInfo}.cshtml:
 * - Index btn_wards: phải chọn 1 dòng khoa (chưa chọn -> "Vui lòng chọn
 *   một bản ghi"), mở modal "Thông tin khu bệnh" WardInfo?keyValue=Id.
 * - WardInfo: treeview checkbox nạp GetWardInfo {departmentId=keyValue};
 *   Node gốc id=value=bqCode, text=bqmc, checkstate=Count quan hệ
 *   Sys_DepartmentWardRelation của khoa (khoa không tồn tại / OrganizeId
 *   rỗng -> []), submit UpdateDeptWard?keyValue=Id với
 *   wardList=String(getCheckedNodes()) — csv bqCode, rỗng = xóa hết
 *   liên kết (UpdateDepartmentWard lọc rỗng/trùng, xóa quan hệ cũ thừa).
 * HOSP.API BaseController Department_GetWardInfo/UpdateDeptWard và
 * allowlist BFF /api/base đã có từ trước; file này là logic thuần +
 * gọi BFF cho UI khoa-phong, test mock fetch/fixture, ghi chỉ khi
 * người dùng bấm lưu trên form.
 */

export interface WardOption {
  code: string;
  name: string;
}

export interface DeptOption {
  id: string;
  name: string;
}

export interface DeptWardSelection {
  options: WardOption[];
  selected: string[];
}

/** Fetch tối thiểu để test mock; component truyền fetch thật của browser. */
export type DeptWardFetch = (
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

const MALFORMED = 'Dữ liệu khu bệnh trả về không đúng định dạng, chưa thể hiển thị/lưu';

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
 * Rows GetWardInfo -> option checkbox + tập đang liên kết.
 * Fail-closed: data không phải mảng, dòng thiếu mã/tên, checkstate hỏng
 * hoặc value lệch id (gốc id=value=bqCode) đều ném lỗi thay vì hiện
 * rỗng/thiếu giả — lưu từ trạng thái thiếu sẽ xóa liên kết thật.
 * Trùng mã gộp 1 option (giữ tên đầu), selected OR checkstate mọi dòng.
 * Mảng rỗng là hợp lệ như gốc (khoa sai / tổ chức chưa có khu -> []),
 * UI khóa nút lưu riêng vì không phân biệt được 2 trường hợp đó.
 */
export function wardSelectionFromRows(data: unknown): DeptWardSelection {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const options: WardOption[] = [];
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
    if (r.value !== undefined && r.value !== null && identityText(r.value) !== code) {
      throw new Error(MALFORMED);
    }
    if (count > 0) checked.add(code);
    if (!seen.has(code)) {
      seen.add(code);
      options.push({ code, name });
    }
  }
  return {
    options,
    selected: options.filter((o) => checked.has(o.code)).map((o) => o.code),
  };
}

/**
 * Rows Department_GetTreeSelectJson {treeidFieldName=Id} -> option chọn
 * khoa (id=Id, text=Name như Node backend). Thiếu tên vẫn giữ dòng theo
 * Id (lưới gốc vẫn chọn được dòng tên trống); thiếu Id / data hỏng thì
 * ném. Trùng Id giữ dòng đầu.
 */
export function deptOptionsFromRows(data: unknown): DeptOption[] {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const out: DeptOption[] = [];
  const seen = new Set<string>();
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error(MALFORMED);
    }
    const r = row as Record<string, unknown>;
    const id = identityText(r.id);
    if (!id) throw new Error(MALFORMED);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ id, name: identityText(r.text) || id });
  }
  return out;
}

/**
 * wardList csv như String(getCheckedNodes()) gốc: quét theo thứ tự
 * hiển thị (option), bỏ mã lạ/trùng; rỗng = '' (xóa hết liên kết).
 */
export function wardListCsv(
  options: WardOption[],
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
  fetchFn: DeptWardFetch,
  input: string,
  init?: Parameters<DeptWardFetch>[1],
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

export async function fetchDepartments(
  fetchFn: DeptWardFetch,
): Promise<DeptOption[]> {
  const qs = new URLSearchParams({
    action: 'Department_GetTreeSelectJson',
    treeidFieldName: 'Id',
  });
  const data = await bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  return deptOptionsFromRows(data);
}

export async function fetchDeptWards(
  fetchFn: DeptWardFetch,
  departmentId: string,
): Promise<DeptWardSelection> {
  const id = departmentId.trim();
  if (!id) throw new Error('Vui lòng chọn một bản ghi');
  const qs = new URLSearchParams({
    action: 'Department_GetWardInfo',
    departmentId: id,
  });
  const data = await bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  return wardSelectionFromRows(data);
}

/**
 * Lưu quan hệ khoa–khu đúng payload gốc: keyValue=Id khoa,
 * wardList=csv bqCode đã chọn ('' = xóa hết). Chỉ gọi khi người dùng
 * bấm lưu trên form đã nạp thành công; trả csv đã gửi để UI đối chiếu.
 */
export async function saveDeptWards(
  fetchFn: DeptWardFetch,
  departmentId: string,
  options: WardOption[],
  selected: Iterable<string>,
): Promise<string> {
  const id = departmentId.trim();
  if (!id) throw new Error('Vui lòng chọn một bản ghi');
  const wardList = wardListCsv(options, selected);
  await bffData(fetchFn, '/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      action: 'Department_UpdateDeptWard',
      keyValue: id,
      wardList,
    }),
  });
  return wardList;
}

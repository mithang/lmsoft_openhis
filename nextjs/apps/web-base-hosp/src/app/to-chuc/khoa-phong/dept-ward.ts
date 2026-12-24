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
 * dot-2425 (review vòng 25): dropdown khoa nạp từ GetTreeGridJson
 * như lưới gốc (gồm khoa zt='0', nhãn kèm mã) thay GetTreeSelectJson
 * chỉ khoa hiệu lực — xem deptOptionsFromRows.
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

/** checkstate gốc là int Count: dot-2511 typed read chỉ số nguyên >=0. */
function checkstateCount(v: unknown): number | null {
  if (typeof v === 'number') {
    return Number.isInteger(v) && v >= 0 ? v : null;
  }
  return null;
}

/**
 * dot-2511 review71 slice2: field Node gốc (BaseController.Node)
 * — field lạ/audit trong row là lệch runtime thật, cờ cây nếu có
 * phải đúng cố định gốc (parentId/img/Ex1/Code/Ex3=null,
 * isexpand/complete/showcheck=true, hasChildren=false); fixture
 * cũ thiếu img/Ex1/Code/Ex3 vẫn qua, BFF typed strict đủ 12.
 */
const WARD_NODE_KEYS = new Set([
  'id',
  'text',
  'value',
  'parentId',
  'isexpand',
  'complete',
  'showcheck',
  'checkstate',
  'hasChildren',
  'img',
  'Ex1',
  'Code',
  'Ex3',
]);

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
    if (Object.keys(r).some((k) => !WARD_NODE_KEYS.has(k))) {
      throw new Error(MALFORMED);
    }
    // dot-2511: id/text/value gốc đều chuỗi (bqCode/bqmc/bqCode),
    // số/null ép chuỗi lặng lẽ trước đây che lệch runtime.
    const code = typeof r.id === 'string' ? r.id.trim() : '';
    const name = typeof r.text === 'string' ? r.text.trim() : '';
    const count = checkstateCount(r.checkstate);
    // dot-2478: mã chứa dấu phẩy sẽ vỡ csv wardList gốc thành 2 mã
    // lạ khi lưu (String(getCheckedNodes())) — fail-closed.
    if (!code || code.includes(',') || !name || count === null) {
      throw new Error(MALFORMED);
    }
    if (
      r.value !== undefined &&
      r.value !== null &&
      (typeof r.value !== 'string' || r.value.trim() !== code)
    ) {
      throw new Error(MALFORMED);
    }
    for (const key of ['parentId', 'img', 'Ex1', 'Code', 'Ex3'] as const) {
      if (r[key] !== undefined && r[key] !== null) throw new Error(MALFORMED);
    }
    for (const key of ['isexpand', 'complete', 'showcheck'] as const) {
      if (r[key] !== undefined && r[key] !== true) throw new Error(MALFORMED);
    }
    if (r.hasChildren !== undefined && r.hasChildren !== false) {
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
 * dot-2425 (review vòng 25): option chọn khoa từ đúng nguồn lưới gốc
 * Department/Index — GetTreeGridJson (GetListByOrg, KHÔNG lọc zt) nên
 * khoa ngừng hiệu lực vẫn chọn được như btn_wards gốc; nguồn cũ
 * GetTreeSelectJson (GetValidListByOrg, chỉ zt='1', Node id/text)
 * làm khoa zt='0' biến mất khỏi dropdown và khoa trùng tên không
 * phân biệt được mã. BFF kind 'paged' trả {rows,total,page,records},
 * dòng TreeRow mang entity Id/Name/Code/zt (+ id thường). Nhãn kèm
 * mã như cột Mã lưới gốc, zt khác '1' ghi rõ ngừng hiệu lực. Thiếu
 * tên vẫn giữ dòng theo Id (lưới gốc vẫn chọn được dòng tên trống);
 * data hỏng / records lệch rows (thiếu lặng) / thiếu Id thì ném.
 * Trùng Id giữ dòng đầu.
 */
export function deptOptionsFromRows(data: unknown): DeptOption[] {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(MALFORMED);
  }
  const paged = data as Record<string, unknown>;
  if (!Array.isArray(paged.rows)) throw new Error(MALFORMED);
  const records = paged.records;
  if (
    typeof records !== 'number' ||
    !Number.isSafeInteger(records) ||
    records < 0 ||
    records !== paged.rows.length
  ) {
    throw new Error(MALFORMED);
  }
  const out: DeptOption[] = [];
  const seen = new Set<string>();
  for (const row of paged.rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error(MALFORMED);
    }
    const r = row as Record<string, unknown>;
    const id = identityText(r.Id) || identityText(r.id);
    if (!id) throw new Error(MALFORMED);
    if (seen.has(id)) continue;
    seen.add(id);
    const label = identityText(r.Name) || id;
    const code = identityText(r.Code);
    // dot-2478: chỉ khẳng định ngừng hiệu lực khi zt có mặt và khác
    // '1'; zt vắng/rỗng là chưa biết, không gán nhãn sai cho khoa.
    const zt = identityText(r.zt);
    const inactive = zt !== '' && zt !== '1';
    out.push({
      id,
      name:
        `${label}${code ? ` (${code})` : ''}` +
        (inactive ? ' — ngừng hiệu lực' : ''),
    });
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
  const out: string[] = [];
  for (const option of options) {
    if (picked.has(option.code) && !out.includes(option.code)) {
      out.push(option.code);
    }
  }
  return out.join(',');
}

/**
 * Bỏ hết liên kết đang có là ghi xóa toàn bộ — hỏi xác nhận trước
 * khi lưu. dot-2478: xét csv hiệu lực sẽ gửi (wardListCsv lọc mã
 * lạ/trắng theo option) chứ không đếm selected thô — mã lạ còn sót
 * trong selected không che được việc lưu '' xóa toàn bộ. Không có
 * options thì xét mã selected không trắng.
 */
export function needsClearConfirm(
  initial: string[],
  selected: string[],
  options?: WardOption[],
): boolean {
  const hadRelation = initial.some((code) => code.trim() !== '');
  if (!hadRelation) return false;
  return options
    ? wardListCsv(options, selected) === ''
    : selected.every((code) => code.trim() === '');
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
  // dot-2425: nguồn lưới gốc GetTreeGridJson (mọi khoa của tổ chức,
  // kể cả zt='0'), không phải GetTreeSelectJson chỉ khoa hiệu lực.
  const qs = new URLSearchParams({
    action: 'Department_GetTreeGridJson',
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

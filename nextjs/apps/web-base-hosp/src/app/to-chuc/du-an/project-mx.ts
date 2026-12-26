/**
 * dot-2404 (review vòng 11, cụm Project A150/A151/A152/A158/A160):
 * chi tiết gói mẫu (Mx) của dự án/khoa mục, đối chiếu Web MVC gốc
 * ProjectController (Controllers/Sys/ProjectController.cs) +
 * SysItemsDetailRepo + HOSP.API BaseController.Sys2 Project_*:
 * - TreeViewdata: Node id=value=kmdm, text="kmdm_kmmc",
 *   parentId=sjkmdm, Ex1 "p" gốc (sjkmdm rỗng) / "c" con.
 * - getsjdm (A160): dự án gốc sjkmdm null/rỗng -> [{Id, Name}].
 * - getmlbykmdm: ProjectZbVO của đúng 1 kmdm (xmlx/gmlbz/sl/zt).
 * - GetProjectMx (A150): sys_kmglmx zt=1 theo kmdm (ProjectMxVO:
 *   kmdm/xmdm/CreatorCode/CreateTime/zt; Organizeld/LastModierCode
 *   trong VO lệch tên cột SQL nên không dùng).
 * - GetXmandYp (A151): ứng viên chưa nằm trong bất kỳ Mx zt=1 nào
 *   (repo loại trừ toàn cục, không chỉ dự án này); xmlx=1 ->
 *   xt_sfxm hạng mục phí, xmlx=2 -> xt_yp thuốc, khác/null -> hợp
 *   cả hai; xmdm lưu vào Mx = sfxmid/ypId của ứng viên.
 * - InsertProjectMx (A152): insert sys_kmglmx {kmdm, xmdm, zt=1}.
 * - deleteMl (A158): còn mục con sjkmdm=kmdm -> lỗi gốc; không còn
 *   -> xóa sys_kmglzb theo kmdm + tổ chức session.
 * - UpdateProjectMx (A157, xóa Mx zt=0): dot-2404 chưa mở vì SQL
 *   repo gốc UpdateMx lặp "where xmdm=@xmdm and xmdm=@xmdm"
 *   (@kmdm không dùng) xóa theo xmdm trên mọi dự án của tổ chức.
 *   dot-2520 (review vòng 74) mở nút "Xóa khỏi gói" từng dòng sau
 *   khi backend dot-2406 sửa UpdateMx lọc kmdm+xmdm+OrganizeId,
 *   set zt=0 + audit server. Residual: bản sửa chưa deploy
 *   runtime 5333 (parent-only) + bảng vendor sys_kmglzb/
 *   sys_kmglmx vắng demo DB — A157 giữ PARTIAL tới live-check.
 * Allowlist BFF /api/base đã có đủ các action trên; file này là
 * logic thuần + gọi BFF, ghi chỉ khi người dùng bấm thêm/xóa
 * trên panel.
 * dot-2584 review95 slice3 (A153/A154/A155/A157): text nullable
 * gốc (sjkmdm/parentId/CreatorCode/CreateTime) bool/object/array
 * từng bị nuốt thành '' — sjkmdm hỏng giả "dự án gốc", audit
 * hỏng giả "—"; nay hỏng ném MALFORMED, null/thiếu giữ rỗng.
 * updateProjectMx ép xmdm id nguyên dương + chuẩn hoá trước khi
 * gọi BFF như validator server, không gửi POST chắc chắn 400.
 * dot-2586 review96 slice2 (A423 Project/Index + A424
 * Project/Form kế thừa — gốc không .cshtml nào): Ex1 p/c lệch
 * parentId từng qua làm isRoot/lọc gốc sai, roots trùng kmdm
 * khác tên giữ dòng đầu, insertProjectMx chưa ép xmdm như
 * update, candidates sfxmcode/sfxmCode lệch chọn lặng dạng
 * đầu; nay cả bốn fail-closed/chuẩn hoá trước BFF.
 * dot-2625 review109 slice2 (A157 đóng trọn phía Next): mxFromRows
 * chuẩn hoá xmdm id nguyên dương int32 fail-closed ("005"/"+5"
 * gộp một dòng, "abc" hỏng) để loại ứng viên trùng + nút xóa
 * không chắc chắn lỗi; mxWriteReflected verify-after-write —
 * reload còn dòng thì UI báo lỗi trung thực thay "Xóa thành
 * công!" vô điều kiện. Residual ngoài Next: bảng vendor
 * sys_kmglzb/sys_kmglmx vắng demo DB + backend chưa deploy
 * runtime 5333 (parent-only) nên live ghi chưa chứng minh.
 */

export interface ProjectNode {
  kmdm: string;
  name: string;
  parentId: string;
  isRoot: boolean;
}

export interface ProjectRoot {
  kmdm: string;
  name: string;
}

export interface ProjectDetail {
  kmdm: string;
  kmmc: string;
  sjkmdm: string;
  xmlx: number | null;
  gmlbz: number | null;
  sl: number | null;
  zt: number | null;
}

export interface ProjectMxRow {
  xmdm: string;
  creatorCode: string;
  createTime: string;
  /** Số dòng Mx zt=1 trùng xmdm (gốc không chặn trùng khi insert thẳng). */
  count: number;
}

export interface ProjectCandidate {
  /** Mã lưu vào Mx: sfxmid (xmlx=1) / ypId (xmlx=2) như repo gốc. */
  xmdm: string;
  code: string;
  name: string;
}

export interface ProjectCatalog {
  projects: ProjectNode[];
  roots: ProjectRoot[];
}

export interface ProjectMxData {
  detail: ProjectDetail;
  mx: ProjectMxRow[];
  candidates: ProjectCandidate[];
}

/** Fetch tối thiểu để test mock; component truyền fetch thật của browser. */
export type ProjectMxFetch = (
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

const MALFORMED = 'Dữ liệu dự án/gói mẫu trả về không đúng định dạng, chưa thể hiển thị/lưu';
const NO_PROJECT = 'Vui lòng chọn một dự án/gói mẫu';

function identityText(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/** Text nullable VO gốc: null/thiếu -> '', string/số hữu hạn ->
 *  text, bool/object/array là dòng hỏng -> ném (dot-2584). */
function nullableText(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  throw new Error(MALFORMED);
}

function rowRecord(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error(MALFORMED);
  return v as Record<string, unknown>;
}

function rowsArray(data: unknown): Record<string, unknown>[] {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  return data.map(rowRecord);
}

/** Số nguyên nullable của VO gốc (xmlx/gmlbz/zt): null/thiếu -> null,
 *  số nguyên / chuỗi nguyên -> số, còn lại hỏng. */
function nullableInt(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number' && Number.isInteger(v)) return v;
  if (typeof v === 'string' && /^-?\d+$/.test(v.trim())) return Number(v.trim());
  throw new Error(MALFORMED);
}

function nullableNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) {
    return Number(v);
  }
  throw new Error(MALFORMED);
}

/**
 * Node TreeViewdata -> danh sách dự án phẳng để chọn. Thuật toán gốc
 * có thể lặp dòng con; dedupe theo kmdm nhưng trùng kmdm khác
 * tên/cha là dữ liệu hỏng (chọn nhầm sẽ ghi Mx sai dự án) -> ném.
 * text gốc "kmdm_kmmc": chỉ cắt tiền tố khi khớp đúng kmdm.
 */
export function projectsFromTree(data: unknown): ProjectNode[] {
  const out: ProjectNode[] = [];
  const seen = new Map<string, ProjectNode>();
  for (const r of rowsArray(data)) {
    const kmdm = identityText(r.id);
    const value = identityText(r.value);
    const text = identityText(r.text);
    if (!kmdm || !text || (value && value !== kmdm)) throw new Error(MALFORMED);
    const ex1 = nullableText(r.Ex1);
    if (ex1 && ex1 !== 'p' && ex1 !== 'c') throw new Error(MALFORMED);
    const parentId = nullableText(r.parentId);
    // dot-2586: producer gốc p=sjkmdm rỗng (parentId null),
    // c=con có cha; lệch nhau là node hỏng, isRoot/lọc gốc sẽ sai.
    if ((ex1 === 'p' && parentId) || (ex1 === 'c' && !parentId)) {
      throw new Error(MALFORMED);
    }
    const name = text.startsWith(`${kmdm}_`) ? text.slice(kmdm.length + 1) : text;
    if (!name) throw new Error(MALFORMED);
    const node: ProjectNode = {
      kmdm,
      name,
      parentId,
      isRoot: !parentId,
    };
    const prev = seen.get(kmdm);
    if (prev) {
      if (prev.name !== node.name || prev.parentId !== node.parentId) {
        throw new Error(MALFORMED);
      }
      continue;
    }
    seen.set(kmdm, node);
    out.push(node);
  }
  return out;
}

/** getsjdm gốc: [{Id=kmdm, Name=kmmc}] dự án gốc. */
export function rootsFromSjdm(data: unknown): ProjectRoot[] {
  const out: ProjectRoot[] = [];
  const seen = new Map<string, string>();
  for (const r of rowsArray(data)) {
    const kmdm = identityText(r.Id);
    const name = identityText(r.Name);
    if (!kmdm || !name) throw new Error(MALFORMED);
    const prevName = seen.get(kmdm);
    if (prevName !== undefined) {
      if (prevName !== name) throw new Error(MALFORMED);
      continue;
    }
    seen.set(kmdm, name);
    out.push({ kmdm, name });
  }
  return out;
}

/** Lọc theo dự án gốc đã chọn: chính gốc + con trực tiếp (cây gốc
 *  chỉ dựng 2 cấp p/c); chưa chọn gốc -> tất cả. */
export function filterProjects(
  projects: ProjectNode[],
  rootKmdm: string,
): ProjectNode[] {
  const root = rootKmdm.trim();
  if (!root) return projects;
  return projects.filter((p) => p.kmdm === root || p.parentId === root);
}

/**
 * getmlbykmdm -> chi tiết đúng 1 dự án. 0 dòng = dự án không còn/
 * sai mã, >1 dòng = trùng kmdm mơ hồ xmlx — cả hai đều ném thay vì
 * đoán, vì xmlx quyết định nguồn ứng viên GetXmandYp.
 */
export function detailFromMlRows(data: unknown, kmdm: string): ProjectDetail {
  const code = kmdm.trim();
  if (!code) throw new Error(NO_PROJECT);
  const rows = rowsArray(data);
  if (rows.length !== 1) {
    throw new Error(
      rows.length === 0
        ? 'Không tìm thấy dự án/gói mẫu đã chọn, vui lòng tải lại danh sách'
        : MALFORMED,
    );
  }
  const r = rows[0];
  if (identityText(r.kmdm) !== code) throw new Error(MALFORMED);
  const kmmc = identityText(r.kmmc);
  if (!kmmc) throw new Error(MALFORMED);
  return {
    kmdm: code,
    kmmc,
    sjkmdm: nullableText(r.sjkmdm),
    xmlx: nullableInt(r.xmlx),
    gmlbz: nullableInt(r.gmlbz),
    sl: nullableNumber(r.sl),
    zt: nullableInt(r.zt),
  };
}

/**
 * GetProjectMx -> Mx hiệu lực của đúng dự án đã chọn. Repo lọc
 * zt=1 + kmdm; dòng lệch kmdm/zt khác 1 là hỏng -> ném (không hiện
 * chi tiết của dự án khác). Trùng xmdm gộp kèm count.
 */
export function mxFromRows(data: unknown, kmdm: string): ProjectMxRow[] {
  const code = kmdm.trim();
  if (!code) throw new Error(NO_PROJECT);
  const out: ProjectMxRow[] = [];
  const byXmdm = new Map<string, ProjectMxRow>();
  for (const r of rowsArray(data)) {
    if (identityText(r.kmdm) !== code) throw new Error(MALFORMED);
    if (nullableInt(r.zt) !== 1) throw new Error(MALFORMED);
    // dot-2625: xmdm gốc là id nguyên dương sfxmId/ypId; dạng
    // "005"/"+5" phải chuẩn hoá để gộp trùng + loại ứng viên,
    // dạng lạ là dòng hỏng (nút xóa sẽ chắc chắn 400).
    const rawXmdm = identityText(r.xmdm);
    if (
      !/^[+-]?\d+$/.test(rawXmdm) ||
      Number(rawXmdm) <= 0 ||
      Number(rawXmdm) > 2147483647
    ) {
      throw new Error(MALFORMED);
    }
    const xmdm = String(Number(rawXmdm));
    const prev = byXmdm.get(xmdm);
    if (prev) {
      prev.count += 1;
      continue;
    }
    const row: ProjectMxRow = {
      xmdm,
      creatorCode: nullableText(r.CreatorCode),
      createTime: nullableText(r.CreateTime),
      count: 1,
    };
    byXmdm.set(xmdm, row);
    out.push(row);
  }
  return out;
}

/**
 * GetXmandYp -> ứng viên thêm vào Mx. VO gốc XmandYp field thường
 * sfxmid/sfxmcode/sfxmmc (chấp nhận cả sfxmId/sfxmCode nếu serializer
 * đổi casing, hai dạng lệch nhau là hỏng). xmdm phải là id nguyên
 * dương như sfxmId/ypId. Ứng viên đã có trong Mx hiện tại bị loại
 * (repo đã loại toàn cục; còn sót là dữ liệu cũ/race — thêm nữa sẽ
 * trùng). Trùng id gộp dòng đầu.
 */
export function candidatesFromRows(
  data: unknown,
  existingXmdm: ReadonlySet<string>,
): ProjectCandidate[] {
  const out: ProjectCandidate[] = [];
  const seen = new Set<string>();
  for (const r of rowsArray(data)) {
    const idA = nullableInt(r.sfxmid);
    const idB = nullableInt(r.sfxmId);
    if (idA !== null && idB !== null && idA !== idB) throw new Error(MALFORMED);
    const id = idA ?? idB;
    if (id === null || id <= 0) throw new Error(MALFORMED);
    const codeA = identityText(r.sfxmcode);
    const codeB = identityText(r.sfxmCode);
    if (codeA && codeB && codeA !== codeB) throw new Error(MALFORMED);
    const code = codeA || codeB;
    const name = identityText(r.sfxmmc);
    if (!code || !name) throw new Error(MALFORMED);
    const xmdm = String(id);
    if (seen.has(xmdm) || existingXmdm.has(xmdm)) continue;
    seen.add(xmdm);
    out.push({ xmdm, code, name });
  }
  return out;
}

/** Nhãn nguồn ứng viên đúng switch xmlx trong repo GetXmandYp. */
export function xmlxLabel(xmlx: number | null): string {
  if (xmlx === 1) return 'hạng mục phí';
  if (xmlx === 2) return 'thuốc';
  return 'hạng mục phí và thuốc (cả hai nguồn)';
}

async function bffData(
  fetchFn: ProjectMxFetch,
  input: string,
  init?: Parameters<ProjectMxFetch>[1],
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

function bffGet(fetchFn: ProjectMxFetch, action: string, params: Record<string, string>) {
  const qs = new URLSearchParams({ action, ...params });
  return bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
}

/**
 * Danh mục chọn dự án: cây TreeViewdata + gốc GetSjdm. Gốc sjdm
 * phải xuất hiện trong cây (cùng bảng sys_kmglzb/tổ chức) — lệch
 * nhau là dữ liệu hỏng, ném thay vì lọc theo gốc không tồn tại.
 */
export async function fetchProjectCatalog(
  fetchFn: ProjectMxFetch,
): Promise<ProjectCatalog> {
  const [treeData, sjdmData] = await Promise.all([
    bffGet(fetchFn, 'Project_TreeViewdata', {}),
    bffGet(fetchFn, 'Project_GetSjdm', {}),
  ]);
  const projects = projectsFromTree(treeData);
  const roots = rootsFromSjdm(sjdmData);
  const codes = new Set(projects.map((p) => p.kmdm));
  if (roots.some((r) => !codes.has(r.kmdm))) throw new Error(MALFORMED);
  return { projects, roots };
}

/**
 * Chi tiết + Mx + ứng viên của 1 dự án. Đọc detail trước để lấy
 * xmlx thật rồi mới gọi GetXmandYp kèm xmlx tường minh (không để
 * repo tự tra lại theo kmdm — dự án vừa bị xóa sẽ làm repo gốc
 * NullReference khi xm null). xmlx null thì bỏ tham số, repo rơi
 * nhánh hợp cả hai nguồn như gốc; xmlx ngoài {1,2} (dữ liệu cũ
 * hỏng) BFF chặn 400 tường minh dot-2598 thay vì trộn phí+thuốc.
 */
export async function fetchProjectMx(
  fetchFn: ProjectMxFetch,
  kmdm: string,
): Promise<ProjectMxData> {
  const code = kmdm.trim();
  if (!code) throw new Error(NO_PROJECT);
  const detail = detailFromMlRows(
    await bffGet(fetchFn, 'Project_GetMlByKmdm', { kmdm: code }),
    code,
  );
  const candParams: Record<string, string> = { kmdm: code };
  if (detail.xmlx !== null) candParams.xmlx = String(detail.xmlx);
  const [mxData, candData] = await Promise.all([
    bffGet(fetchFn, 'Project_GetProjectMx', { kmdm: code }),
    bffGet(fetchFn, 'Project_GetXmandYp', candParams),
  ]);
  const mx = mxFromRows(mxData, code);
  const candidates = candidatesFromRows(
    candData,
    new Set(mx.map((m) => m.xmdm)),
  );
  return { detail, mx, candidates };
}

/** Thêm 1 ứng viên vào Mx đúng payload gốc {kmdm, xmdm}. */
export async function insertProjectMx(
  fetchFn: ProjectMxFetch,
  kmdm: string,
  xmdm: string,
): Promise<void> {
  const code = kmdm.trim();
  const item = xmdm.trim();
  if (!code) throw new Error(NO_PROJECT);
  // dot-2586: ép như updateProjectMx (dot-2584) + validator BFF,
  // không gửi POST xmdm lạ chắc chắn 400.
  if (!/^[+-]?\d+$/.test(item) || Number(item) <= 0 || Number(item) > 2147483647) {
    throw new Error('Vui lòng chọn một hạng mục/thuốc hợp lệ để thêm');
  }
  await bffData(fetchFn, '/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      action: 'Project_InsertProjectMx',
      kmdm: code,
      xmdm: String(Number(item)),
    }),
  });
}

/**
 * Xóa 1 chi tiết khỏi gói (UpdateProjectMx gốc, A157): server set
 * zt=0 cho mọi dòng trùng kmdm+xmdm của tổ chức session, đúng
 * payload gốc {kmdm, xmdm}, không gửi audit/identity.
 */
export async function updateProjectMx(
  fetchFn: ProjectMxFetch,
  kmdm: string,
  xmdm: string,
): Promise<void> {
  const code = kmdm.trim();
  const item = xmdm.trim();
  if (!code) throw new Error(NO_PROJECT);
  if (!/^[+-]?\d+$/.test(item) || Number(item) <= 0 || Number(item) > 2147483647) {
    throw new Error('Vui lòng chọn một hạng mục/thuốc hợp lệ để xóa khỏi gói');
  }
  await bffData(fetchFn, '/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      action: 'Project_UpdateProjectMx',
      kmdm: code,
      xmdm: String(Number(item)),
    }),
  });
}

/**
 * Verify-after-write (dot-2625, A157): sau reload, ghi chỉ được
 * báo thành công khi trạng thái Mx phản ánh đúng thao tác —
 * removed: xmdm không còn dòng hiệu lực; added: đã có dòng.
 * So theo dạng chuẩn hoá; xmdm lạ -> false (không khẳng định).
 */
export function mxWriteReflected(
  mx: readonly { xmdm: string }[],
  xmdm: string,
  mode: 'added' | 'removed',
): boolean {
  const item = xmdm.trim();
  if (!/^[+-]?\d+$/.test(item) || Number(item) <= 0 || Number(item) > 2147483647) {
    return false;
  }
  const canonical = String(Number(item));
  const present = mx.some(
    (m) => /^[+-]?\d+$/.test(m.xmdm.trim()) && String(Number(m.xmdm)) === canonical,
  );
  return mode === 'added' ? present : !present;
}

/** dot-2795 review143: verify-after-write xóa dự án — ack chưa
 * đủ, chỉ thành công khi kmdm biến mất khỏi catalog tải tươi. */
export function projectDeleteReflected(
  catalog: ProjectCatalog,
  kmdm: string,
): boolean {
  const code = kmdm.trim();
  if (!code) return false;
  return !catalog.projects.some((p) => p.kmdm === code);
}

/** Xóa dự án/mục (deleteMl gốc): còn mục con thì server trả lỗi gốc. */
export async function deleteProjectMl(
  fetchFn: ProjectMxFetch,
  kmdm: string,
): Promise<void> {
  const code = kmdm.trim();
  if (!code) throw new Error(NO_PROJECT);
  await bffData(fetchFn, '/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action: 'Project_DeleteMl', kmdm: code }),
  });
}

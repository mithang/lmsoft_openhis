/**
 * dot-2399 (review vòng 7, A045/A049/A050/A052 + A046/A048/A047/A051/A053):
 * phòng khám hệ thống (Consult), đối chiếu Web MVC gốc
 * ConsultController + Views/Consult/{Index,ExpertForm,NormalForm}.cshtml:
 * - Index: lưới trái khoa GetDeptList {keyValue: từ khóa Tên khoa/Mã khoa}
 *   cột Code/Name + thao tác theo dòng "Phòng khám chuyên gia" /
 *   "Phòng khám thường"; chọn dòng khoa nạp lưới phải
 *   GetConsultListByDept {ksCode} cột zsmc/CreateTime/CreatorCode/zt
 *   (zt="1" hiệu lực).
 * - ExpertForm (keyValue=ksCode): treeview checkbox
 *   GetExpertListByDept {ksCode} — Node id=value=gh, text=name,
 *   checkstate=Count trùng gh trong list chuyên gia (chức vụ zrys/fzrys
 *   thuộc khoa); submit CreateExpertConsult {expert: csv gh đã tick,
 *   ksCode}, xong reload lưới phòng khám.
 * - NormalForm (ksCode): InitConsultInfo {ksCode} nạp orgName/ksmc
 *   (disabled, orgId/ksCode ẩn), nhập zssl bắt buộc; submit
 *   CreateNormalConsult {ksCode, zssl}, xong reload lưới phòng khám.
 * dot-2586 review96 slice2 (A373 Consult/Form kế thừa — gốc
 * không có Form.cshtml, form thật ExpertForm/NormalForm): trùng
 * gh khác tên từng giữ tên đầu lặng lẽ (tick tạo phòng cho người
 * hiển thị sai tên), InitConsultInfo ksCode rỗng từng tự điền
 * khoa đang mở che dữ liệu lẫn; nay cả hai ném MALFORMED.
 * dot-2968 review169 slice3: checkstate gốc = Count(trùng gh
 * trong list), wdtree getCheckedNodes() chỉ lấy showcheck &&
 * checkstate==1 — chuyên gia duy nhất luôn tick sẵn khi mở
 * ExpertForm, trùng gh checkstate>=2 là half không tick. Next
 * trước đây bỏ qua checkstate (picked rỗng) lệch gốc; nay
 * expertSelectionFromRows khôi phục tick sẵn/half + fail-closed
 * showcheck=false/parentId/hasChildren/ChildNodes lạ, trùng gh
 * khác hoa/thường (cùng nhân viên SQL CI).
 * dot-2981 review170 slice5b: checkstate gốc luôn bằng
 * Count(trùng gh) trong cùng payload — trùng gh checkstate=1
 * từng vẫn tick sẵn (gốc half), dòng duy nhất checkstate>=2
 * thành half giả, trộn 1+2 picked thắng half; nay đối chiếu
 * checkstate == số dòng trùng gh từng dòng + Node cố định
 * isexpand/complete=true, img/Ex1/Code/Ex3=null, lệch ném
 * MALFORMED thay tick sai người.
 * dot-2588 review97 slice1 (A373): roomsFromRows chưa đối chiếu
 * ksCode khoa đang chọn/trùng zsId/xh âm quá int32/zt lạ, gh
 * chứa phẩy-khoảng trắng tách csv thành người khác khi tạo,
 * Code khoa khoảng trắng chắc chắn bị BFF chặn; nay ném
 * MALFORMED fail-closed như tiền lệ dot-2586.
 * HOSP.API BaseController Consult_* + allowlist BFF /api/base đã có từ
 * trước (CreateExpert rỗng -> Fail "Vui lòng chọn chuyên gia.",
 * CreateNormal zssl ngoài 0..200 -> Fail); file này là logic thuần +
 * gọi BFF cho UI tu-van, test mock fetch/fixture, ghi chỉ khi người
 * dùng bấm tạo trên form đã nạp thành công.
 */

export interface ConsultDept {
  code: string;
  name: string;
}

export interface ConsultRoom {
  zsId: string;
  zsCode: string;
  zsmc: string;
  ksCode: string;
  ys: string;
  xh: number | null;
  zt: string;
  createTime: string;
  creatorCode: string;
}

export interface ConsultExpert {
  gh: string;
  name: string;
}

export interface ConsultInitInfo {
  orgId: string;
  orgName: string;
  ksCode: string;
  ksmc: string;
}

/** Fetch tối thiểu để test mock; component truyền fetch thật của browser. */
export type ConsultFetch = (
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

const MALFORMED =
  'Dữ liệu phòng khám trả về không đúng định dạng, chưa thể hiển thị/tạo';

/** identity từ dữ liệu gốc: chỉ chuỗi (trim) / số hữu hạn, còn lại ''. */
function identityText(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/** Chuỗi hiển thị gốc (string C# có thể null): null/thiếu -> '', sai kiểu -> null. */
function displayText(v: unknown): string | null {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
}

function rowRecord(row: unknown): Record<string, unknown> {
  if (!row || typeof row !== 'object' || Array.isArray(row)) {
    throw new Error(MALFORMED);
  }
  return row as Record<string, unknown>;
}

/**
 * Rows GetDeptList (SysDepartmentEntity zt=1 theo tổ chức, lọc
 * Name/Code like %keyValue%) -> dòng khoa lưới trái. Fail-closed:
 * data không phải mảng, dòng thiếu Code (khóa thao tác ksCode) hoặc
 * Name sai kiểu đều ném lỗi thay vì hiện thiếu giả. Tên trống giữ
 * dòng theo Code như lưới gốc. Trùng Code giữ dòng đầu (một Code một
 * đích thao tác). Mảng rỗng hợp lệ (từ khóa không khớp khoa nào).
 */
export function deptsFromRows(data: unknown): ConsultDept[] {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const out: ConsultDept[] = [];
  const seen = new Set<string>();
  for (const row of data) {
    const r = rowRecord(row);
    const code = identityText(r.Code);
    const name = displayText(r.Name);
    if (!code || /\s/.test(code) || name === null) throw new Error(MALFORMED);
    if (seen.has(code)) continue;
    seen.add(code);
    out.push({ code, name });
  }
  return out;
}

/**
 * Rows GetConsultListByDept (SysConsultEntity theo OrganizeId+ksCode,
 * OrderBy xh — gồm cả zt khác "1" như gốc) -> dòng lưới phải.
 * Fail-closed: thiếu zsId (khóa dòng), field hiển thị sai kiểu hoặc
 * xh không phải số nguyên/null đều ném lỗi. Mảng rỗng hợp lệ (khoa
 * chưa có phòng khám).
 */
export function roomsFromRows(
  data: unknown,
  expectedKsCode?: string,
): ConsultRoom[] {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const expected = expectedKsCode?.trim();
  const seen = new Set<string>();
  return data.map((row) => {
    const r = rowRecord(row);
    const zsId = identityText(r.zsId);
    const zsCode = displayText(r.zsCode);
    const zsmc = displayText(r.zsmc);
    const ksCode = displayText(r.ksCode);
    const ys = displayText(r.ys);
    const zt = displayText(r.zt);
    const createTime = displayText(r.CreateTime);
    const creatorCode = displayText(r.CreatorCode);
    const xh =
      r.xh === null || r.xh === undefined
        ? null
        : typeof r.xh === 'number' && Number.isInteger(r.xh)
          ? r.xh
          : undefined;
    if (
      !zsId ||
      zsCode === null ||
      zsmc === null ||
      ksCode === null ||
      ys === null ||
      zt === null ||
      createTime === null ||
      creatorCode === null ||
      xh === undefined ||
      (xh !== null && (xh < 0 || xh > 2147483647)) ||
      (zt !== '' && zt !== '0' && zt !== '1') ||
      // dot-2588: phòng phải thuộc đúng khoa đang chọn, trùng
      // zsId là dữ liệu lẫn (key dòng/trạng thái hiển thị sai).
      (expected !== undefined && ksCode !== expected) ||
      seen.has(zsId)
    ) {
      throw new Error(MALFORMED);
    }
    seen.add(zsId);
    return { zsId, zsCode, zsmc, ksCode, ys, xh, zt, createTime, creatorCode };
  });
}

/** checkstate gốc là int Count trùng gh: chỉ số nguyên >=1 / chuỗi nguyên. */
function checkstateCount(v: unknown): number | null {
  if (typeof v === 'number') {
    return Number.isInteger(v) && v >= 1 ? v : null;
  }
  if (typeof v === 'string' && /^\d+$/.test(v.trim())) {
    const n = Number(v.trim());
    return n >= 1 ? n : null;
  }
  return null;
}

/**
 * Rows GetExpertListByDept (Node id=value=gh, text=name,
 * checkstate=Count trùng gh) -> option checkbox chuyên gia +
 * trạng thái tick ban đầu đúng wdtree gốc (dot-2968):
 * getCheckedNodes() chỉ lấy showcheck && checkstate==1 nên
 * chuyên gia duy nhất (checkstate=1) tick sẵn, trùng gh
 * (checkstate>=2, icon half) không tick. Fail-closed: thiếu
 * gh/tên, value lệch id, checkstate hỏng, showcheck=false
 * (gốc không render checkbox), parentId/hasChildren/ChildNodes
 * lạ (Node gốc phẳng), trùng gh khác hoa/thường (cùng nhân
 * viên SQL CI, 2 checkbox một người) đều ném lỗi — tick từ
 * danh sách thiếu/lẫn sẽ tạo phòng khám sai người. dot-2981:
 * checkstate phải bằng đúng số dòng trùng gh (Count gốc) và
 * isexpand/complete/img/Ex1/Code/Ex3 phải đúng Node cố định
 * khi hiện diện. Trùng gh
 * cùng tên gộp 1 option; khác tên là lẫn người (dot-2586).
 * Mảng rỗng hợp lệ (khoa chưa có chuyên gia zrys/fzrys).
 */
export interface ConsultExpertSelection {
  experts: ConsultExpert[];
  /** gh tick sẵn checkstate==1, thứ tự hiển thị. */
  initialPicked: string[];
  /** gh trùng checkstate>=2: half/indeterminate, chưa tick. */
  halfPicked: string[];
}

export function expertSelectionFromRows(
  data: unknown,
): ConsultExpertSelection {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const experts: ConsultExpert[] = [];
  const seen = new Map<string, { gh: string; name: string }>();
  const parsed: { gh: string; checkstate: number }[] = [];
  for (const row of data) {
    const r = rowRecord(row);
    const gh = identityText(r.id);
    const name = identityText(r.text);
    const checkstate = checkstateCount(r.checkstate);
    if (
      !gh ||
      /[\s,]/.test(gh) ||
      !name ||
      checkstate === null ||
      // dot-2968: Node gốc showcheck=true/parentId=null/
      // hasChildren=false, không ChildNodes; lệch là dữ liệu
      // lẫn cây khác, checkbox hiện ra sẽ chọn được người gốc
      // không cho chọn.
      (r.showcheck !== undefined && r.showcheck !== true) ||
      // dot-2981: Node gốc isexpand/complete=true cố định,
      // img/Ex1/Code/Ex3=null; có giá trị là dữ liệu lẫn cây/
      // entity khác, không hiện checkbox từ đó.
      (r.isexpand !== undefined && r.isexpand !== true) ||
      (r.complete !== undefined && r.complete !== true) ||
      (r.img !== undefined && r.img !== null && r.img !== '') ||
      (r.Ex1 !== undefined && r.Ex1 !== null && r.Ex1 !== '') ||
      (r.Code !== undefined && r.Code !== null && r.Code !== '') ||
      (r.Ex3 !== undefined && r.Ex3 !== null && r.Ex3 !== '') ||
      (r.parentId !== undefined && r.parentId !== null && r.parentId !== '') ||
      (r.hasChildren !== undefined && r.hasChildren !== false) ||
      (r.ChildNodes !== undefined &&
        r.ChildNodes !== null &&
        (!Array.isArray(r.ChildNodes) || r.ChildNodes.length > 0))
    ) {
      throw new Error(MALFORMED);
    }
    if (r.value !== undefined && r.value !== null && identityText(r.value) !== gh) {
      throw new Error(MALFORMED);
    }
    const prev = seen.get(gh.toLowerCase());
    if (prev !== undefined) {
      // dot-2586: trùng gh chỉ hợp lệ khi cùng tên; dot-2968:
      // khác hoa/thường là cùng nhân viên nhưng 2 identity.
      if (prev.gh !== gh || prev.name !== name) throw new Error(MALFORMED);
    } else {
      seen.set(gh.toLowerCase(), { gh, name });
      experts.push({ gh, name });
    }
    parsed.push({ gh, checkstate });
  }
  // dot-2981: gốc checkstate = list.Count(t => t.gh == item.gh)
  // nên từng dòng phải khớp số dòng trùng gh trong payload.
  // Lệch (trùng gh checkstate=1, duy nhất checkstate>=2, trộn
  // 1+2) là payload bị cắt/lẫn — ném lỗi thay tick sẵn/half
  // sai người; khớp rồi tick sẵn/half suy từ Count như wdtree.
  const counts = new Map<string, number>();
  for (const p of parsed) counts.set(p.gh, (counts.get(p.gh) ?? 0) + 1);
  for (const p of parsed) {
    if (p.checkstate !== counts.get(p.gh)) throw new Error(MALFORMED);
  }
  return {
    experts,
    initialPicked: experts
      .filter((e) => counts.get(e.gh) === 1)
      .map((e) => e.gh),
    halfPicked: experts
      .filter((e) => (counts.get(e.gh) ?? 0) >= 2)
      .map((e) => e.gh),
  };
}

export function expertsFromRows(data: unknown): ConsultExpert[] {
  return expertSelectionFromRows(data).experts;
}

/**
 * Row InitConsultInfo {orgId, orgName, ksCode, ksmc} (schema BFF đã
 * typed dot-2362) -> thông tin form phòng khám thường. Fail-closed
 * thêm: orgId trống, ksCode trả về lệch khoa đang mở form (form sẽ
 * hiện tên khoa khác khoa sắp tạo) đều ném lỗi. orgName/ksmc null
 * hiển thị trống như form gốc disabled.
 */
export function initInfoFromRow(data: unknown, expectedKsCode: string): ConsultInitInfo {
  const r = rowRecord(data);
  const orgId = identityText(r.orgId);
  const orgName = displayText(r.orgName);
  const ksCode = displayText(r.ksCode);
  const ksmc = displayText(r.ksmc);
  if (!orgId || orgName === null || ksCode === null || ksmc === null) {
    throw new Error(MALFORMED);
  }
  // dot-2586: gốc InitConsultInfo luôn echo ksCode đã hỏi; rỗng/
  // lệch là dữ liệu lẫn, không tự điền khoa đang mở để che.
  if (!ksCode || ksCode !== expectedKsCode.trim()) throw new Error(MALFORMED);
  return { orgId, orgName, ksCode, ksmc };
}

/**
 * zssl form gốc required number; backend CreateNormalConsult chặn
 * ngoài 0..200. UI đòi nguyên 1..200: 0 tạo 0 phòng khám mà báo
 * thành công là thành công giả, >200 chắc chắn bị backend Fail.
 */
export function validateZssl(
  input: string,
): { ok: true; value: number } | { ok: false; error: string } {
  const s = input.trim();
  if (!s) return { ok: false, error: 'Vui lòng nhập số phòng khám.' };
  if (!/^\d+$/.test(s)) {
    return { ok: false, error: 'Số phòng khám phải là số nguyên từ 1 đến 200.' };
  }
  const value = Number(s);
  if (!Number.isSafeInteger(value) || value < 1 || value > 200) {
    return { ok: false, error: 'Số phòng khám phải là số nguyên từ 1 đến 200.' };
  }
  return { ok: true, value };
}

/**
 * Payload CreateExpertConsult đúng gốc: expert=csv gh đã tick theo
 * thứ tự hiển thị (String(getCheckedNodes())), bỏ mã lạ/trùng;
 * chưa tick ai -> lỗi như backend Fail, không gửi ghi rỗng.
 */
export function buildExpertPayload(
  ksCode: string,
  experts: ConsultExpert[],
  selected: Iterable<string>,
): { expert: string; ksCode: string } {
  const code = ksCode.trim();
  if (!code) throw new Error('Vui lòng chọn khoa.');
  const picked = new Set<string>();
  for (const raw of selected) {
    const gh = raw.trim();
    if (gh) picked.add(gh);
  }
  const expert = experts
    .filter((e) => picked.has(e.gh))
    .map((e) => e.gh)
    .join(',');
  if (!expert) throw new Error('Vui lòng chọn chuyên gia.');
  return { expert, ksCode: code };
}

/** Payload CreateNormalConsult đúng gốc: chỉ {ksCode, zssl}. */
export function buildNormalPayload(
  ksCode: string,
  zsslInput: string,
): { ksCode: string; zssl: number } {
  const code = ksCode.trim();
  if (!code) throw new Error('Vui lòng chọn khoa.');
  const zssl = validateZssl(zsslInput);
  if (!zssl.ok) throw new Error(zssl.error);
  return { ksCode: code, zssl: zssl.value };
}

/** dot-2795 review143: verify-after-write Consult ghi-lưu (tiền lệ
 * Project Mx dot-2625) — ack success chưa đủ: expert trùng zsCode
 * bị gốc continue lặng (0 phòng mới), normal có thể tạo thiếu.
 * Reflected khi không mất phòng cũ và số zsId mới đúng kỳ vọng:
 * expert >=1 (picked chuyên gia chưa có phòng; trùng hết = false
 * để UI báo trung thực thay thành công giả), normal đúng zssl. */
export function consultWriteReflected(
  before: readonly ConsultRoom[],
  after: readonly ConsultRoom[],
  expect: { kind: 'expert'; picked: number } | { kind: 'normal'; zssl: number },
): boolean {
  const beforeIds = new Set(before.map((r) => r.zsId));
  if (after.some((r) => !r.zsId) || beforeIds.size !== before.length) return false;
  const afterIds = new Set(after.map((r) => r.zsId));
  if (afterIds.size !== after.length) return false;
  for (const id of beforeIds) if (!afterIds.has(id)) return false;
  const fresh = after.filter((r) => !beforeIds.has(r.zsId)).length;
  return expect.kind === 'normal'
    ? fresh === expect.zssl
    : expect.picked >= 1 && fresh >= 1 && fresh <= expect.picked;
}

/** Ack ghi BFF {result:{message}} (BaseAckSchema): hỏng -> chưa xác nhận. */
export function ackMessageFromData(data: unknown): string {
  const r = rowRecord(data);
  const result = r.result;
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error('Chưa xác nhận được kết quả tạo, vui lòng tải lại danh sách phòng khám.');
  }
  const message = (result as Record<string, unknown>).message;
  if (typeof message !== 'string') {
    throw new Error('Chưa xác nhận được kết quả tạo, vui lòng tải lại danh sách phòng khám.');
  }
  return message.trim() || 'Thao tác thành công.';
}

async function bffData(
  fetchFn: ConsultFetch,
  input: string,
  init?: Parameters<ConsultFetch>[1],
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

function bffGet(fetchFn: ConsultFetch, action: string, params: Record<string, string>) {
  const qs = new URLSearchParams({ action, ...params });
  return bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
}

/** A049: danh sách khoa theo từ khóa Tên khoa/Mã khoa (rỗng = tất cả). */
export async function fetchDepts(
  fetchFn: ConsultFetch,
  keyValue: string,
): Promise<ConsultDept[]> {
  return deptsFromRows(
    await bffGet(fetchFn, 'Consult_GetDeptList', { keyValue: keyValue.trim() }),
  );
}

/** A048: phòng khám của khoa đã chọn. */
export async function fetchRooms(
  fetchFn: ConsultFetch,
  ksCode: string,
): Promise<ConsultRoom[]> {
  const code = ksCode.trim();
  if (!code) throw new Error('Vui lòng chọn khoa.');
  return roomsFromRows(
    await bffGet(fetchFn, 'Consult_GetConsultListByDept', { ksCode: code }),
    code,
  );
}

/** A050: chuyên gia (zrys/fzrys) thuộc khoa + tick sẵn checkstate gốc. */
export async function fetchExpertSelection(
  fetchFn: ConsultFetch,
  ksCode: string,
): Promise<ConsultExpertSelection> {
  const code = ksCode.trim();
  if (!code) throw new Error('Vui lòng chọn khoa.');
  return expertSelectionFromRows(
    await bffGet(fetchFn, 'Consult_GetExpertListByDept', { ksCode: code }),
  );
}

export async function fetchExperts(
  fetchFn: ConsultFetch,
  ksCode: string,
): Promise<ConsultExpert[]> {
  return (await fetchExpertSelection(fetchFn, ksCode)).experts;
}

/** A052: thông tin khởi tạo form phòng khám thường của khoa. */
export async function fetchInitInfo(
  fetchFn: ConsultFetch,
  ksCode: string,
): Promise<ConsultInitInfo> {
  const code = ksCode.trim();
  if (!code) throw new Error('Vui lòng chọn khoa.');
  return initInfoFromRow(
    await bffGet(fetchFn, 'Consult_InitConsultInfo', { ksCode: code }),
    code,
  );
}

/** A045: tạo phòng khám chuyên gia cho các gh đã tick; trả message ack. */
export async function createExpertConsult(
  fetchFn: ConsultFetch,
  ksCode: string,
  experts: ConsultExpert[],
  selected: Iterable<string>,
): Promise<string> {
  const payload = buildExpertPayload(ksCode, experts, selected);
  const data = await bffData(fetchFn, '/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action: 'Consult_CreateExpertConsult', ...payload }),
  });
  return ackMessageFromData(data);
}

/** A046: tạo zssl phòng khám thường cho khoa; trả message ack. */
export async function createNormalConsult(
  fetchFn: ConsultFetch,
  ksCode: string,
  zsslInput: string,
): Promise<string> {
  const payload = buildNormalPayload(ksCode, zsslInput);
  const data = await bffData(fetchFn, '/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action: 'Consult_CreateNormalConsult', ...payload }),
  });
  return ackMessageFromData(data);
}

/**
 * dot-2400 (review vòng 8A, A106-A113 ModuleButton): logic thuần + gọi
 * BFF cho trang nút chức năng, đối chiếu Web MVC gốc
 * ModuleButtonController + Views ModuleButton (Index/Form/Organizes):
 * - Index nhận moduleId từ query; lưới GetGridJson {moduleId} lọc SQL
 *   a.ModuleId=@moduleId nên chưa chọn menu thì không nạp lưới (trang
 *   generic cũ không gửi moduleId -> lưới luôn rỗng). Cột gốc:
 *   Name/UrlAddress/Code/IsOpenToOrg/Description/px/zt/audit.
 * - Form: Name/Code bắt buộc, UrlAddress, px, zt checkbox Hiệu lực,
 *   Description; submit luôn kèm ModuleId=moduleId của menu đã chọn
 *   (trang cũ không gửi -> nút mồ côi không thuộc menu nào).
 * - Organizes (A111/A113, trước đây BFF-only): treeview checkbox nạp
 *   Organize/GetAuthOrganizeList?authType=modulebutton {keyValue=Id
 *   nút} (Node id=Id tổ chức, text=Name, value=Code,
 *   checkstate=Count đã ủy quyền ItemType=2), submit
 *   ModuleButton/UpdateAuthOrganizeList {keyValue, orgList=Id tổ chức
 *   đã tích} — rỗng = xóa hết ủy quyền như domain gốc; Ủy quyền tất
 *   cả/Hủy tất cả có xác nhận như modalConfirm gốc.
 * dot-2586 review96 slice2 (A403 ModuleButton/Form): px entity
 * int? + validator form nguyên không âm nhưng row px thập phân/
 * âm/quá int32 từng qua lưới/form rồi lưu nguyên trạng chắc
 * chắn bị chặn, validate nhận px quá int32 gửi entity hỏng
 * deserialize; nay parser + validator cùng ép 0..int32.
 * HOSP.API BaseController.Sys ModuleButton_* + Organize_GetAuthOrganizeList
 * (authType=modulebutton -> ItemType 2) và allowlist BFF đã có sẵn,
 * không sửa backend. Ghi chỉ khi người dùng bấm trên form.
 */
import { isBadKeyText } from '@/lib/alias-guard';
import { isConsistentPagedCounts } from '@/lib/pagination';

export interface ModuleOption {
  id: string;
  name: string;
  parentId: string | null;
}

export interface ButtonRow {
  id: string;
  moduleId: string;
  name: string;
  code: string;
  urlAddress: string;
  description: string;
  px: number | null;
  zt: string;
  isOpenToOrg: boolean;
  creatorCode: string;
  createTime: string;
  lastModifierCode: string;
  lastModifyTime: string;
}

export interface OrgOption {
  id: string;
  name: string;
  /** Code tổ chức (Node.value gốc) — chỉ hiển thị, orgList gửi id. */
  code: string;
}

export interface OrgSelection {
  options: OrgOption[];
  selected: string[];
}

export interface ButtonFormValues {
  name: string;
  code: string;
  urlAddress: string;
  px: string;
  zt: boolean;
  description: string;
}

/** Fetch tối thiểu để test mock; component truyền fetch thật của browser. */
export type ModuleButtonFetch = (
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

const MALFORMED = 'Dữ liệu nút chức năng trả về không đúng định dạng, chưa thể hiển thị/lưu';
const CHOOSE_RECORD = 'Vui lòng chọn một bản ghi';

function identityText(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Trường text entity: null/thiếu -> '', sai kiểu -> hỏng (fail-closed). */
function textField(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'string') throw new Error(MALFORMED);
  return v;
}

function checkstateCount(v: unknown): number | null {
  // dot-2590: Count gốc là int — quá safe-integer là dữ liệu hỏng,
  // không lặng lẽ thành checked (đồng bộ parser A117 dot-2512).
  if (typeof v === 'number') {
    return Number.isSafeInteger(v) && v >= 0 ? v : null;
  }
  if (typeof v === 'string' && /^\d+$/.test(v.trim())) {
    const n = Number(v.trim());
    return Number.isSafeInteger(n) ? n : null;
  }
  return null;
}

/** Id tổ chức gửi orgList: chuỗi thật, không '*'/phẩy/khoảng trắng. */
function orgIdText(v: unknown): string {
  if (typeof v !== 'string') return '';
  const id = v.trim();
  // dot-2597: cap 200 đồng bộ validator BFF dot-2590.
  // dot-2819 (review148 A111/A113): gương isBadKeyText của BFF
  // validateAuthOrganizeWrite (dot-2662/2706) — Id chứa ký tự
  // ẩn zero-width/bidi, fullwidth hay '&nbsp;' trước đây hiện
  // checkbox chọn được rồi lưu/AuthAll bị BFF chặn 400.
  return id &&
    id !== '*' &&
    id.length <= 200 &&
    !/[\s,]/.test(id) &&
    !isBadKeyText(id)
    ? id
    : '';
}

/**
 * dot-2597 review100 (A111/A403): Id menu/nút gửi moduleId/
 * keyValue cùng chuẩn orgIdText — identityText trước đây ép id
 * số/'*'/phẩy thành bản ghi chọn/sửa/xóa/ủy quyền được.
 * dot-2819: giữ chuẩn cũ cho Id menu/nút (đường đọc lưới) —
 * isBadKeyText chỉ siết Id cơ sở gửi orgList/AuthAll, nơi BFF
 * validateAuthOrganizeWrite chặn tường minh lúc ghi.
 */
function recordIdText(v: unknown): string {
  if (typeof v !== 'string') return '';
  const id = v.trim();
  return id && id !== '*' && id.length <= 200 && !/[\s,]/.test(id) ? id : '';
}

/**
 * Rows Module_GetTreeSelectJson (Node id=Id, text=Name, value=Id,
 * parentId) -> option chọn menu. Thiếu id/value lệch id/parentId sai
 * kiểu thì ném; trùng id giữ dòng đầu; tên trống lùi về id.
 */
export function moduleOptionsFromRows(data: unknown): ModuleOption[] {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const out: ModuleOption[] = [];
  const seen = new Set<string>();
  for (const row of data) {
    if (!isRecord(row)) throw new Error(MALFORMED);
    const id = recordIdText(row.id);
    if (!id) throw new Error(MALFORMED);
    if (row.value !== undefined && row.value !== null && recordIdText(row.value) !== id) {
      throw new Error(MALFORMED);
    }
    let parentId: string | null = null;
    if (row.parentId !== undefined && row.parentId !== null) {
      if (typeof row.parentId !== 'string') throw new Error(MALFORMED);
      const rawParent = row.parentId.trim();
      // parentId rỗng = gốc như Node producer; có giá trị mà hỏng
      // ('*'/phẩy/khoảng trắng) là dữ liệu lệch, không thụt cấp giả.
      parentId = rawParent ? recordIdText(rawParent) : null;
      if (rawParent && !parentId) throw new Error(MALFORMED);
    }
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ id, name: identityText(row.text) || id, parentId });
  }
  return out;
}

function flagValue(v: unknown): boolean {
  if (v === true || v === 1 || v === '1') return true;
  if (v === false || v === 0 || v === '0' || v === null || v === undefined) return false;
  throw new Error(MALFORMED);
}

function buttonRowFromRecord(r: Record<string, unknown>, moduleId: string): ButtonRow {
  const id = recordIdText(r.Id);
  const rowModuleId = recordIdText(r.ModuleId);
  if (!id || rowModuleId !== moduleId) throw new Error(MALFORMED);
  const zt = textField(r.zt).trim();
  if (zt !== '' && zt !== '0' && zt !== '1') throw new Error(MALFORMED);
  let px: number | null = null;
  if (r.px !== null && r.px !== undefined) {
    // dot-2586: px gốc int? và form chỉ nhận nguyên không âm;
    // thập phân/âm/quá int32 là dòng hỏng, không hiện rồi kẹt lưu.
    if (
      typeof r.px !== 'number' ||
      !Number.isInteger(r.px) ||
      r.px < 0 ||
      r.px > 2147483647
    ) {
      throw new Error(MALFORMED);
    }
    px = r.px;
  }
  return {
    id,
    moduleId: rowModuleId,
    name: textField(r.Name),
    code: textField(r.Code),
    urlAddress: textField(r.UrlAddress),
    description: textField(r.Description),
    px,
    zt,
    isOpenToOrg: flagValue(r.IsOpenToOrg),
    creatorCode: textField(r.CreatorCode),
    createTime: textField(r.CreateTime),
    lastModifierCode: textField(r.LastModifierCode),
    lastModifyTime: textField(r.LastModifyTime),
  };
}

/**
 * Data paged ModuleButton_GetGridJson -> dòng nút của đúng menu đã
 * chọn. Fail-closed: data không phải object paged, records < số dòng,
 * dòng ModuleId lệch menu, trùng Id, zt/px/text sai kiểu đều ném thay
 * vì hiện thiếu/lẫn menu giả.
 */
export function buttonRowsFromPaged(data: unknown, moduleId: string): ButtonRow[] {
  const mid = recordIdText(moduleId);
  if (!mid) throw new Error(CHOOSE_RECORD);
  if (!isRecord(data) || !Array.isArray(data.rows)) throw new Error(MALFORMED);
  // dot-2554 (review85 X-36): bất biến producer chung dot-2533.
  if (!isConsistentPagedCounts(data.rows.length, data.total, data.page, data.records)) {
    throw new Error(MALFORMED);
  }
  const out: ButtonRow[] = [];
  const seen = new Set<string>();
  for (const row of data.rows) {
    if (!isRecord(row)) throw new Error(MALFORMED);
    const parsed = buttonRowFromRecord(row, mid);
    if (seen.has(parsed.id)) throw new Error(MALFORMED);
    seen.add(parsed.id);
    out.push(parsed);
  }
  return out;
}

/**
 * Rows Organize_GetAuthOrganizeList (authType=modulebutton) -> checkbox
 * tổ chức + tập đã ủy quyền. Fail-closed như DeptWard: lưu từ trạng
 * thái thiếu sẽ thu hồi ủy quyền thật. Trùng id gộp 1 option, selected
 * OR checkstate. Mảng rỗng hợp lệ (chưa có tổ chức cấp trên hiệu lực)
 * — UI khóa lưu riêng.
 * dot-2590 (A111): parser trước yếu hơn A117/dot-2512 — id '*'
 * (wildcard AuthAll)/phẩy/khoảng trắng/số bị identityText ép thành
 * Id chọn được rồi BFF chặn lúc lưu, trùng id lệch tên/mã lấy dòng
 * đầu lặng, value sai kiểu ép chuỗi, parentId/showcheck/
 * hasChildren lệch spec Node gốc vẫn hiện như thật. Nay ép đúng
 * Node phẳng gốc (parentId null, showcheck true, hasChildren
 * false) và id tổ chức hợp lệ gửi orgList được.
 */
export function orgSelectionFromRows(data: unknown): OrgSelection {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const byId = new Map<string, OrgOption>();
  const checked = new Set<string>();
  for (const row of data) {
    if (!isRecord(row)) throw new Error(MALFORMED);
    const id = orgIdText(row.id);
    const name = typeof row.text === 'string' ? row.text.trim() : '';
    const count = checkstateCount(row.checkstate);
    if (
      !id ||
      !name ||
      count === null ||
      (row.value !== null &&
        row.value !== undefined &&
        typeof row.value !== 'string') ||
      (row.parentId !== undefined && row.parentId !== null) ||
      (row.showcheck !== undefined && row.showcheck !== true) ||
      (row.hasChildren !== undefined && row.hasChildren !== false) ||
      (row.isexpand !== undefined && row.isexpand !== true) ||
      (row.complete !== undefined && row.complete !== true)
    ) {
      throw new Error(MALFORMED);
    }
    const code = typeof row.value === 'string' ? row.value.trim() : '';
    // Trùng id giữ dòng đầu + OR checkstate như tiền lệ dot2394/
    // dot2512 (producer DB theo khóa chính không sinh trùng thật).
    if (!byId.has(id)) byId.set(id, { id, name, code });
    if (count > 0) checked.add(id);
  }
  const options = [...byId.values()];
  return {
    options,
    selected: options.filter((o) => checked.has(o.id)).map((o) => o.id),
  };
}

/** orgList Id tổ chức theo thứ tự hiển thị, bỏ mã lạ/trùng; rỗng = xóa hết. */
export function orgListPayload(
  options: OrgOption[],
  selected: Iterable<string>,
): string[] {
  const picked = new Set<string>();
  for (const raw of selected) {
    const id = raw.trim();
    if (id) picked.add(id);
  }
  return options.filter((o) => picked.has(o.id)).map((o) => o.id);
}

/** Bỏ hết ủy quyền đang có là ghi xóa toàn bộ — hỏi xác nhận trước. */
export function needsClearAuthConfirm(
  initial: string[],
  selected: string[],
): boolean {
  return initial.length > 0 && selected.length === 0;
}

/** Validate form gốc: Name/Code required, px nguyên không âm nếu nhập. */
export function validateButtonForm(values: ButtonFormValues): string | null {
  if (!values.name.trim()) return 'Vui lòng nhập tên nút chức năng';
  if (!values.code.trim()) return 'Vui lòng nhập mã nút chức năng';
  const px = values.px.trim();
  if (px && (!/^\d+$/.test(px) || Number(px) > 2147483647)) {
    return 'Thứ tự phải là số nguyên không âm';
  }
  return null;
}

/**
 * Row ModuleButton_GetFormJson -> giá trị form sửa. Id/ModuleId phải
 * khớp nút/menu đã chọn, lệch là dữ liệu lẫn -> ném, không sửa nhầm.
 */
export function buttonFormFromRow(
  data: unknown,
  moduleId: string,
  keyValue: string,
): ButtonFormValues {
  if (!isRecord(data)) throw new Error(MALFORMED);
  const row = buttonRowFromRecord(data, moduleId.trim());
  if (row.id !== keyValue.trim()) throw new Error(MALFORMED);
  return {
    name: row.name,
    code: row.code,
    urlAddress: row.urlAddress,
    px: row.px === null ? '' : String(row.px),
    zt: row.zt === '1',
    description: row.description,
  };
}

/**
 * dot-2852 (review153 A404): Row ModuleButton_GetFormJson -> chi
 * tiết chỉ-đọc đúng Views/ModuleButton/Details.cshtml (Name/Code/
 * UrlAddress/px/zt/Description + audit 4). Cùng validate
 * Id/ModuleId như form sửa — lệch là dữ liệu lẫn, ném thay vì
 * hiện chi tiết nút khác.
 */
export function buttonDetailsFromRow(
  data: unknown,
  moduleId: string,
  keyValue: string,
): ButtonRow {
  if (!isRecord(data)) throw new Error(MALFORMED);
  const row = buttonRowFromRecord(data, moduleId.trim());
  if (row.id !== keyValue.trim()) throw new Error(MALFORMED);
  return row;
}

async function bffData(
  fetchFn: ModuleButtonFetch,
  input: string,
  init?: Parameters<ModuleButtonFetch>[1],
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

/**
 * Ack ghi BFF {result:{message: string}} (BaseAckSchema chuẩn
 * hóa Ok({message}) của backend; message "" là thành công
 * thật). dot-2871 (review156 A403): trước đây đòi data.message
 * cấp trên nên ack thật luôn ném chưa xác nhận dù SQL đã ghi
 * (live r155 test2), form không đóng/lưới không refresh. Ack
 * rỗng/thiếu result/message sai kiểu -> chưa xác nhận,
 * không báo thành công giả. dot-2880 (review157 A403):
 * message toàn khoảng trắng trước đây trả nguyên văn — client
 * `msg || fallback` coi chuỗi trắng là truthy nên hiện hộp
 * thông báo trống dù form đã đóng/lưới đã refresh (họ
 * consult/report đã trim). Trim tại đây, rỗng giữ '' để
 * fallback client chạy.
 */
async function bffAck(
  fetchFn: ModuleButtonFetch,
  payload: Record<string, unknown>,
): Promise<string> {
  const data = await bffData(fetchFn, '/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  const result = isRecord(data) ? data.result : null;
  if (!isRecord(result) || typeof result.message !== 'string') {
    throw new Error('Máy chủ chưa xác nhận kết quả thao tác, vui lòng tải lại để kiểm tra');
  }
  return result.message.trim();
}

function requireId(id: string): string {
  // dot-2597: caller ghi/đọc chặn '*'/phẩy/khoảng trắng/quá dài
  // trước fetch — không POST AuthCancelAll/Update keyValue hỏng.
  const v = recordIdText(id);
  if (!v) throw new Error(CHOOSE_RECORD);
  return v;
}

/** Danh sách menu chọn: justTop=false để có cả menu con (mặc định API chỉ cấp trên). */
export async function fetchModules(
  fetchFn: ModuleButtonFetch,
): Promise<ModuleOption[]> {
  const qs = new URLSearchParams({
    action: 'Module_GetTreeSelectJson',
    justTop: 'false',
  });
  const data = await bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  return moduleOptionsFromRows(data);
}

/** Lưới nút của menu đã chọn; chưa chọn menu thì không gọi fetch. */
export async function fetchButtons(
  fetchFn: ModuleButtonFetch,
  moduleId: string,
): Promise<ButtonRow[]> {
  const mid = requireId(moduleId);
  const qs = new URLSearchParams({
    action: 'ModuleButton_GetGridJson',
    moduleId: mid,
    page: '1',
    rows: '500',
  });
  const data = await bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  return buttonRowsFromPaged(data, mid);
}

export async function fetchButtonForm(
  fetchFn: ModuleButtonFetch,
  moduleId: string,
  keyValue: string,
): Promise<ButtonFormValues> {
  const mid = requireId(moduleId);
  const id = requireId(keyValue);
  const qs = new URLSearchParams({
    action: 'ModuleButton_GetFormJson',
    keyValue: id,
  });
  const data = await bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  return buttonFormFromRow(data, mid, id);
}

/** dot-2852 (A404): nạp chi tiết chỉ-đọc cùng GetFormJson gốc. */
export async function fetchButtonDetails(
  fetchFn: ModuleButtonFetch,
  moduleId: string,
  keyValue: string,
): Promise<ButtonRow> {
  const mid = requireId(moduleId);
  const id = requireId(keyValue);
  const qs = new URLSearchParams({
    action: 'ModuleButton_GetFormJson',
    keyValue: id,
  });
  const data = await bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  return buttonDetailsFromRow(data, mid, id);
}

/**
 * Tạo/sửa nút đúng payload form gốc: ModuleId của menu đã chọn luôn
 * kèm, zt checkbox gửi 'true'/'false' (controller gốc map true->1),
 * sửa kèm keyValue.
 */
export async function submitButton(
  fetchFn: ModuleButtonFetch,
  moduleId: string,
  keyValue: string | null,
  values: ButtonFormValues,
): Promise<string> {
  const mid = requireId(moduleId);
  const invalid = validateButtonForm(values);
  if (invalid) throw new Error(invalid);
  // dot-2441 (review 40): Ent<T> phía HOSP.API chỉ đọc req.entity
  // — field phẳng top-level rơi vào Extra và lưu nút luôn Fail
  // "Dữ liệu gửi lên không được để trống". Bọc entity như
  // BaseCrudClient; keyValue vẫn top-level (Key(r)).
  const entity: Record<string, unknown> = {
    ModuleId: mid,
    Name: values.name.trim(),
    Code: values.code.trim(),
    UrlAddress: values.urlAddress.trim(),
    zt: values.zt ? 'true' : 'false',
    Description: values.description.trim(),
    // dot-2864 (review155 A403): Form.cshtml gốc luôn post px
    // (rỗng -> binder null, Update ghi null); bỏ px khỏi entity
    // thì Ent overlay API giữ px cũ nên xóa Thứ tự không đảo
    // ngược được. Gửi null tường minh = xóa như gốc.
    px: values.px.trim() ? Number(values.px.trim()) : null,
  };
  const payload: Record<string, unknown> = {
    action: 'ModuleButton_SubmitForm',
    entity,
  };
  if (keyValue) payload.keyValue = requireId(keyValue);
  return bffAck(fetchFn, payload);
}

export async function deleteButton(
  fetchFn: ModuleButtonFetch,
  keyValue: string,
): Promise<string> {
  return bffAck(fetchFn, {
    action: 'ModuleButton_DeleteForm',
    keyValue: requireId(keyValue),
  });
}

/** Checkbox tổ chức của nút: authType=modulebutton như Organizes.cshtml. */
export async function fetchButtonOrgs(
  fetchFn: ModuleButtonFetch,
  keyValue: string,
): Promise<OrgSelection> {
  const qs = new URLSearchParams({
    action: 'Organize_GetAuthOrganizeList',
    authType: 'modulebutton',
    keyValue: requireId(keyValue),
  });
  const data = await bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  return orgSelectionFromRows(data);
}

/**
 * Lưu ủy quyền: orgList Id tổ chức đã tích, [] tường minh (options
 * đã nạp, bỏ chọn hết + confirm ở UI) = xóa hết như gốc.
 * dot-2590 (A113): options rỗng (chưa nạp/không cơ sở cấp trên)
 * trước đây vẫn POST [] xóa sạch ủy quyền mù nếu caller quên khóa
 * nút; selected lạ ngoài options bị orgListPayload bỏ lặng thành
 * tập con/rỗng. Nay chặn trước fetch, không xóa/thu hẹp lặng.
 */
export async function saveButtonOrgs(
  fetchFn: ModuleButtonFetch,
  keyValue: string,
  options: OrgOption[],
  selected: Iterable<string>,
): Promise<string> {
  if (options.length === 0) {
    throw new Error(
      'Danh sách cơ sở chưa nạp được, chưa thể lưu ủy quyền. Vui lòng tải lại rồi thử lại.',
    );
  }
  if (options.some((o) => !orgIdText(o.id) || orgIdText(o.id) !== o.id)) {
    throw new Error(MALFORMED);
  }
  const known = new Set(options.map((o) => o.id));
  const picked = [...selected];
  if (picked.some((id) => !known.has(id.trim()))) {
    throw new Error(MALFORMED);
  }
  return bffAck(fetchFn, {
    action: 'ModuleButton_UpdateAuthOrganizeList',
    keyValue: requireId(keyValue),
    orgList: orgListPayload(options, picked),
  });
}

/**
 * Ủy quyền tất cả (all=true) / Hủy tất cả (all=false) như
 * Organizes.cshtml. dot-2814 (review147 A111/A113): options
 * bắt buộc như saveButtonOrgs dot-2590 — panel Tổng 0 cơ sở
 * cấp trên (live vòng 146, demo thiếu top org) trước đây vẫn
 * POST AuthAll ghi wildcard '*'/CancelAll xóa mù toàn bộ ủy
 * quyền dù nút Lưu đã khóa chống xóa mù. Options rỗng/id
 * hỏng chặn trước fetch, 0 POST.
 */
export async function authAllButtonOrgs(
  fetchFn: ModuleButtonFetch,
  keyValue: string,
  all: boolean,
  options: OrgOption[],
): Promise<string> {
  if (options.length === 0) {
    throw new Error(
      'Danh sách cơ sở chưa nạp được, chưa thể lưu ủy quyền. Vui lòng tải lại rồi thử lại.',
    );
  }
  if (options.some((o) => !orgIdText(o.id) || orgIdText(o.id) !== o.id)) {
    throw new Error(MALFORMED);
  }
  return bffAck(fetchFn, {
    action: all
      ? 'ModuleButton_AuthAllOrganize'
      : 'ModuleButton_AuthCancelAllOrganize',
    keyValue: requireId(keyValue),
  });
}

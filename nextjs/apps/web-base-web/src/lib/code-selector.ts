/**
 * dot-1515 — selector mã nghiệp vụ cho form CRUD BaseWeb (residual
 * dot-1506: form còn nhập tay jx/dlCode/sfdlCode/sfflCode).
 *
 * Bằng chứng gốc .NET (form/selector/action đều đã trong
 * BASE_READ_ACTIONS, không mở rộng allowlist):
 * - jx (SysMedicine/SysMedicineAdd.cshtml): ô jxmc floating selector
 *   /SysMedicineFormulation/GetListSelectJson, chọn ghi jx=jxCode,
 *   hiện jxmc; repo GetValidList xt_ypjx zt='1' {jxCode, jxmc}.
 * - dlCode (thuốc, cùng form): <select required> bindSelect
 *   /ChargeCategory/GetTreeSelectJson?organizeId=<org bản ghi>, mặc
 *   định treeidFieldName="Code" → node {id=dlCode, text=dlmc,
 *   value=dlCode, parentId=dlCode cha}.
 * - sfdlCode (SysChargeItem/Form.cshtml): <select required> bindSelect
 *   cùng ChargeCategory_GetTreeSelectJson như dlCode.
 * - sfflCode (RehabChargeItem/Form.cshtml): <select required>
 *   bindSelect /RehabChargeItem/GetsfflBindSelect?OrganizeId=<org>;
 *   backend Node(Code, Name, Code, "0") → {id=Code, text=Name,
 *   value=Code, parentId="0"}.
 * - zxks (dot-1533, SysChargeItem/Form.cshtml): <select> không
 *   required bindSelect /Department/GetTreeSelectJson?organizeId=
 *   <org>, mặc định treeidFieldName="Code" → node {id=Code khoa,
 *   text=Name khoa}; action đã allowlist, chi tiết đã tra tên
 *   dot-1433 nhưng form CRUD chưa có field. Chọn rỗng khi sửa
 *   xóa thật qua null tường minh (isCodeSelectorCleared).
 * - sqlx (dot-1543, SysChargeItem/Form.cshtml "Loại đăng ký"):
 *   <select> không required bindSelect /ItemsData/GetSelectJson
 *   param code="ExamTypeID" → node {id=Code, text=Name} mục
 *   Sys_ItemsDetail zt='1' (org '*' hoặc org phiên); action
 *   ItemsData_GetSelectJson đã allowlist 'rows'. Chọn rỗng khi
 *   sửa xóa thật null tường minh như zxks.
 * - zdlx (dot-1552, SysDiagnosis/Form.cshtml Base.Web "Loại chẩn
 *   đoán"): <select> không required bindSelect
 *   /ItemsData/GetSelectJson param code="DiagnosisType" → node
 *   {id=Code, text=Name} như sqlx; CRUD Next trước đây chưa có
 *   field zdlx lẫn icd10fjm (form/grid gốc đều có). Chọn rỗng khi
 *   sửa xóa thật null tường minh như zxks/sqlx.
 * - ybksbm (dot-1829, Department/Form.cshtml HOSP.Web "Mã khoa
 *   quốc gia"): ô text tùy chọn + floating selector
 *   /ItemsData/GetSelectJson code="Occupation" (caption "Khoa
 *   quốc gia", cột id/text, chọn ghi ybksbm=data-id) như sqlx/zdlx
 *   {id=Code, text=Name}; action đã allowlist 'rows'. Trước đây
 *   form Next nhập tay mã (dot-1613). Chọn rỗng khi sửa xóa thật
 *   null tường minh như zxks/sqlx ('ybksbm' trong allowlist
 *   null-clear base-actions từ dot-1842 fix-forward verify
 *   dot-1829); mã cũ ngoài danh sách giữ nguyên fail-soft.
 * - CategoryCode (dot-1543, Organize/Form.cshtml "Phân loại"):
 *   <select required> bindSelect /ItemsData/GetSelectJson param
 *   code="OrganizeType" (không phân biệt tổ chức) → {id=Code,
 *   text=Name}; grid gốc Index.cshtml hiện tên phân loại qua
 *   dataItems['OrganizeType']. Trước đây form Next nhập tay mã.
 * - kzr_gh/hsz_gh/kfzlsz_gh (dot-1604, Ward/Form.cshtml HOSP.Web
 *   "Trưởng khoa"/"Y tá trưởng"/"Trưởng kỹ thuật viên phục hồi
 *   chức năng"): floating selector /Ward/Selectzccx xz=1/2/3 chọn
 *   ghi gh nhân viên (zc zrys/hsz/zlsz, zt='1', cùng tổ chức);
 *   action Ward_Selectzccx đã allowlist 'rows' sẵn, trả Getcz
 *   {gh, Name, zc}. Grid gốc hiện 3 cột này và SELECT list nạp
 *   staff.Name alias đúng 3 field (cột hiện tên; form sửa nạp mã
 *   gh thật qua Ward_GetFormJson FindEntity). Tùy chọn như gốc:
 *   chọn rỗng khi sửa xóa thật null tường minh.
 * - mzprintreportcode/mzprintbillcode/reportdlcode (dot-1635,
 *   ChargeCategory/Form.cshtml): <select> không required bindSelect
 *   ChargeCategory_GetTreeSelectJson (dlCode) như sfdlCode, form-only.
 * - mrpc/mryf/ypflCode/zbbz/yptssx/tsypbz (dot-1635,
 *   SysMedicineAdd.cshtml): tần suất GetPcSelectJson {id,text}, cách
 *   dùng GetUsageFloat {yfCode,yfmc}, phân loại thuốc
 *   SysMedicineClassification_GetListSelectJson {ypflCode,ypflmc},
 *   đấu thầu/thuộc tính/đặc biệt ItemsData_GetSelectJson code
 *   MedicineTenderMethod/XT_YP_TSSX/tsypbz {id,text}; đều form-only
 *   không required như gốc, chọn rỗng khi sửa xóa thật null tường minh.
 * Payload giữ nguyên: value gửi lên vẫn là mã (jxCode/dlCode/Code)
 * đúng field cũ; chỉ nhãn hiển thị đổi thành tên. Mã của mục zt='0'
 * không có trong GetValidList nên khi sửa giữ lựa chọn hiện tại
 * (fail-soft), không ép đổi, không hiện GUID thô.
 */

export interface CodeSelectorOption {
  /** Mã nghiệp vụ thật — giá trị gửi lên đúng field cũ. */
  value: string;
  /** Nhãn select: "Tên (mã)", cây thì thụt cấp "— Tên (mã)". */
  label: string;
  name: string;
  parentId: string;
  depth: number;
}

export interface CodeSelectorSpec {
  action: string;
  params?: Record<string, string>;
  /** Field chứa mã theo thứ tự ưu tiên (entity jxCode / node id). */
  valueFields: string[];
  /** Field chứa tên theo thứ tự ưu tiên (entity jxmc / node text). */
  labelFields: string[];
  /** Node cây có parentId là mã cha (ChargeCategory/Rehab) → thụt cấp. */
  tree?: boolean;
}

function clean(v: unknown): string {
  // dot-2050: mã/tên option object/bool/không hữu hạn -> '' (pick
  // lùi field kế / bỏ dòng) thay option '[object Object]' chọn rồi
  // lưu mã ma; chuỗi trim + số hữu hạn như cũ.
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

function pick(rec: Record<string, unknown>, fields: readonly string[]): string {
  for (const f of fields) {
    const s = clean(rec[f]);
    if (s) return s;
  }
  return '';
}

/**
 * Vòng 51 S4 — typed fail-closed cho họ selector mã nghiệp vụ này.
 * Trước đây parseCodeSelectorOptions fail-soft im lặng: payload
 * không phải mảng -> [] như danh sách rỗng thật (caller đặt trạng
 * thái 'ready'), dòng thiếu mã/tên hoặc không phải bản ghi bị bỏ,
 * field mã/tên/parentId sai kiểu bị clean() ép '' rồi lùi field dự
 * phòng, trùng mã khác tên/cha bị giấu. Người dùng vì vậy có thể
 * lưu bản ghi với danh sách chọn đã hỏng/thiếu mà không biết.
 * Caller duy nhất BaseCrudClient.loadCodeSelectors đã có sẵn
 * try/catch: lỗi -> options [] + trạng thái 'error' + nút tải lại,
 * giữ mã cũ, không rơi về nhập tay — nên parser ném lỗi khi payload
 * lệch spec là đúng trạng thái lỗi đã thiết kế (đã nối caller qua
 * chính hàm lib này, không cần sửa component).
 * Giá trị thật giữ nguyên: [] -> [], mã số 0 -> '0', parentId
 * 0/'0'/null/thiếu -> '' (gốc), field null/thiếu/undefined/rỗng
 * vẫn lùi field dự phòng, trùng mã giống hệt (cùng tên + cha) gộp
 * một, parentId lạ/tự trỏ/chu trình vẫn coi như gốc không mất node,
 * field lạ của entity (jxId, zc, …) bỏ qua như cũ.
 */
const CODE_SELECTOR_ERR = 'Dữ liệu danh sách chọn mã không hợp lệ';

function invalidCodeSelector(): never {
  throw new Error(CODE_SELECTOR_ERR);
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const proto: unknown = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

/** Field mã/tên strict: thiếu/null -> null; sai kiểu -> lỗi rõ. */
function cleanStrict(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return invalidCodeSelector();
}

/**
 * Lấy giá trị từ chuỗi field dự phòng: mọi field có mặt phải đúng
 * kiểu (kể cả field không được chọn — không che payload hỏng bằng
 * field còn tốt); hai field cùng có giá trị khác nhau là danh tính
 * mơ hồ (vd node id != value khi hợp đồng gốc id=value=mã) -> lỗi.
 */
function pickStrict(rec: Record<string, unknown>, fields: readonly string[]): string {
  let found = '';
  for (const f of fields) {
    if (!(f in rec)) continue;
    const s = cleanStrict(rec[f]);
    if (!s) continue;
    if (found && found !== s) invalidCodeSelector();
    found = s;
  }
  return found;
}

function assertSpecFields(fields: unknown): asserts fields is readonly string[] {
  if (!Array.isArray(fields) || fields.length === 0) invalidCodeSelector();
  const seen = new Set<string>();
  for (const f of fields as unknown[]) {
    if (typeof f !== 'string' || !f.trim() || seen.has(f)) invalidCodeSelector();
    seen.add(f);
  }
}

/**
 * Rows entity/node → options, typed fail-closed (vòng 51 S4, xem
 * ghi chú trên): payload lệch spec ném Error(CODE_SELECTOR_ERR)
 * thay vì []/bỏ dòng im lặng. Cây: cha trước con, thụt cấp theo
 * depth; parentId lạ/tự trỏ/chu trình → coi như gốc, không mất node.
 */
export function parseCodeSelectorOptions(
  data: unknown,
  spec: Pick<CodeSelectorSpec, 'valueFields' | 'labelFields' | 'tree'>,
): CodeSelectorOption[] {
  if (!spec || typeof spec !== 'object') invalidCodeSelector();
  assertSpecFields(spec.valueFields);
  assertSpecFields(spec.labelFields);
  if (spec.tree !== undefined && typeof spec.tree !== 'boolean') invalidCodeSelector();
  if (!Array.isArray(data)) invalidCodeSelector();
  // Mảng thưa (lỗ) hoặc gắn thuộc tính riêng không phải payload JSON
  // thật từ máy chủ: báo lỗi thay vì bỏ qua phần tử ma.
  for (const key of Object.keys(data)) {
    const i = Number(key);
    if (!Number.isInteger(i) || i < 0 || i >= data.length || String(i) !== key) {
      invalidCodeSelector();
    }
  }
  interface Node { value: string; name: string; parentId: string }
  const nodes: Node[] = [];
  const byValue = new Map<string, Node>();
  for (let i = 0; i < data.length; i++) {
    if (!(i in data)) invalidCodeSelector();
    const raw: unknown = data[i];
    if (!isPlainRecord(raw)) invalidCodeSelector();
    const value = pickStrict(raw, spec.valueFields);
    const name = pickStrict(raw, spec.labelFields);
    if (!value || !name) invalidCodeSelector();
    const parentRaw = spec.tree ? pickStrict(raw, ['parentId', 'ParentId']) : '';
    const parentId = parentRaw === '0' ? '' : parentRaw;
    const prev = byValue.get(value);
    if (prev) {
      // Trùng mã nhưng khác tên/cha là danh tính mơ hồ: lỗi rõ thay
      // vì bỏ mã/giữ dòng đầu và giấu dòng còn lại.
      if (prev.name !== name || prev.parentId !== parentId) invalidCodeSelector();
      continue;
    }
    const node: Node = { value, name, parentId };
    nodes.push(node);
    byValue.set(value, node);
  }
  const live = nodes;
  const children = new Map<string, Node[]>();
  const roots: Node[] = [];
  for (const node of live) {
    const parent =
      node.parentId && node.parentId !== node.value ? byValue.get(node.parentId) : undefined;
    if (parent) {
      const list = children.get(parent.value) ?? [];
      list.push(node);
      children.set(parent.value, list);
    } else {
      roots.push(node);
    }
  }
  const out: CodeSelectorOption[] = [];
  const seen = new Set<string>();
  const walk = (node: Node, depth: number) => {
    if (seen.has(node.value)) return;
    seen.add(node.value);
    out.push({
      value: node.value,
      label: `${'— '.repeat(depth)}${node.name} (${node.value})`,
      name: node.name,
      parentId: node.parentId,
      depth,
    });
    for (const child of children.get(node.value) ?? []) walk(child, depth + 1);
  };
  for (const root of roots) walk(root, 0);
  for (const node of live) if (!seen.has(node.value)) walk(node, 0);
  return out;
}

export function isKnownCode(options: readonly CodeSelectorOption[], code: unknown): boolean {
  const s = clean(code);
  return s !== '' && options.some((o) => o.value === s);
}

/** Cột bảng: "Tên (mã)" khi tra được; lạ/lỗi lookup giữ mã; rỗng → —. */
export function codeDisplayLabel(options: readonly CodeSelectorOption[], code: unknown): string {
  const s = clean(code);
  if (!s) return '—';
  const found = options.find((o) => o.value === s);
  if (!found || found.name === s) return s;
  return `${found.name} (${s})`;
}

/**
 * Chặn trước POST khi giá trị MỚI đổi sang mã không thuộc selector
 * (kể cả lookup lỗi/rỗng mà somehow đổi được). Giữ nguyên mã cũ
 * ngoài danh sách (zt='0'/dữ liệu cũ) hoặc chọn rỗng (required do
 * luật required cũ xử lý) thì không chặn — fail-soft giữ mã cũ.
 */
export function isUnknownChangedCode(
  options: readonly CodeSelectorOption[],
  initial: unknown,
  current: unknown,
): boolean {
  const v = clean(current);
  if (!v || v === clean(initial)) return false;
  return !isKnownCode(options, v);
}

/**
 * dot-1525 — selector checkbox nhiều mã cho rowAction (residual
 * dot-1515: prompt yfCode nhập tay 1 mã). Bằng chứng gốc:
 * SysMedicineFormulation/CorrelationUsage.cshtml là cây checkbox
 * showcheck=true nạp /SysMedicineFormulation/GetDosageTree?jxCode=
 * <jxCode dòng>, submit postData.yfCode =
 * String(tree.getCheckedValues()) (chuỗi mã ngăn phẩy, rỗng =
 * bỏ hết liên hệ) tới submitUsage?jxCode=<jxCode>. Backend API
 * SysMedicineFormulation_GetDosageTree (đã allowlist 'any') trả
 * node {id=yfId, text=yfmc, value=yfCode, checkstate=số lần mã
 * có trong liên hệ hiện tại} cho cách dùng zt='1';
 * SysMedicineFormulation_SubmitUsage (đã allowlist 'ack') đọc
 * jxCode + yfCode (PList) rồi repo xóa/ghi lại theo jxCode.
 * Payload giữ nguyên: gửi mã yfCode ngăn phẩy đúng field cũ,
 * chỉ nhãn checkbox hiện tên. Cách dùng zt='0' không có trong
 * cây gốc nên lưu sẽ ghi đúng tập đã chọn như gốc (UI ghi rõ).
 */
export interface CheckedCodeOption {
  /** Mã nghiệp vụ thật — giá trị gửi lên đúng field cũ. */
  value: string;
  /** Nhãn checkbox: "Tên (mã)". */
  label: string;
  name: string;
  /** Đang liên hệ hiện tại (checkstate gốc > 0). */
  checked: boolean;
}

function isCheckedState(v: unknown): boolean {
  // dot-2099: checkstate gốc là số đếm int — Number() trần nhận
  // [1]/'0x1'/'1e0'/'+1'/'1.0'/0.5 thành đã-liên-hệ giả rồi lưu
  // ghi lại quan hệ không có thật (mẫu isHeldCheckstate dot-2092);
  // bool true của trường checked vẫn là đã chọn thật.
  if (v === true) return true;
  if (typeof v === 'number') return Number.isSafeInteger(v) && v > 0;
  if (typeof v === 'string') {
    const t = v.trim();
    return /^\d+$/.test(t) && /[1-9]/.test(t);
  }
  return false;
}

/**
 * Node cây checkbox → options. Thiếu mã/tên bị bỏ; trùng mã cùng
 * tên gộp một mục (checked = OR); trùng mã khác tên là mơ hồ →
 * bỏ mã đó (không hiện tên có thể sai, mirror parse ở trên).
 * Shape lạ → [] (UI fail-soft: lỗi tải thì không cho lưu, tránh
 * xóa liên hệ vì danh sách rỗng giả).
 */
export function parseCheckedCodeOptions(
  data: unknown,
  spec: Pick<CodeSelectorSpec, 'valueFields' | 'labelFields'>,
): CheckedCodeOption[] {
  if (!Array.isArray(data)) return [];
  const byValue = new Map<string, CheckedCodeOption>();
  const ambiguous = new Set<string>();
  const out: CheckedCodeOption[] = [];
  for (const raw of data) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as Record<string, unknown>;
    const value = pick(rec, spec.valueFields);
    const name = pick(rec, spec.labelFields);
    if (!value || !name || ambiguous.has(value)) continue;
    const checked = isCheckedState(rec.checkstate ?? rec.checkState ?? rec.checked);
    const prev = byValue.get(value);
    if (prev) {
      if (prev.name !== name) {
        byValue.delete(value);
        ambiguous.add(value);
        const i = out.indexOf(prev);
        if (i >= 0) out.splice(i, 1);
      } else if (checked) {
        prev.checked = true;
      }
      continue;
    }
    const opt: CheckedCodeOption = { value, label: `${name} (${value})`, name, checked };
    byValue.set(value, opt);
    out.push(opt);
  }
  return out;
}

/**
 * dot-1533 — bản strict cho panel checkbox (lỗ dot-1525): shape
 * hỏng phải là lỗi tải, không phải danh sách rỗng giả. Non-array
 * (null/object/…) hoặc mảng không rỗng mà parse ra 0 options
 * (node hỏng/thiếu mã-tên/trùng mã mơ hồ hết) → null để UI vào
 * error + khóa Lưu; mảng [] thật (cây gốc không có cách dùng
 * zt='1' nào) vẫn là [] hợp lệ → ready, lưu '' đúng gốc.
 */
export function checkedCodeOptionsOrNull(
  data: unknown,
  spec: Pick<CodeSelectorSpec, 'valueFields' | 'labelFields'>,
): CheckedCodeOption[] | null {
  if (!Array.isArray(data)) return null;
  // dot-3372: bản strict trước đây chỉ chặn khi parse ra 0 options —
  // mảng trộn dòng thật + dòng rác/trùng mã mơ hồ/checkstate hỏng
  // vẫn ready với danh sách thiếu, Lưu ghi lại tập liên hệ thiếu
  // (xóa liên hệ của dòng bị bỏ lặng). Nay mọi dòng đều phải đúng
  // spec node {mã, tên, checkstate int Count >= 0 / chuỗi nguyên /
  // bool}: dòng không phải object, thiếu mã/tên, trùng mã khác tên
  // hoặc checkstate có mặt mà hỏng -> null (error + khóa Lưu).
  // [] thật, checkstate 0 thật và trùng mã cùng tên (gộp OR) giữ.
  const nameByValue = new Map<string, string>();
  for (const raw of data) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const rec = raw as Record<string, unknown>;
    const value = pick(rec, spec.valueFields);
    const name = pick(rec, spec.labelFields);
    if (!value || !name) return null;
    const prevName = nameByValue.get(value);
    if (prevName !== undefined && prevName !== name) return null;
    nameByValue.set(value, name);
    const state = [rec.checkstate, rec.checkState, rec.checked].find(
      (v) => v !== undefined,
    );
    if (state !== undefined) {
      const valid =
        typeof state === 'boolean' ||
        (typeof state === 'number' && Number.isSafeInteger(state) && state >= 0) ||
        (typeof state === 'string' && /^\d+$/.test(state.trim()));
      if (!valid) return null;
    }
  }
  return parseCheckedCodeOptions(data, spec);
}

/**
 * dot-1533 — xóa thật mã selector tùy chọn khi sửa (zxks khoa
 * thực hiện mặc định, form gốc SysChargeItem select không
 * required bindSelect Department/GetTreeSelectJson — action đã
 * allowlist; dot-1543 sqlx loại đăng ký cùng form, select không
 * required bindSelect ItemsData/GetSelectJson ExamTypeID;
 * dot-1552 zdlx loại chẩn đoán SysDiagnosis DiagnosisType):
 * chọn rỗng mà mã cũ có thật → gửi null tường minh
 * (backend Ent overlay: vắng mặt giữ cũ, null mới xóa; mirror
 * dot-1496 ParentId). Tạo mới/required/mã cũ đã rỗng/vẫn chọn
 * mã → không phải xóa, payload giữ nguyên.
 */
export function isCodeSelectorCleared(
  editingId: unknown,
  required: boolean | undefined,
  initial: unknown,
  current: unknown,
): boolean {
  if (!clean(editingId) || required) return false;
  if (!clean(initial)) return false;
  return clean(current) === '';
}

/**
 * Tập mã đã chọn → chuỗi payload ngăn phẩy theo thứ tự options
 * gốc, chỉ mã thuộc danh sách (mã lạ bị loại), khử trùng. Rỗng
 * → '' đúng gốc (bỏ hết liên hệ), không ép required như prompt cũ.
 */
export function checkedCodesPayload(
  options: readonly CheckedCodeOption[],
  selected: Iterable<string>,
): string {
  const sel = new Set([...selected].map((s) => clean(s)).filter(Boolean));
  return options.filter((o) => sel.has(o.value)).map((o) => o.value).join(',');
}

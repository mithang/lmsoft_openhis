/**
 * dot-2401 (review vòng 8B, A189/A193/A196 + A187/A188/A190/A191/
 * A192/A194/A195): quản lý báo cáo (ReportManagement), đối chiếu Web
 * MVC gốc ReportManagementController + Views/ReportManagement/
 * {Index,Form,MianForm}.cshtml + SysReportDmnService:
 * - Index: cây GetReportTree {keyword, ReportType mặc định "1"
 *   (""=tất cả, "1"=chương trình, "2"=truy vấn)}; nút gốc
 *   parentId=null chỉ thêm báo cáo chính (ReportMainAdd Id); dòng
 *   chính ismx="0" thêm chi tiết (ReportAdd Id) + xóa chính
 *   ReportDelMain {ReportId:Id}; dòng chi tiết ismx!="0" Bật/Vô hiệu
 *   ReportStopOrON {ReportId:ismx, ReportStatus:"1"/"0"} theo isty
 *   ("0" hiện [Dừng]), Sửa Form Type=update, Xóa ReportDel
 *   {ReportId:ismx}. Chạy/thiết kế gốc là iframe ReportUrl ngoài —
 *   cổng mới chưa có cấu hình, BLOCKED explicit, không nút giả.
 * - MianForm (thêm chính): GetReportMXTree {ReportId} nạp SystemName
 *   disabled + SystemCode ẩn; HospitalCode select
 *   Organize/GetChildTreeSelectJson bắt buộc ("Vui lòng chọn bệnh
 *   viện"), ReportType 1/2, ReportName, px -> SubmitFormMain
 *   entity{ReportID,HospitalCode,SystemName,SystemCode,ReportType,
 *   ReportName,px} (service tự sinh ReportCode, ParentId=ReportID).
 * - Form thêm chi tiết: GetReportMXTree {ReportId:Id chính} nạp
 *   ReportName cha/ReportCode disabled + SystemCode ẩn;
 *   HospitalCode select bắt buộc, Name* -> SubmitForm (không Type)
 *   entity{ReportID,HospitalCode,ReportName:Name,ReportCode,
 *   SystemCode}. Form sửa chi tiết: GetReportMXData {ReportId:ismx}
 *   nạp Name=ReportName, báo cáo cha=mc disabled, ReportCode
 *   disabled, HospitalCode, SystemCode -> SubmitForm Type=update
 *   (service chỉ sửa HospitalCode + ReportNameDes theo ReportID).
 * HOSP.API BaseController ReportManagement_* + allowlist BFF đã có;
 * GetReportMXData trả VO đơn (FirstOrDefault) nên allowlist khai
 * 'any' như GetReportMXTree, parser ở đây fail-closed. File này là
 * logic thuần + gọi BFF, test mock fetch/fixture, ghi chỉ khi người
 * dùng bấm trên form đã nạp thành công.
 */

export type ReportRowKind = 'root' | 'main' | 'detail';

export interface ReportRow {
  id: string;
  parentId: string | null;
  reportName: string;
  reportCode: string;
  ismx: string;
  isty: string;
  kind: ReportRowKind;
  stopped: boolean;
  depth: number;
}

export interface ReportParentInfo {
  reportCode: string;
  reportName: string;
  systemCode: string;
  systemName: string;
  hospitalCode: string;
}

export interface ReportDetailInfo {
  reportId: string;
  name: string;
  parentName: string;
  reportCode: string;
  systemCode: string;
  hospitalCode: string;
}

export interface HospitalOption {
  value: string;
  label: string;
}

/** Fetch tối thiểu để test mock; component truyền fetch thật của browser. */
export type ReportFetch = (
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
  'Dữ liệu báo cáo trả về không đúng định dạng, chưa thể hiển thị/thao tác';

function identityText(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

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

function positiveIntText(v: string): boolean {
  return /^\d+$/.test(v) && Number.isSafeInteger(Number(v)) && Number(v) > 0;
}

/** Loại dòng đúng formatter Index gốc: parentId null = gốc, ismx="0" = chính, còn lại chi tiết. */
export function classifyRow(row: Pick<ReportRow, 'parentId' | 'ismx'>): ReportRowKind {
  if (row.parentId === null) return 'root';
  return row.ismx === '0' ? 'main' : 'detail';
}

/**
 * Rows GetReportTree (ReortListVO + TreeRow id/parentId/isLeaf) ->
 * cây DFS. Fail-closed: thiếu id, ismx/isty không phải chuỗi nguyên,
 * id chi tiết lệch "mx"+ismx (SQL gốc), tên/mã sai kiểu, trùng id
 * hoặc chu trình cha đều ném lỗi thay vì hiện cây thiếu/sai đích
 * thao tác. Dòng mồ côi (lọc keyword SQL chỉ kèm nút gốc) vẫn hiện
 * ở cấp ngoài cùng như dữ liệu thật, không bị nuốt. [] thật giữ.
 */
export function treeFromRows(data: unknown): ReportRow[] {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const byId = new Map<string, Omit<ReportRow, 'depth'>>();
  for (const row of data) {
    const r = rowRecord(row);
    const id = identityText(r.id) || identityText(r.Id);
    const idAlt = identityText(r.Id);
    if (!id || (idAlt && idAlt !== id)) throw new Error(MALFORMED);
    if (byId.has(id)) throw new Error(MALFORMED);
    const parentRaw = r.parentId;
    const parentId =
      parentRaw === null || parentRaw === undefined
        ? null
        : identityText(parentRaw) || null;
    if (parentRaw !== null && parentRaw !== undefined && !parentId) {
      throw new Error(MALFORMED);
    }
    if (parentId === id) throw new Error(MALFORMED);
    const ismx = identityText(r.ismx);
    const isty = identityText(r.isty);
    const reportName = displayText(r.ReportName);
    const reportCode = displayText(r.ReportCode);
    if (
      !/^\d+$/.test(ismx) ||
      !/^\d+$/.test(isty) ||
      reportName === null ||
      reportCode === null
    ) {
      throw new Error(MALFORMED);
    }
    const kind = classifyRow({ parentId, ismx });
    if (kind === 'detail' && id !== `mx${ismx}`) throw new Error(MALFORMED);
    if (kind !== 'detail' && !positiveIntText(id)) throw new Error(MALFORMED);
    byId.set(id, {
      id,
      parentId,
      reportName,
      reportCode,
      ismx,
      isty,
      kind,
      stopped: kind === 'detail' && isty === '0',
    });
  }
  const children = new Map<string, string[]>();
  const roots: string[] = [];
  for (const row of byId.values()) {
    if (row.parentId !== null && byId.has(row.parentId)) {
      const list = children.get(row.parentId) ?? [];
      list.push(row.id);
      children.set(row.parentId, list);
    } else {
      roots.push(row.id);
    }
  }
  const out: ReportRow[] = [];
  const visited = new Set<string>();
  const walk = (id: string, depth: number) => {
    if (visited.has(id)) throw new Error(MALFORMED);
    visited.add(id);
    const row = byId.get(id);
    if (!row) throw new Error(MALFORMED);
    out.push({ ...row, depth });
    for (const childId of children.get(id) ?? []) walk(childId, depth + 1);
  };
  for (const id of roots) walk(id, 0);
  if (visited.size !== byId.size) throw new Error(MALFORMED);
  return out;
}

/** VO đơn GetReportMXTree {ReportCode,ReportName,SystemCode,SystemName,HospitalCode}. */
export function parentInfoFromRow(data: unknown): ReportParentInfo {
  const r = rowRecord(data);
  const reportCode = displayText(r.ReportCode);
  const reportName = displayText(r.ReportName);
  const systemCode = displayText(r.SystemCode);
  const systemName = displayText(r.SystemName);
  const hospitalCode = displayText(r.HospitalCode);
  if (
    reportCode === null ||
    reportName === null ||
    systemCode === null ||
    systemName === null ||
    hospitalCode === null
  ) {
    throw new Error(MALFORMED);
  }
  return { reportCode, reportName, systemCode, systemName, hospitalCode };
}

/**
 * VO đơn GetReportMXData {ReportID,ReportCode,SystemCode,
 * HospitalCode,ReportName,mc}: ReportID phải khớp ismx đang sửa,
 * lệch là dữ liệu của chi tiết khác -> lỗi, không nạp form sai.
 */
export function detailInfoFromRow(data: unknown, expectedIsmx: string): ReportDetailInfo {
  const r = rowRecord(data);
  const reportId = identityText(r.ReportID);
  const name = displayText(r.ReportName);
  const parentName = displayText(r.mc);
  const reportCode = displayText(r.ReportCode);
  const systemCode = displayText(r.SystemCode);
  const hospitalCode = displayText(r.HospitalCode);
  if (
    !positiveIntText(reportId) ||
    reportId !== expectedIsmx.trim() ||
    name === null ||
    parentName === null ||
    reportCode === null ||
    systemCode === null ||
    hospitalCode === null
  ) {
    throw new Error(MALFORMED);
  }
  return { reportId, name, parentName, reportCode, systemCode, hospitalCode };
}

/** Node Organize_GetChildTreeSelectJson {id,text} -> option Tổ chức. */
export function hospitalOptionsFromRows(data: unknown): HospitalOption[] {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const out: HospitalOption[] = [];
  const seen = new Set<string>();
  for (const row of data) {
    const r = rowRecord(row);
    const value = identityText(r.id);
    const label = identityText(r.text);
    if (!value || !label) throw new Error(MALFORMED);
    if (seen.has(value)) continue;
    seen.add(value);
    out.push({ value, label });
  }
  return out;
}

function requireHospital(hospitalCode: string): string {
  const code = hospitalCode.trim();
  if (!code) throw new Error('Vui lòng chọn bệnh viện');
  return code;
}

/** Payload SubmitFormMain đúng MianForm gốc (entity lồng, Ent<ReortMXListVO>). */
export function buildMainPayload(
  rootId: string,
  parent: ReportParentInfo,
  input: { hospitalCode: string; reportType: string; reportName: string; px: string },
): { entity: Record<string, unknown> } {
  const id = rootId.trim();
  if (!positiveIntText(id)) throw new Error('Vui lòng chọn nút gốc của cây báo cáo.');
  const hospitalCode = requireHospital(input.hospitalCode);
  const reportType = input.reportType.trim();
  if (reportType !== '1' && reportType !== '2') {
    throw new Error('Vui lòng chọn loại báo cáo.');
  }
  const reportName = input.reportName.trim();
  if (!reportName) throw new Error('Vui lòng nhập tên báo cáo.');
  const px = input.px.trim();
  if (!/^\d+$/.test(px) || !Number.isSafeInteger(Number(px))) {
    throw new Error('Thứ tự phải là số nguyên không âm.');
  }
  if (!parent.systemName.trim() || !parent.systemCode.trim()) {
    throw new Error('Chưa nạp được hệ thống của nút gốc, vui lòng mở lại form.');
  }
  return {
    entity: {
      ReportID: Number(id),
      HospitalCode: hospitalCode,
      SystemName: parent.systemName.trim(),
      SystemCode: parent.systemCode.trim(),
      ReportType: reportType,
      ReportName: reportName,
      px,
    },
  };
}

export type DetailSubmitInput =
  | {
      mode: 'add';
      reportId: string;
      parent: ReportParentInfo;
      hospitalCode: string;
      name: string;
    }
  | {
      mode: 'update';
      detail: ReportDetailInfo;
      hospitalCode: string;
      name: string;
    };

/**
 * Payload SubmitForm đúng Form gốc: thêm không Type (ReportID = Id
 * dòng chính, ReportCode/SystemCode lấy từ GetReportMXTree của cha),
 * sửa Type="update" cấp cao nhất (API P(r,"Type")) + ReportID=ismx.
 */
export function buildDetailPayload(
  input: DetailSubmitInput,
): { Type?: string; entity: Record<string, unknown> } {
  const hospitalCode = requireHospital(input.hospitalCode);
  const name = input.name.trim();
  if (!name) throw new Error('Vui lòng nhập tên');
  if (input.mode === 'add') {
    const id = input.reportId.trim();
    if (!positiveIntText(id)) throw new Error('Vui lòng chọn báo cáo chính.');
    const reportCode = input.parent.reportCode.trim();
    const systemCode = input.parent.systemCode.trim();
    if (!reportCode || !systemCode) {
      throw new Error('Chưa nạp được mã báo cáo của báo cáo chính, vui lòng mở lại form.');
    }
    return {
      entity: {
        ReportID: Number(id),
        HospitalCode: hospitalCode,
        ReportName: name,
        ReportCode: reportCode,
        SystemCode: systemCode,
      },
    };
  }
  const id = input.detail.reportId.trim();
  if (!positiveIntText(id)) throw new Error('Vui lòng chọn báo cáo chi tiết.');
  return {
    Type: 'update',
    entity: {
      ReportID: Number(id),
      HospitalCode: hospitalCode,
      ReportName: name,
      ReportCode: input.detail.reportCode.trim(),
      SystemCode: input.detail.systemCode.trim(),
    },
  };
}

/** Ack ghi BFF {result:{message}}: message "" là thành công thật (OkOrFail). */
export function ackMessageFromData(data: unknown): string {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Chưa xác nhận được kết quả thao tác, vui lòng tải lại cây báo cáo.');
  }
  const r = data as Record<string, unknown>;
  const result = r.result;
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error('Chưa xác nhận được kết quả thao tác, vui lòng tải lại cây báo cáo.');
  }
  const message = (result as Record<string, unknown>).message;
  if (typeof message !== 'string') {
    throw new Error('Chưa xác nhận được kết quả thao tác, vui lòng tải lại cây báo cáo.');
  }
  return message.trim() || 'Thao tác thành công.';
}

async function bffData(
  fetchFn: ReportFetch,
  input: string,
  init?: Parameters<ReportFetch>[1],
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

function bffGet(fetchFn: ReportFetch, action: string, params: Record<string, string>) {
  const qs = new URLSearchParams({ action, ...params });
  return bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
}

function bffPost(fetchFn: ReportFetch, action: string, payload: Record<string, unknown>) {
  return bffData(fetchFn, '/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
}

/** A187: cây báo cáo theo tên + loại (gốc mặc định ReportType="1"). */
export async function fetchTree(
  fetchFn: ReportFetch,
  keyword: string,
  reportType: string,
): Promise<ReportRow[]> {
  const type = reportType.trim();
  if (type !== '' && type !== '1' && type !== '2') {
    throw new Error('Loại báo cáo không hợp lệ.');
  }
  return treeFromRows(
    await bffGet(fetchFn, 'ReportManagement_GetReportTree', {
      keyword: keyword.trim(),
      ReportType: type,
    }),
  );
}

/** A189: thông tin cha cho form thêm chính/chi tiết. */
export async function fetchParentInfo(
  fetchFn: ReportFetch,
  reportId: string,
): Promise<ReportParentInfo> {
  const id = reportId.trim();
  if (!positiveIntText(id)) throw new Error('Vui lòng chọn báo cáo trên cây.');
  return parentInfoFromRow(
    await bffGet(fetchFn, 'ReportManagement_GetReportMXTree', { ReportId: id }),
  );
}

/** A188: thông tin chi tiết cho form sửa (ReportId=ismx). */
export async function fetchDetailInfo(
  fetchFn: ReportFetch,
  ismx: string,
): Promise<ReportDetailInfo> {
  const id = ismx.trim();
  if (!positiveIntText(id)) throw new Error('Vui lòng chọn báo cáo chi tiết.');
  return detailInfoFromRow(
    await bffGet(fetchFn, 'ReportManagement_GetReportMXData', { ReportId: id }),
    id,
  );
}

/** Select Tổ chức của Form/MianForm gốc (Organize/GetChildTreeSelectJson). */
export async function fetchHospitalOptions(
  fetchFn: ReportFetch,
): Promise<HospitalOption[]> {
  return hospitalOptionsFromRows(
    await bffGet(fetchFn, 'Organize_GetChildTreeSelectJson', {}),
  );
}

/** A195: thêm báo cáo chính dưới nút gốc. */
export async function submitMain(
  fetchFn: ReportFetch,
  rootId: string,
  parent: ReportParentInfo,
  input: { hospitalCode: string; reportType: string; reportName: string; px: string },
): Promise<string> {
  const payload = buildMainPayload(rootId, parent, input);
  return ackMessageFromData(
    await bffPost(fetchFn, 'ReportManagement_SubmitFormMain', payload),
  );
}

/** A196: thêm/sửa báo cáo chi tiết. */
export async function submitDetail(
  fetchFn: ReportFetch,
  input: DetailSubmitInput,
): Promise<string> {
  const payload = buildDetailPayload(input);
  return ackMessageFromData(
    await bffPost(fetchFn, 'ReportManagement_SubmitForm', payload),
  );
}

/** A193: xóa báo cáo chi tiết (ReportId=ismx, zt=0). */
export async function deleteDetail(
  fetchFn: ReportFetch,
  ismx: string,
): Promise<string> {
  const id = ismx.trim();
  if (!positiveIntText(id)) throw new Error('Vui lòng chọn báo cáo chi tiết.');
  return ackMessageFromData(
    await bffPost(fetchFn, 'ReportManagement_ReportDel', { ReportId: id }),
  );
}

/** A194: xóa báo cáo chính (ReportId=Id dòng chính, zt=0). */
export async function deleteMain(
  fetchFn: ReportFetch,
  reportId: string,
): Promise<string> {
  const id = reportId.trim();
  if (!positiveIntText(id)) throw new Error('Vui lòng chọn báo cáo chính.');
  return ackMessageFromData(
    await bffPost(fetchFn, 'ReportManagement_ReportDelMain', { ReportId: id }),
  );
}

/** A192: Bật ("1")/Vô hiệu ("0") báo cáo chi tiết. */
export async function setDetailStatus(
  fetchFn: ReportFetch,
  ismx: string,
  status: string,
): Promise<string> {
  const id = ismx.trim();
  if (!positiveIntText(id)) throw new Error('Vui lòng chọn báo cáo chi tiết.');
  if (status !== '0' && status !== '1') throw new Error('Trạng thái báo cáo không hợp lệ.');
  return ackMessageFromData(
    await bffPost(fetchFn, 'ReportManagement_ReportStopOrON', {
      ReportId: id,
      ReportStatus: status,
    }),
  );
}

/**
 * dot-2566 review vòng 89 slice 3 (X-22/X-23, họ ReportManagement
 * A187-A196 PARTIAL chưa phủ — tránh dot-2547 sanitize toàn cục và
 * dot-2562 Role/User): 5 action ghi ReportManagement trong
 * allowlist BFF (SubmitForm/SubmitFormMain/ReportStopOrON/
 * ReportDel/ReportDelMain) trước đây không có validator, đi
 * đường generic của base-bff. Đối chiếu gốc: MianForm.cshtml bắt
 * buộc Tổ chức* (HospitalCode select, alert "Vui lòng chọn bệnh
 * viện") + Loại báo cáo* (ReportType 1 chương trình/2 truy vấn),
 * Tên hệ thống/Tên báo cáo/Thứ tự class required (SystemName
 * disabled + SystemCode ẩn nạp từ GetReportMXTree nút gốc,
 * ReportID = Id nút gốc); Form.cshtml bắt buộc Tổ chức* + Tên*
 * (Name -> ReportName), ReportName cha disabled + ReportCode/
 * SystemCode nạp từ cha, ReportID = Id dòng chính (thêm) hoặc
 * ismx (sửa, Type="update"). HOSP.API BaseController.Sys2.cs
 * Ent<ReortMXListVO> không Require trường nào, P(r,"Type")/
 * P(r,"ReportId")/P(r,"ReportStatus") đọc phẳng không phân biệt
 * hoa/thường (mảng -> csv, bool -> true/false); service
 * SysReportDmnService SubmitFormMain int.Parse(ReportType/px)
 * và Insert Sys_Report thẳng (thiếu required = null, ParentId =
 * ReportID bất kỳ kể cả 0/âm thành nút gốc giả/mồ côi),
 * SubmitForm Type khác "update" (kể cả gõ sai) rơi nhánh Insert
 * tạo trùng, thêm mới thiếu ReportCode/SystemCode/HospitalCode/
 * ReportName tạo Sys_ReportTemplate mồ côi không join được cây
 * GetReportTree, sửa chỉ chép HospitalCode/ReportNameDes theo
 * ReportID (thiếu = ghi đè null, ReportID lạ = NRE), ReportStop
 * int.Parse ReportId/ReportStatus ghi thẳng trạng thái bất kỳ
 * (vd "9"), ReportDel/ReportDelMain int.Parse(ReportId) + NRE
 * khi không thấy bản ghi. UI Next report.ts đã chặn phía client
 * nhưng gọi thẳng /api/base bỏ qua được.
 *
 * Audit/identity: ReortMXListVO không có CreatorCode/
 * LastModifierCode/CreateTime/LastModifyTime — service tự đóng
 * từ OperatorProvider.GetCurrent().UserCode + DateTime.Now khi
 * Insert/Update/xóa mềm; entity client khai kèm trường audit/
 * identity/entity-only (zt/ReportStatus/Content/ParentId/
 * TemplateID/mc/ly...) trước đây lọt nguyên qua BFF tới Ent
 * (sanitize toàn cục dot-2547/2553 chỉ cắt một phần). Validator
 * allowlist đúng trường VO từng form, cắt phần còn lại
 * fail-closed; HospitalCode là select Tổ chức của form gốc
 * (tham số nghiệp vụ, không phải identity phiên) nên giữ —
 * kể cả "*" wildcard dữ liệu gốc nạp lại khi sửa, residual ghi
 * docs/validation-audit-matrix.md, không tự quyết nghiệp vụ.
 *
 * Quy ước như tiền lệ validator họ khác: khóa khác hoa/thường
 * vẫn nhận như Ent/P gốc nhưng hai khóa cùng trường lệch giá
 * trị = mơ hồ, chặn; chuỗi trim tại chỗ; ReportID/ReportId
 * nguyên dương int32 (số hoặc chuỗi số, chuẩn hóa); px nếu có
 * nguyên không âm int32, rỗng/vắng = bỏ như service gốc để
 * null (không chặt hơn gốc); sửa chi tiết ReportCode/SystemCode
 * rỗng nạp lại từ dữ liệu cũ vẫn qua vì service sửa không dùng
 * hai trường này. Hàm sửa payload đã sanitize, trả lỗi tiếng
 * Việt hoặc null khi hợp lệ; action ngoài họ trả null.
 */

import { hasFoldedAliasKey, isBadKeyText } from './alias-guard';

const MAIN_FIELDS = new Set([
  'reportid',
  'hospitalcode',
  'systemname',
  'systemcode',
  'reporttype',
  'reportname',
  'px',
]);

const DETAIL_FIELDS = new Set([
  'reportid',
  'hospitalcode',
  'reportname',
  'reportcode',
  'systemcode',
]);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/** Số nguyên dương int32 từ số/chuỗi số; null khi lệch dạng. */
function positiveInt32(v: unknown): number | null {
  if (typeof v === 'number') {
    return Number.isInteger(v) && v > 0 && v <= 2147483647 ? v : null;
  }
  if (typeof v === 'string' && /^\d+$/.test(v.trim())) {
    const n = Number(v.trim());
    return n > 0 && n <= 2147483647 ? n : null;
  }
  return null;
}

/**
 * Trường text bắt buộc trong entity: mọi khóa khác hoa/thường
 * phải cùng một giá trị chuỗi không rỗng sau trim (Ent gốc nhận
 * khóa khác case; lệch nhau = mơ hồ). Trả lỗi hoặc null.
 */
function requireText(
  entity: Record<string, unknown>,
  lowerName: string,
  label: string,
  isCode = false,
): string | null {
  const keys = matchingKeys(entity, lowerName);
  if (keys.length === 0) return `Vui lòng nhập ${label}`;
  let seen: string | null = null;
  for (const key of keys) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return `Vui lòng nhập ${label}`;
    }
    const trimmed = value.trim();
    // dot-2662: mã join cây (Hospital/System/ReportCode)
    // whitespace nội bộ/phẩy/control/zero-width là FK không
    // thể tồn tại; '*' HospitalCode gốc vẫn qua isBadKeyText.
    if (isCode && isBadKeyText(trimmed)) {
      return `Trường ${label} không hợp lệ`;
    }
    if (seen !== null && seen !== trimmed) return `Trường ${label} không hợp lệ`;
    seen = trimmed;
    entity[key] = trimmed;
  }
  return null;
}

/** Text tùy chọn: nếu có phải chuỗi (rỗng giữ nguyên), lệch case xung đột chặn. */
function optionalText(
  entity: Record<string, unknown>,
  lowerName: string,
  label: string,
  isCode = false,
): string | null {
  let seen: string | null = null;
  for (const key of matchingKeys(entity, lowerName)) {
    const value = entity[key];
    if (typeof value !== 'string') return `Trường ${label} không hợp lệ`;
    const trimmed = value.trim();
    if (isCode && trimmed !== '' && isBadKeyText(trimmed)) {
      return `Trường ${label} không hợp lệ`;
    }
    if (seen !== null && seen !== trimmed) return `Trường ${label} không hợp lệ`;
    seen = trimmed;
    entity[key] = trimmed;
  }
  return null;
}

/** ReportID trong entity: nguyên dương, chuẩn hóa thành số. */
function requireReportId(entity: Record<string, unknown>): string | null {
  const keys = matchingKeys(entity, 'reportid');
  if (keys.length === 0) return 'Vui lòng chọn báo cáo trên cây';
  let seen: number | null = null;
  for (const key of keys) {
    const n = positiveInt32(entity[key]);
    if (n === null) return 'Bản ghi báo cáo không hợp lệ';
    if (seen !== null && seen !== n) return 'Bản ghi báo cáo không hợp lệ';
    seen = n;
    entity[key] = n;
  }
  return null;
}

/** Cắt mọi khóa entity ngoài allowlist VO của form (audit/identity/entity-only). */
function pruneEntity(
  entity: Record<string, unknown>,
  allowed: Set<string>,
): boolean {
  // dot-2662 review121: alias gấp field entity bị prune cắt
  // lặng (mơ hồ mã/tên/loại báo cáo, audit alias biến mất).
  if (hasFoldedAliasKey(entity, allowed)) return false;
  for (const key of Object.keys(entity)) {
    if (!allowed.has(key.toLowerCase())) delete entity[key];
  }
  return true;
}

function validateSubmitMain(payload: Record<string, unknown>): string | null {
  const entity = payload.entity;
  if (!isPlainRecord(entity)) return 'Vui lòng nhập tên báo cáo';
  if (!pruneEntity(entity, MAIN_FIELDS)) return 'Bản ghi báo cáo không hợp lệ';
  const idError = requireReportId(entity);
  if (idError) return idError;
  for (const [name, label] of [
    ['hospitalcode', 'bệnh viện'],
    ['systemname', 'tên hệ thống'],
    ['systemcode', 'mã hệ thống'],
    ['reportname', 'tên báo cáo'],
  ] as const) {
    const err =
      name === 'hospitalcode'
        ? requireText(entity, name, label, true)?.replace(
            'Vui lòng nhập',
            'Vui lòng chọn',
          )
        : requireText(entity, name, label, name === 'systemcode');
    if (err) return err;
  }
  // ReportType select gốc chỉ 1/2; số 1/2 chuẩn hóa chuỗi như UI gửi.
  const typeKeys = matchingKeys(entity, 'reporttype');
  if (typeKeys.length === 0) return 'Vui lòng chọn loại báo cáo';
  let seenType: string | null = null;
  for (const key of typeKeys) {
    const value = entity[key];
    const normalized =
      value === 1 || value === 2
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : '';
    if (normalized !== '1' && normalized !== '2') {
      return 'Vui lòng chọn loại báo cáo';
    }
    if (seenType !== null && seenType !== normalized) {
      return 'Loại báo cáo không hợp lệ';
    }
    seenType = normalized;
    entity[key] = normalized;
  }
  // px: service gốc rỗng/vắng -> null; có giá trị phải nguyên
  // không âm int32 thay vì int.Parse exception trả client.
  for (const key of matchingKeys(entity, 'px')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    const n =
      typeof value === 'number' && Number.isInteger(value) && value >= 0
        ? value
        : typeof value === 'string' && /^\d+$/.test(value.trim())
          ? Number(value.trim())
          : null;
    if (n === null || n > 2147483647) return 'Thứ tự phải là số nguyên không âm';
    entity[key] = String(n);
  }
  return null;
}

function validateSubmitDetail(payload: Record<string, unknown>): string | null {
  // Type cấp cao nhất: vắng/rỗng = thêm mới, "update" = sửa;
  // giá trị khác service gốc rơi nhánh Insert tạo trùng — chặn.
  let isUpdate = false;
  let seenType: string | null = null;
  for (const key of matchingKeys(payload, 'type')) {
    const value = payload[key];
    if (typeof value !== 'string') return 'Thao tác báo cáo không hợp lệ';
    const trimmed = value.trim();
    if (seenType !== null && seenType !== trimmed) {
      return 'Thao tác báo cáo không hợp lệ';
    }
    seenType = trimmed;
    if (trimmed === '') {
      delete payload[key];
    } else if (trimmed === 'update') {
      isUpdate = true;
      payload[key] = trimmed;
    } else {
      return 'Thao tác báo cáo không hợp lệ';
    }
  }
  const entity = payload.entity;
  if (!isPlainRecord(entity)) return 'Vui lòng nhập tên';
  if (!pruneEntity(entity, DETAIL_FIELDS)) {
    return 'Bản ghi báo cáo không hợp lệ';
  }
  const idError = requireReportId(entity);
  if (idError) return idError;
  const hospitalError = requireText(entity, 'hospitalcode', 'bệnh viện', true);
  if (hospitalError) return hospitalError.replace('Vui lòng nhập', 'Vui lòng chọn');
  const nameError = requireText(entity, 'reportname', 'tên');
  if (nameError) return nameError;
  if (!isUpdate) {
    // Thêm mới Insert thẳng ReportCode/SystemCode — thiếu là
    // template mồ côi không join được cây theo ReportCode.
    const codeError = requireText(entity, 'reportcode', 'mã báo cáo', true);
    if (codeError) return codeError;
    const systemError = requireText(entity, 'systemcode', 'mã hệ thống', true);
    if (systemError) return systemError;
  } else {
    // Sửa service chỉ chép HospitalCode/ReportNameDes; hai mã
    // nạp lại rỗng từ dữ liệu cũ vẫn qua, lệch dạng thì chặn.
    const codeError = optionalText(entity, 'reportcode', 'Mã báo cáo', true);
    if (codeError) return codeError;
    const systemError = optionalText(entity, 'systemcode', 'Mã hệ thống', true);
    if (systemError) return systemError;
  }
  return null;
}

/** ReportId phẳng cấp cao nhất (P gốc): nguyên dương, chuẩn hóa chuỗi. */
function requireFlatReportId(payload: Record<string, unknown>): string | null {
  const keys = matchingKeys(payload, 'reportid');
  if (keys.length === 0) return 'Vui lòng chọn báo cáo trên cây';
  let seen: number | null = null;
  for (const key of keys) {
    const n = positiveInt32(payload[key]);
    if (n === null) return 'Bản ghi báo cáo không hợp lệ';
    if (seen !== null && seen !== n) return 'Bản ghi báo cáo không hợp lệ';
    seen = n;
    payload[key] = String(n);
  }
  return null;
}

function validateStopOrOn(payload: Record<string, unknown>): string | null {
  const idError = requireFlatReportId(payload);
  if (idError) return idError;
  const keys = matchingKeys(payload, 'reportstatus');
  if (keys.length === 0) return 'Trạng thái báo cáo không hợp lệ';
  let seen: string | null = null;
  for (const key of keys) {
    const value = payload[key];
    const normalized =
      value === 0 || value === 1
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : '';
    if (normalized !== '0' && normalized !== '1') {
      return 'Trạng thái báo cáo không hợp lệ';
    }
    if (seen !== null && seen !== normalized) {
      return 'Trạng thái báo cáo không hợp lệ';
    }
    seen = normalized;
    payload[key] = normalized;
  }
  return null;
}

export function validateReportManagementWrite(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  // dot-2662 review121: top-level không prune nên alias gấp
  // (' Type'=update, ' ReportId'/' ReportStatus' lệch cạnh
  // giá trị thật) lọt nguyên, backend P bỏ qua — sửa thành
  // Insert trùng / mơ hồ đích dừng-xóa báo cáo.
  if (
    action.startsWith('ReportManagement_') &&
    hasFoldedAliasKey(
      payload,
      new Set(['entity', 'type', 'reportid', 'reportstatus']),
    )
  ) {
    return 'Bản ghi báo cáo không hợp lệ';
  }
  switch (action) {
    case 'ReportManagement_SubmitFormMain':
      return validateSubmitMain(payload);
    case 'ReportManagement_SubmitForm':
      return validateSubmitDetail(payload);
    case 'ReportManagement_ReportStopOrON':
      return validateStopOrOn(payload);
    case 'ReportManagement_ReportDel':
    case 'ReportManagement_ReportDelMain':
      return requireFlatReportId(payload);
    default:
      return null;
  }
}

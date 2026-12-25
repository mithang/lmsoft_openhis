/**
 * dot-2635 review112 slice3 (X-22/X-23 PARTIAL): đóng tầng
 * strict cho 7 action ghi họ thuốc/ủy quyền trong mẫu số con
 * dot-2626 (strict riêng slice 75/100 -> 82/100, còn 18 action;
 * parent union 3 slice hướng 100/100): CommonLibrary_Sync,
 * SysMedicineFormulation_SubmitUsage,
 * SysMedicine_SubmitEmpowermentPharmacyDepartment,
 * SysMedicine_SubmitKssForm, AntibioticType_DeleteData,
 * ChargeCategory_UpdateZt,
 * SysMedicineAuthorityRelation_UpdateAuthority.
 *
 * Audit gốc .NET (HOSP.API BaseController) vs BFF tier1:
 * Sync (P Type/idList) + DeleteData (Key Id/keyValue) +
 * UpdateZt (PInt dlId/keyValue + P zt) + UpdateAuthority
 * (P gh + PListOrClear AuthorityList) đã strict ở tier1
 * dot-2594/2497/2496/2593 (allowlist/chặn field lạ/cắt audit/
 * alias khớp) — slice này khóa lại bằng cùng một cổng strict
 * và đóng nốt alias khóa rỗng cạnh khóa thật (tier1 bỏ qua
 * rỗng, API bind khóa cuối mơ hồ). SubmitUsage (P jxCode +
 * PList yfCode/yfCodeList), Empowerment (KeyInt + P ypCode +
 * PList p/yfbmList), SubmitKssForm (Ent
 * SysMedicineAntibioticInfoEntity, API ép OrganizeId/zt='1'/
 * LastModifier*) còn rò: tier1 chỉ kiểm field đã biết, field
 * lạ top/entity (kể cả entity lồng ở action phẳng) lên
 * upstream, alias trùng khác hoa/thường lệch giá trị cùng lên
 * (.NET bind lấy khóa cuối), KssForm keyValue/id/entity.Id
 * lệch nhau không đối chiếu và entity.Id đơn độc kèm chỉ
 * audit/field lạ thành sửa chạm audit thành công giả (required
 * né qua isEdit).
 *
 * Validator chạy TRƯỚC validator tầng một từng họ trong
 * dispatch (1 import + 1 khối if ở base-bff): chỉ giữ param
 * gốc từng action, cắt audit/identity/organize/top-level/
 * entity field lạ (họ tier1 chặn field lạ Sync/DeleteData/
 * UpdateAuthority giữ nguyên chặn, không nới thành cắt);
 * alias mọi hoa/thường phải khớp giá trị đã chuẩn hóa, lệch
 * hoặc rỗng cạnh giá trị thật = mơ hồ chặn; khóa phụ id ngoài
 * param gốc chỉ được khớp khóa chính, không tự thành khóa.
 * Xóa hết chủ đích giữ nguyên gốc: yfCode/AuthorityList rỗng
 * tường minh qua, vắng mặt chặn; Empowerment p rỗng chặn như
 * tier1. KssForm entity.Id đơn độc là sửa hợp lệ của UI
 * (antibioticKssEntity không gửi keyValue) nên giữ, nhưng
 * phải kèm ít nhất một field form thật. Required/enum/range/
 * cap chi tiết vẫn do tier1 từng họ kiểm phía sau (phòng thủ
 * 2 lớp, không đổi thông điệp gốc). Payload hợp lệ UI qua
 * nguyên dạng nghiệp vụ đã chuẩn hóa như tier1; lỗi tiếng
 * Việt chỉ nêu tên trường, không echo giá trị client.
 *
 * dot-2668 review123: alias gấp padded/fullwidth/zero-width
 * của tên đã biết/audit (alias-guard dot-2659) chặn ở cả 7
 * action + entity KssForm thay vì cắt lặng lẽ khi rewrite;
 * FK/chuỗi khóa jxCode/yfCode/ypCode/p/gh/AuthorityList/Id
 * xóa nhận dạng mã sạch (isBadKeyText), trùng mã khác hoa/
 * thường trong p/yfCode chặn (SQL CI), AuthorityList gộp
 * trùng CI như trùng đúng tên cũ. Xóa hết chủ đích
 * yfCode=''/AuthorityList='' và alias hoa/thường thật giữ.
 * Chuẩn app HIS tương tự (OpenMRS/Bahmni: creator/dateCreated hệ
 * thống đóng, validate phía server) — giữ flow/nhãn gốc.
 */

import { hasFoldedAliasKey, isBadKeyText } from './alias-guard';

export const PHARMACY_WRITE_STRICT_ACTIONS = [
  'CommonLibrary_Sync',
  'SysMedicineFormulation_SubmitUsage',
  'SysMedicine_SubmitEmpowermentPharmacyDepartment',
  'SysMedicine_SubmitKssForm',
  'AntibioticType_DeleteData',
  'ChargeCategory_UpdateZt',
  'SysMedicineAuthorityRelation_UpdateAuthority',
] as const;

const CUT_FIELDS = new Set([
  'creatorcode', 'createtime', 'lastmodifiercode', 'lastmodifytime',
  'organizeid', 'toporganizeid', 'userid', 'staffid', 'usercode',
  'rygh', 'username', 'appid', 'token', 'tokentype', 'timestamp',
  'isroot', 'isadministrator', 'ishospadministrator', 'deptcode',
  'deptname', 'departmentcode', 'departmentname', 'orgscope',
  'scopeorganizeid', 'roleidlist', 'rolecodelist',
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

/** Ghi lại payload chỉ với param gốc đã chuẩn hóa. */
function rewrite(
  payload: Record<string, unknown>,
  kept: Record<string, unknown>,
): void {
  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, kept);
}

/**
 * Chuỗi không trắng duy nhất qua mọi alias của các tên cho
 * trước; null = vắng, undefined = lệch dạng/lệch nhau/rỗng
 * cạnh giá trị thật.
 */
function uniqueText(
  payload: Record<string, unknown>,
  names: readonly string[],
  maxLength = 200,
  code = false,
): string | null | undefined {
  let found: string | null = null;
  let empty = false;
  for (const name of names) {
    for (const key of matchingKeys(payload, name)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') {
        empty = true;
        continue;
      }
      if (typeof value !== 'string') return undefined;
      const trimmed = value.trim();
      if (trimmed.length > maxLength) return undefined;
      // Mã FK/khóa chứa trắng nội bộ/phẩy/zero-width/'&nbsp;'
      // là FK không thể tồn tại (dot-2668, tiền lệ dot-2665).
      if (code && isBadKeyText(trimmed)) return undefined;
      if (found !== null && found !== trimmed) return undefined;
      found = trimmed;
    }
  }
  if (empty && found !== null) return undefined;
  return found;
}

/**
 * Số nguyên dương int32 duy nhất qua mọi alias; null = vắng/
 * rỗng toàn bộ, undefined = lệch dạng/lệch nhau/rỗng cạnh thật.
 */
function uniquePosInt(
  payload: Record<string, unknown>,
  names: readonly string[],
): number | null | undefined {
  let found: number | null = null;
  let empty = false;
  for (const name of names) {
    for (const key of matchingKeys(payload, name)) {
      const value = payload[key];
      if (value === undefined || value === null) continue;
      if (typeof value === 'string' && value.trim() === '') {
        empty = true;
        continue;
      }
      const parsed =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^\+?\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 2147483647) {
        return undefined;
      }
      if (found !== null && found !== parsed) return undefined;
      found = parsed;
    }
  }
  if (empty && found !== null) return undefined;
  return found;
}

/** Field lạ ngoài allowlist (audit/identity không tính) -> true. */
function hasUnknown(
  record: Record<string, unknown>,
  allowed: ReadonlySet<string>,
): boolean {
  return Object.keys(record).some((key) => {
    const lower = key.toLowerCase();
    return !allowed.has(lower) && !CUT_FIELDS.has(lower);
  });
}

/** Alias gấp (padded/fullwidth/zero-width) của tên đã biết/
 *  audit/identity: mơ hồ đích, chặn thay vì cắt lặng lẽ khi
 *  rewrite (dot-2668, tiền lệ dot-2659/2662). */
function hasFolded(
  record: Record<string, unknown>,
  known: readonly string[],
): boolean {
  return hasFoldedAliasKey(
    record,
    new Set([...known, ...CUT_FIELDS]),
  );
}

const SYNC_TYPES = new Set(['yp', 'sfdl', 'hc', 'sfxm', 'yzpc']);

function validateSync(payload: Record<string, unknown>): string | null {
  if (
    hasFolded(payload, ['type', 'idlist']) ||
    hasUnknown(payload, new Set(['type', 'idlist']))
  ) {
    return 'Tham số đồng bộ thư viện chung không hợp lệ';
  }
  const type = uniqueText(payload, ['type']);
  if (!type || !SYNC_TYPES.has(type)) {
    return 'Loại đồng bộ thư viện chung không hợp lệ';
  }
  let idList: number[] | null = null;
  for (const key of matchingKeys(payload, 'idlist')) {
    const raw = payload[key];
    if (!Array.isArray(raw) || raw.length === 0) {
      return 'Vui lòng chọn mục cần đồng bộ';
    }
    if (raw.length > 500) return 'Mỗi lần chỉ đồng bộ tối đa 500 mục.';
    const seen = new Set<number>();
    const current: number[] = [];
    for (const item of raw) {
      const parsed =
        typeof item === 'number'
          ? item
          : typeof item === 'string' && /^[+-]?\d+$/.test(item.trim())
            ? Number(item.trim())
            : Number.NaN;
      if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 2147483647) {
        return 'Danh sách mục đồng bộ không hợp lệ';
      }
      if (seen.has(parsed)) return 'Danh sách mục đồng bộ bị trùng lặp';
      seen.add(parsed);
      current.push(parsed);
    }
    if (
      idList !== null &&
      (idList.length !== current.length ||
        idList.some((id, i) => id !== current[i]))
    ) {
      return 'Danh sách mục đồng bộ không hợp lệ';
    }
    idList = current;
  }
  if (idList === null) return 'Vui lòng chọn mục cần đồng bộ';
  rewrite(payload, { Type: type, idList });
  return null;
}

/** Một nguồn csv/mảng mã -> danh sách mã; null = lệch dạng. */
function codeListOf(value: unknown): string[] | null {
  const parts =
    typeof value === 'string'
      ? value.trim() === ''
        ? []
        : value.split(',')
      : Array.isArray(value)
        ? value
        : null;
  if (parts === null) return null;
  const codes: string[] = [];
  for (const part of parts) {
    if (typeof part !== 'string') return null;
    const code = part.trim();
    if (
      !code ||
      isBadKeyText(code) ||
      codes.some((c) => c.toLowerCase() === code.toLowerCase())
    ) {
      return null;
    }
    codes.push(code);
  }
  return codes;
}

function validateSubmitUsage(
  payload: Record<string, unknown>,
): string | null {
  if (hasFolded(payload, ['jxcode', 'yfcode', 'yfcodelist'])) {
    return 'Danh sách cách dùng liên quan không hợp lệ';
  }
  const jxCode = uniqueText(payload, ['jxcode'], 200, true);
  if (!jxCode) return 'Vui lòng chọn dạng bào chế có mã dạng bào chế';
  let found: string[] | null = null;
  for (const name of ['yfcode', 'yfcodelist'] as const) {
    for (const key of matchingKeys(payload, name)) {
      const codes = codeListOf(payload[key]);
      if (codes === null) return 'Danh sách cách dùng liên quan không hợp lệ';
      if (
        found !== null &&
        (found.length !== codes.length ||
          found.some((code, i) => code !== codes[i]))
      ) {
        return 'Danh sách cách dùng liên quan không hợp lệ';
      }
      found = codes;
    }
  }
  if (found === null) return 'Danh sách cách dùng liên quan không hợp lệ';
  rewrite(payload, { jxCode, yfCode: found.join(',') });
  return null;
}

function validateEmpowerment(
  payload: Record<string, unknown>,
): string | null {
  if (
    hasFolded(payload, ['keyvalue', 'id', 'ypcode', 'p', 'yfbmlist'])
  ) {
    return 'Bản ghi thuốc không hợp lệ';
  }
  const keyValue = uniquePosInt(payload, ['keyvalue']);
  if (keyValue === null || keyValue === undefined) {
    return 'Bản ghi thuốc không hợp lệ';
  }
  // id không phải param gốc của action này: chỉ được khớp khóa.
  const idAlias = uniquePosInt(payload, ['id']);
  if (idAlias === undefined || (idAlias !== null && idAlias !== keyValue)) {
    return 'Bản ghi thuốc không hợp lệ';
  }
  const ypCode = uniqueText(payload, ['ypcode'], 200, true);
  if (!ypCode) return 'Vui lòng nhập Mã thuốc';
  let found: string[] | null = null;
  for (const name of ['p', 'yfbmlist'] as const) {
    for (const key of matchingKeys(payload, name)) {
      const raw = payload[key];
      if (!Array.isArray(raw)) {
        return 'Vui lòng chọn khoa dược được ủy quyền';
      }
      if (raw.length > 500) {
        return 'Mỗi lần chỉ ủy quyền tối đa 500 khoa dược.';
      }
      const codes: string[] = [];
      for (const item of raw) {
        if (typeof item !== 'string' || item.trim() === '') {
          return 'Danh sách khoa dược được ủy quyền không hợp lệ';
        }
        const code = item.trim();
        if (isBadKeyText(code)) {
          return 'Danh sách khoa dược được ủy quyền không hợp lệ';
        }
        if (codes.some((c) => c.toLowerCase() === code.toLowerCase())) {
          return 'Danh sách khoa dược được ủy quyền bị trùng lặp';
        }
        codes.push(code);
      }
      if (
        found !== null &&
        (found.length !== codes.length ||
          found.some((code, i) => code !== codes[i]))
      ) {
        return 'Danh sách khoa dược được ủy quyền không hợp lệ';
      }
      found = codes;
    }
  }
  if (found === null || found.length === 0) {
    return 'Vui lòng chọn khoa dược được ủy quyền';
  }
  rewrite(payload, { keyValue, ypCode, p: found });
  return null;
}

type KssKind = 'posInt' | 'decimal' | 'text' | readonly string[];
const KSS_FIELDS: readonly (readonly [string, KssKind, string])[] = [
  ['kssLevel1TypeId', 'posInt', 'Phân loại kháng sinh cấp 1'],
  ['kssLevel2TypeId', 'posInt', 'Phân loại kháng sinh cấp 2'],
  ['qxjb', ['0', '1', '2'], 'Cấp quyền kháng sinh'],
  ['kp', ['0', '1'], 'Bình rỗng'],
  ['jlfwBegin', 'decimal', 'Liều một lần từ'],
  ['jlfwEnd', 'decimal', 'Liều một lần đến'],
  ['pcfwBegin', 'decimal', 'Phạm vi tần suất từ'],
  ['pcfwEnd', 'decimal', 'Phạm vi tần suất đến'],
  ['DDDnum', 'decimal', 'Giá trị DDD'],
  ['xj', 'decimal', 'Hiệu giá (mg)'],
  ['DDDdw', 'text', 'Đơn vị DDD'],
  ['kssjldw', 'text', 'Đơn vị liều kháng sinh (g)'],
];

/** Chuẩn hóa 1 field Kss như tier1; 'absent' = rỗng optional. */
/**
 * dot-2683 review125 X-22: decimal .NET tối đa 29 chữ số ý
 * nghĩa; chuỗi dài hơn/số dạng mũ qua Number() mất chính xác
 * — fail-closed như tier1 common-library.
 */
function isDecimalText29(text: string): boolean {
  if (/[eE]/.test(text)) return false;
  const digits = text
    .replace(/^[+-]/, '')
    .replace('.', '')
    .replace(/^0+/, '');
  return digits.length <= 29;
}

/** dot-2688 review126: dạng decimal chuẩn giữ nguyên chữ số
 * (bỏ +/0 đầu/0 cuối phần lẻ, -0 -> 0) — comparable/output
 * không qua Number() nên không làm tròn double/không dạng mũ. */
function canonicalDecimalText(text: string): string {
  const neg = text.startsWith('-');
  const body = text.replace(/^[+-]/, '');
  const dot = body.indexOf('.');
  const intPart = (dot === -1 ? body : body.slice(0, dot)).replace(/^0+/, '');
  const fracPart = (dot === -1 ? '' : body.slice(dot + 1)).replace(/0+$/, '');
  const int = intPart === '' ? '0' : intPart;
  if (int === '0' && fracPart === '') return '0';
  return `${neg ? '-' : ''}${int}${fracPart ? `.${fracPart}` : ''}`;
}

function normalizeKssField(
  kind: KssKind,
  value: unknown,
): { comparable: string; output: unknown } | 'absent' | null {
  if (typeof value === 'string' && value.trim() === '') return 'absent';
  if (kind === 'posInt') {
    const parsed =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 2147483647) {
      return null;
    }
    return { comparable: String(parsed), output: parsed };
  }
  if (kind === 'decimal') {
    const text =
      typeof value === 'number'
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : '';
    const parsed =
      typeof value === 'number'
        ? value
        : /^\d+(\.\d+)?$/.test(text)
          ? Number(text)
          : Number.NaN;
    if (!Number.isFinite(parsed) || parsed < 0 || !isDecimalText29(text)) {
      return null;
    }
    const canonical = canonicalDecimalText(text);
    return { comparable: canonical, output: canonical };
  }
  if (kind === 'text') {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return { comparable: trimmed, output: trimmed };
  }
  const normalized =
    typeof value === 'string'
      ? value.trim()
      : typeof value === 'number' && Number.isInteger(value)
        ? String(value)
        : '';
  return kind.includes(normalized)
    ? { comparable: normalized, output: normalized }
    : null;
}

function validateSubmitKssForm(
  payload: Record<string, unknown>,
): string | null {
  if (hasFolded(payload, ['keyvalue', 'id', 'entity'])) {
    return 'Bản ghi kháng sinh không hợp lệ';
  }
  const topKey = uniquePosInt(payload, ['keyvalue', 'id']);
  if (topKey === undefined) return 'Bản ghi kháng sinh không hợp lệ';
  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length === 0) {
    return 'Vui lòng nhập Phân loại kháng sinh cấp 1';
  }
  let entity: Record<string, unknown> | null = null;
  for (const entityKey of entityKeys) {
    const raw = payload[entityKey];
    if (!isPlainRecord(raw)) return 'Bản ghi kháng sinh không hợp lệ';
    if (
      hasFolded(raw, [
        'id',
        'keyvalue',
        'zt',
        ...KSS_FIELDS.map(([name]) => name.toLowerCase()),
      ])
    ) {
      return 'Bản ghi kháng sinh không hợp lệ';
    }
    const out: Record<string, unknown> = {};
    const entityId = uniquePosInt(raw, ['id']);
    if (entityId === undefined) return 'Bản ghi kháng sinh không hợp lệ';
    if (
      entityId !== null &&
      topKey !== null &&
      entityId !== topKey
    ) {
      return 'Bản ghi kháng sinh không hợp lệ';
    }
    const editKey = topKey ?? entityId;
    let realFields = 0;
    for (const [name, kind, label] of KSS_FIELDS) {
      let merged: { comparable: string; output: unknown } | null = null;
      let absent = false;
      for (const key of matchingKeys(raw, name.toLowerCase())) {
        const normalized = normalizeKssField(kind, raw[key]);
        if (normalized === null) return `Trường ${label} không hợp lệ`;
        if (normalized === 'absent') {
          absent = true;
          continue;
        }
        if (merged !== null && merged.comparable !== normalized.comparable) {
          return `Trường ${label} không hợp lệ`;
        }
        if (merged === null) merged = normalized;
      }
      if (absent && merged !== null) return `Trường ${label} không hợp lệ`;
      if (merged !== null) {
        out[name] = merged.output;
        realFields += 1;
      } else if (absent && name === 'kssLevel1TypeId') {
        return 'Vui lòng nhập Phân loại kháng sinh cấp 1';
      }
    }
    // Sửa chỉ kèm audit/identity/zt/field lạ (bị cắt hết) là
    // ghi chạm audit thành công giả nên chặn như mẫu dot-2630.
    if (editKey !== null && realFields === 0) {
      return 'Vui lòng nhập ít nhất một trường trước khi lưu';
    }
    if (editKey !== null) out.Id = editKey;
    if (entity !== null && JSON.stringify(entity) !== JSON.stringify(out)) {
      return 'Bản ghi kháng sinh không hợp lệ';
    }
    entity = out;
  }
  if (entity === null) return 'Vui lòng nhập Phân loại kháng sinh cấp 1';
  rewrite(payload, {
    ...(topKey !== null ? { keyValue: topKey } : {}),
    entity,
  });
  return null;
}

function validateAntibioticDelete(
  payload: Record<string, unknown>,
): string | null {
  const error = 'Vui lòng chọn loại kháng sinh cần xóa';
  if (
    hasFolded(payload, ['keyvalue', 'id', 'entity']) ||
    hasUnknown(payload, new Set(['keyvalue', 'id', 'entity']))
  ) {
    return error;
  }
  const key = uniqueText(payload, ['id', 'keyvalue'], 200, true);
  if (!key) return error;
  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length > 1) return error;
  let entity: Record<string, unknown> | null = null;
  if (entityKeys.length === 1) {
    const raw = payload[entityKeys[0]];
    if (!isPlainRecord(raw)) return error;
    if (hasFolded(raw, ['id']) || hasUnknown(raw, new Set(['id']))) {
      return error;
    }
    const entityKey = uniqueText(raw, ['id'], 200, true);
    if (entityKey === undefined || (entityKey !== null && entityKey !== key)) {
      return error;
    }
    entity = { Id: key };
  }
  rewrite(payload, {
    Id: key,
    keyValue: key,
    ...(entity ? { entity } : {}),
  });
  return null;
}

function validateChargeCategoryUpdateZt(
  payload: Record<string, unknown>,
): string | null {
  if (hasFolded(payload, ['dlid', 'keyvalue', 'id', 'zt', 'orgscope'])) {
    return 'Bản ghi nhóm thu phí lớn không hợp lệ';
  }
  const dlId = uniquePosInt(payload, ['dlid', 'keyvalue']);
  if (dlId === null || dlId === undefined) {
    return 'Bản ghi nhóm thu phí lớn không hợp lệ';
  }
  const idAlias = uniquePosInt(payload, ['id']);
  if (idAlias === undefined || (idAlias !== null && idAlias !== dlId)) {
    return 'Bản ghi nhóm thu phí lớn không hợp lệ';
  }
  let zt: string | null = null;
  for (const key of matchingKeys(payload, 'zt')) {
    const value = payload[key];
    const normalized =
      value === 0 || value === 1
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : null;
    if (normalized !== '0' && normalized !== '1') {
      return 'Trạng thái hiệu lực không hợp lệ';
    }
    if (zt !== null && zt !== normalized) {
      return 'Trạng thái hiệu lực không hợp lệ';
    }
    zt = normalized;
  }
  if (zt === null) return 'Trạng thái hiệu lực không hợp lệ';
  rewrite(payload, {
    dlId,
    zt,
    ...(payload.orgScope === '*' ? { orgScope: '*' } : {}),
  });
  return null;
}

function validateUpdateAuthority(
  payload: Record<string, unknown>,
): string | null {
  if (
    hasFolded(payload, ['gh', 'authoritylist', 'keyword']) ||
    hasUnknown(payload, new Set(['gh', 'authoritylist', 'keyword']))
  ) {
    return 'Tham số quan hệ ủy quyền thuốc không hợp lệ';
  }
  const gh = uniqueText(payload, ['gh'], 200, true);
  if (!gh) return 'Vui lòng chọn nhân viên';
  const keys = matchingKeys(payload, 'authoritylist');
  if (keys.length === 0) return 'Vui lòng chọn quyền ủy quyền';
  let csv: string | null = null;
  for (const key of keys) {
    const value = payload[key];
    if (typeof value !== 'string') {
      return 'Danh sách quyền ủy quyền không hợp lệ';
    }
    const ids: string[] = [];
    for (const part of value.split(',')) {
      const id = part.trim();
      if (
        !id ||
        ids.some((existing) => existing.toLowerCase() === id.toLowerCase())
      ) {
        continue;
      }
      if (id.length > 200 || ids.length >= 5000 || isBadKeyText(id)) {
        return 'Danh sách quyền ủy quyền không hợp lệ';
      }
      ids.push(id);
    }
    const normalized = ids.join(',');
    if (csv !== null && csv !== normalized) {
      return 'Danh sách quyền ủy quyền không hợp lệ';
    }
    csv = normalized;
  }
  rewrite(payload, { gh, AuthorityList: csv ?? '' });
  return null;
}

export function validatePharmacyWriteStrict(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  switch (action) {
    case 'CommonLibrary_Sync':
      return validateSync(payload);
    case 'SysMedicineFormulation_SubmitUsage':
      return validateSubmitUsage(payload);
    case 'SysMedicine_SubmitEmpowermentPharmacyDepartment':
      return validateEmpowerment(payload);
    case 'SysMedicine_SubmitKssForm':
      return validateSubmitKssForm(payload);
    case 'AntibioticType_DeleteData':
      return validateAntibioticDelete(payload);
    case 'ChargeCategory_UpdateZt':
      return validateChargeCategoryUpdateZt(payload);
    case 'SysMedicineAuthorityRelation_UpdateAuthority':
      return validateUpdateAuthority(payload);
    default:
      return null;
  }
}

/**
 * dot-2633 review112 slice1 (X-22/X-23 PARTIAL): strict
 * allowlist cho 8/25 action ghi còn lại của mẫu số con
 * dot-2626 (strict 75/100 -> 83/100 phần slice này; parent
 * union 2 slice còn lại): 3 DeleteForm
 * SysMedicineUsage/SysMedicalOrderFrequency/
 * RehabChargeItemComparison + Department_UpdateDeptWard +
 * Staff_UpdateStaffConsult/Duty/Ward + Staff_OutpatientExport.
 *
 * Đối chiếu gốc HOSP.API (BaseController.Catalog/RehabProduct/
 * Settlement/Sys/UserStaff): DeleteForm chỉ đọc khóa xóa
 * KeyInt(r,"yfId","keyValue") / KeyInt(r,"yzpcId","keyValue") /
 * Key(r,"sfxmdzId","keyValue") (+ Org(r) envelope phiên cho
 * Rehab/Frequency); UpdateDeptWard + Staff relation đọc
 * Key(r)=P(keyValue,id) + PList/PListOrClear
 * wardList/dutyList/zsCode ('' tường minh = xóa hết liên kết
 * như modal gốc, vắng mặt Staff duty = no-op giả/ward+consult
 * = xóa hết lặng nên tier1 đã ép tường minh); OutpatientExport
 * đọc cols (ExtraToken) + Keyword(r)=keyword/keyWord/P(key) +
 * PInt colStanWidth + PBool isContainFilter, org từ envelope.
 * UI Next gửi đúng {keyValue, wardList/dutyList/zsCode csv}
 * (dept-ward.ts/staff-relations.ts), Export gửi
 * {keyword,colStanWidth:70,isContainFilter} + cookie cols
 * (BaseDot160Tools, dot-2541), 3 DeleteForm không nút Xóa ở
 * UI gốc/Next nhưng action trong allowlist ghi nên vẫn phải
 * fail-closed như họ DeleteForm dot-2601.
 *
 * Audit tier1 tại base 8bb7b8d0d: SysMedicalOrderFrequency_
 * DeleteForm (dot-2507) + Department_UpdateDeptWard
 * (dot-2511) đã prune keepOnly đúng param gốc — strict này
 * chứng minh lại + thống nhất alias trước tier1, không đổi
 * kết quả cuối. Còn rò: SysMedicineUsage_DeleteForm chỉ kiểm
 * khóa (entity.yfId lệch/id lệch/top-level lạ lọt),
 * RehabChargeItemComparison_DeleteForm kiểm khóa + entity PK
 * nhưng không prune (audit/entity field lạ/top-level lạ lọt),
 * Staff relation không prune + editKeyOf chỉ đúng hoa/thường
 * keyValue/id và id lệch ghi đè keyValue lặng + alias list
 * trùng khác hoa/thường giá trị lệch cùng qua (P/PList API
 * lấy khóa đầu theo thứ tự JSON), Export không prune
 * top-level lạ và alias key (Keyword gốc) lọt upstream không
 * kiểm khớp keyword. Sanitize toàn cục chỉ cắt
 * audit/identity cấm, không cắt field lạ/entity/scope.
 *
 * Chuẩn app HIS/EMR tương tự (Planning, senior tự approve;
 * slice backend/BFF, không đổi UI/flow/nhãn): xóa/gán liên
 * kết là ghi không đảo ngược nên đích + danh sách phải duy
 * nhất tường minh phía server (OpenMRS/Bahmni creator/
 * changedBy hệ thống đóng, validate phía server), xuất file
 * chỉ nhận đúng tham số gốc. Validator chạy TRƯỚC tier1 từng
 * họ trong dispatch (1 import + 1 khối if ở base-bff, ngay
 * sau khối core-submit-strict dot-2630): chỉ giữ param gốc
 * canonical {keyValue, entity?:{[PK]:khóa}} /
 * {keyValue, list csv} / {cols?,keyword?,colStanWidth?,
 * isContainFilter?}; cắt audit/identity/scope/entity/
 * top-level thừa (org luôn theo envelope phiên như Org(r)
 * gốc). Alias mọi hoa/thường vẫn nhận như API gốc nhưng mọi
 * khóa cùng trường phải khớp giá trị đã chuẩn hóa,
 * lệch/rỗng-cạnh-giá-trị-thật = mơ hồ chặn 400 thay vì chọn
 * lặng; departmentId lệch cạnh keyValue DeptWard chặn (param
 * đọc gốc, không phải khóa ghi); Export key là alias Keyword
 * gốc nên gộp về keyword (keyword rỗng + key thật = key như
 * FirstNonEmpty gốc, hai giá trị thật lệch chặn), cols/
 * colStanWidth/isContainFilter giữ nguyên giá trị cho tier1
 * quyết cookie/canonical/enum phía sau (phòng thủ 2 lớp,
 * không đổi thông điệp tier1). Lỗi tiếng Việt theo đúng
 * thông điệp tier1 từng họ, không echo khóa/giá trị client.
 */

import { hasFoldedAliasKey, isBadKeyText } from './alias-guard';

interface DeleteSpec {
  kind: 'delete';
  /** Alias khóa API đọc + id (mọi alias phải khớp nhau). */
  aliases: readonly string[];
  entityPk: string;
  intKey: boolean;
  error: string;
}

interface RelationSpec {
  kind: 'relation';
  listField: 'wardList' | 'dutyList' | 'zsCode';
  /** Alias phụ phải khớp khóa nếu có mặt (departmentId đọc gốc). */
  extraKeyAliases?: readonly string[];
  missingKeyError: string;
  invalidKeyError: string;
  missingListError: string;
  invalidListError: string;
  /** DeptWard tier1: phần tử mảng chỉ chuỗi; Staff: chuỗi/số. */
  numericItems: boolean;
}

interface ExportSpec {
  kind: 'export';
}

type Spec = DeleteSpec | RelationSpec | ExportSpec;

const SPECS: Record<string, Spec> = {
  SysMedicineUsage_DeleteForm: {
    kind: 'delete',
    aliases: ['yfid', 'keyvalue', 'id'],
    entityPk: 'yfId',
    intKey: true,
    error: 'Bản ghi cách dùng thuốc không hợp lệ',
  },
  SysMedicalOrderFrequency_DeleteForm: {
    kind: 'delete',
    aliases: ['yzpcid', 'keyvalue', 'id'],
    entityPk: 'yzpcId',
    intKey: true,
    error: 'Bản ghi tần suất y lệnh không hợp lệ',
  },
  RehabChargeItemComparison_DeleteForm: {
    kind: 'delete',
    aliases: ['sfxmdzid', 'keyvalue', 'id'],
    entityPk: 'sfxmdzId',
    intKey: false,
    error: 'Bản ghi đối chiếu hạng mục phục hồi không hợp lệ',
  },
  Department_UpdateDeptWard: {
    kind: 'relation',
    listField: 'wardList',
    extraKeyAliases: ['departmentid'],
    missingKeyError: 'Vui lòng chọn một bản ghi',
    invalidKeyError: 'Bản ghi khoa/phòng không hợp lệ',
    missingListError: 'Vui lòng chọn khu bệnh',
    invalidListError: 'Danh sách khu bệnh không hợp lệ',
    numericItems: false,
  },
  Staff_UpdateStaffDuty: {
    kind: 'relation',
    listField: 'dutyList',
    missingKeyError: 'Vui lòng chọn nhân viên',
    invalidKeyError: 'Vui lòng chọn nhân viên',
    missingListError: 'Vui lòng chọn vị trí nhân viên',
    invalidListError: 'Danh sách vị trí nhân viên không hợp lệ',
    numericItems: true,
  },
  Staff_UpdateStaffWard: {
    kind: 'relation',
    listField: 'wardList',
    missingKeyError: 'Vui lòng chọn nhân viên',
    invalidKeyError: 'Vui lòng chọn nhân viên',
    missingListError: 'Vui lòng chọn khu bệnh',
    invalidListError: 'Danh sách khu bệnh không hợp lệ',
    numericItems: true,
  },
  Staff_UpdateStaffConsult: {
    kind: 'relation',
    listField: 'zsCode',
    missingKeyError: 'Vui lòng chọn nhân viên',
    invalidKeyError: 'Vui lòng chọn nhân viên',
    missingListError: 'Vui lòng chọn phòng khám',
    invalidListError: 'Danh sách phòng khám không hợp lệ',
    numericItems: true,
  },
  Staff_OutpatientExport: { kind: 'export' },
};

export const RELATION_DELETE_EXPORT_STRICT_ACTIONS = Object.keys(SPECS);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(record: Record<string, unknown>, lowerName: string): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/**
 * Chuẩn hóa khóa xóa/gán thành chuỗi so sánh; null = rỗng/vắng
 * dạng, undefined = sai dạng. Khóa chuỗi không trắng/phẩy/
 * control, tối đa 256 ký tự (tiền lệ delete-form dot-2601);
 * khóa nguyên dương int32 số hoặc chuỗi số.
 */
function normalizeKey(value: unknown, intKey: boolean): string | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  if (intKey) {
    const parsed =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^\+?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 2147483647) {
      return undefined;
    }
    return String(parsed);
  }
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  // dot-2659: thêm zero-width/'&nbsp;' như core/catalog.
  if (isBadKeyText(trimmed)) return undefined;
  return trimmed;
}

/**
 * Gom mọi alias khóa cấp cao nhất: vắng toàn bộ -> null, alias
 * rỗng/sai dạng/lệch nhau -> undefined (mơ hồ P() chọn lặng),
 * khớp nhau -> khóa chuẩn hóa.
 */
function collectKey(
  payload: Record<string, unknown>,
  aliases: readonly string[],
  intKey: boolean,
): string | null | undefined {
  let key: string | null = null;
  let seen = false;
  for (const alias of aliases) {
    for (const name of matchingKeys(payload, alias)) {
      seen = true;
      const normalized = normalizeKey(payload[name], intKey);
      if (normalized === null || normalized === undefined) return undefined;
      if (key !== null && key !== normalized) return undefined;
      key = normalized;
    }
  }
  return seen ? key : null;
}

function prune(payload: Record<string, unknown>, kept: Record<string, unknown>): void {
  for (const name of Object.keys(payload)) delete payload[name];
  Object.assign(payload, kept);
}

function validateDeleteStrict(spec: DeleteSpec, payload: Record<string, unknown>): string | null {
  // dot-2659 review120: alias gấp padded/fullwidth cạnh khóa
  // thật là mơ hồ đích xóa, chặn thay vì cắt lặng.
  if (
    hasFoldedAliasKey(payload, new Set([...spec.aliases, 'entity']))
  ) {
    return spec.error;
  }
  const key = collectKey(payload, spec.aliases, spec.intKey);
  if (key === null || key === undefined) return spec.error;

  // entity UI gửi kèm chỉ giữ PK khớp khóa; entity trùng cấp
  // cao nhất/list/chuỗi hoặc PK lệch/rỗng chặn, audit/field
  // lạ trong entity cắt.
  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length > 1) return spec.error;
  let entity: Record<string, unknown> | null = null;
  if (entityKeys.length === 1) {
    const raw = payload[entityKeys[0]];
    if (!isPlainRecord(raw)) return spec.error;
    if (
      hasFoldedAliasKey(raw, new Set([spec.entityPk.toLowerCase()]))
    ) {
      return spec.error;
    }
    let pkSeen = false;
    for (const name of matchingKeys(raw, spec.entityPk.toLowerCase())) {
      if (normalizeKey(raw[name], spec.intKey) !== key) return spec.error;
      pkSeen = true;
    }
    if (pkSeen) {
      entity = { [spec.entityPk]: spec.intKey ? Number(key) : key };
    }
  }

  prune(payload, {
    keyValue: spec.intKey ? Number(key) : key,
    ...(entity ? { entity } : {}),
  });
  return null;
}

/** csv mã liên kết như tier1: trim/bỏ rỗng/trùng giữ thứ tự. */
function normalizeCodeList(value: unknown, numericItems: boolean): string | null {
  const parts: string[] = [];
  if (typeof value === 'string') {
    parts.push(...value.split(','));
  } else if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === 'string') {
        // Phần tử chứa phẩy sẽ vỡ thành 2 mã lạ khi join csv
        // (tiền lệ DeptWard dot-2478), mã thật không chứa phẩy.
        if (item.includes(',')) return null;
        parts.push(item);
      } else if (numericItems && typeof item === 'number') {
        // dot-2659: mã số thập phân/mũ/âm/không hữu hạn ép
        // chuỗi thành FK không thể tồn tại; chỉ nguyên dương
        // int32 như khóa số họ khác.
        if (
          !Number.isInteger(item) ||
          item <= 0 ||
          item > 2147483647
        ) {
          return null;
        }
        parts.push(String(item));
      } else {
        return null;
      }
    }
  } else {
    return null;
  }
  const out: string[] = [];
  const seenLower = new Set<string>();
  for (const raw of parts) {
    const code = raw.trim();
    // dot-2659: mã whitespace nội bộ/zero-width/control là
    // FK không thể tồn tại (csv gốc tách phẩy nên phẩy trong
    // phần tử mảng đã chặn ở trên).
    if (code && isBadKeyText(code)) return null;
    // dot-2675 review124: trùng khác hoa/thường là cùng
    // một FK dưới SQL collation CI, dedupe giữ đầu như
    // trùng đúng tên cũ (đồng bộ core csv).
    if (code && !seenLower.has(code.toLowerCase())) {
      seenLower.add(code.toLowerCase());
      out.push(code);
    }
  }
  return out.join(',');
}

function validateRelationStrict(
  spec: RelationSpec,
  payload: Record<string, unknown>,
): string | null {
  if (
    hasFoldedAliasKey(
      payload,
      new Set([
        'keyvalue',
        'id',
        ...(spec.extraKeyAliases ?? []),
        spec.listField.toLowerCase(),
      ]),
    )
  ) {
    return spec.invalidKeyError;
  }
  const key = collectKey(payload, ['keyvalue', 'id', ...(spec.extraKeyAliases ?? [])], false);
  if (key === null) return spec.missingKeyError;
  if (key === undefined) return spec.invalidKeyError;

  const listKeys = matchingKeys(payload, spec.listField.toLowerCase());
  if (listKeys.length === 0) return spec.missingListError;
  let list: string | null = null;
  for (const name of listKeys) {
    const normalized = normalizeCodeList(payload[name], spec.numericItems);
    if (normalized === null) return spec.invalidListError;
    if (list !== null && list !== normalized) return spec.invalidListError;
    list = normalized;
  }

  prune(payload, { keyValue: key, [spec.listField]: list });
  return null;
}

/**
 * Gom alias trùng khác hoa/thường của một trường Export: giá
 * trị phải giống hệt JSON (như canonicalizeKey tier1), lệch
 * -> undefined; vắng -> null. Giá trị giữ nguyên cho tier1.
 */
function collectExportField(
  payload: Record<string, unknown>,
  lowerName: string,
): { value: unknown } | null | undefined {
  const keys = matchingKeys(payload, lowerName);
  if (keys.length === 0) return null;
  const first = JSON.stringify(payload[keys[0]]);
  if (keys.some((k) => JSON.stringify(payload[k]) !== first)) {
    return undefined;
  }
  return { value: payload[keys[0]] };
}

function validateExportStrict(payload: Record<string, unknown>): string | null {
  if (
    hasFoldedAliasKey(
      payload,
      new Set(['cols', 'keyword', 'key', 'colstanwidth', 'iscontainfilter']),
    )
  ) {
    return 'Cột xuất nhân viên không hợp lệ';
  }
  const cols = collectExportField(payload, 'cols');
  const colStanWidth = collectExportField(payload, 'colstanwidth');
  const isContainFilter = collectExportField(payload, 'iscontainfilter');
  if (cols === undefined || colStanWidth === undefined || isContainFilter === undefined) {
    return 'Cột xuất nhân viên không hợp lệ';
  }

  // Keyword(r) gốc = keyword/keyWord/key FirstNonEmpty: key
  // là alias thật nên gộp về keyword thay vì cắt lặng; hai
  // giá trị thật lệch nhau chặn, rỗng cạnh thật lấy thật như
  // FirstNonEmpty. Dạng keyword (chuỗi/trim) tier1 quyết sau.
  const keywordField = collectExportField(payload, 'keyword');
  const keyField = collectExportField(payload, 'key');
  if (keywordField === undefined || keyField === undefined) {
    return 'Cột xuất nhân viên không hợp lệ';
  }
  let keyword: { value: unknown } | null = null;
  if (keywordField && keyField) {
    const a = keywordField.value;
    const b = keyField.value;
    const aEmpty = typeof a === 'string' && a.trim() === '';
    const bEmpty = typeof b === 'string' && b.trim() === '';
    if (!aEmpty && !bEmpty && JSON.stringify(a) !== JSON.stringify(b)) {
      return 'Từ khóa xuất nhân viên không hợp lệ';
    }
    keyword = aEmpty && !bEmpty ? keyField : keywordField;
  } else {
    keyword = keywordField ?? keyField;
  }

  prune(payload, {
    ...(cols ? { cols: cols.value } : {}),
    ...(keyword ? { keyword: keyword.value } : {}),
    ...(colStanWidth ? { colStanWidth: colStanWidth.value } : {}),
    ...(isContainFilter ? { isContainFilter: isContainFilter.value } : {}),
  });
  return null;
}

/**
 * Strict allowlist 8 action slice1 review112; sửa payload đã
 * sanitize về đúng param gốc canonical, trả lỗi tiếng Việt
 * hoặc null. Action ngoài họ trả lỗi (fail-closed, dispatch
 * chỉ gọi đúng họ này).
 */
export function validateRelationDeleteExportStrict(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const spec = SPECS[action];
  if (!spec) return 'Bản ghi không hợp lệ';
  if (spec.kind === 'delete') return validateDeleteStrict(spec, payload);
  if (spec.kind === 'relation') return validateRelationStrict(spec, payload);
  return validateExportStrict(payload);
}

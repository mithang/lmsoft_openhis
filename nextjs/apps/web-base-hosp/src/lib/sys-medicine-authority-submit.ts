/**
 * dot-2465 review vòng 56 slice 2 (SysMedicineAuthorityRelation
 * A283 Form/A285 GetFormJson/A288 Index/A289 SubmitForm + họ
 * SysMedicineAuthority A281 Index/A282 SubmitForm): Form ủy
 * quyền gốc bắt buộc Tổ chức/Mã quyền (qxCode)/Tên quyền
 * (qxmc)/Loại (rel_lxcode 1 Thuốc đặc biệt/2 Nhóm thu phí
 * lớn/3 Kháng sinh) + select điều kiện required Thuốc đặc
 * biệt (ypsxCode EnumYpsx 9/4/5/6)/Nhóm thu phí lớn
 * (sfdlCode cây ChargeCategory)/Kháng sinh (kssCode EnumKss
 * 0/1/2), submit suy rel_value từ select đang hiện +
 * rel_lxywcode/rel_lxywdesc (tsypbz/Thuốc đặc biệt,
 * sfdlCode/Nhóm thu phí lớn, kssCode/Kháng sinh), zt checkbox
 * Hiệu lực; Index quan hệ Form cây gán quyền lưu
 * UpdateAuthority {gh, AuthorityList csv getCheckedNodes gồm
 * cả id nhóm 1/2/3}. Controller gốc Authority_SubmitForm ép
 * zt "true"->"1" còn lại "0", chặn OrganizeId rỗng, không
 * kiểm required/enum/derived; Relation_SubmitForm không có UI
 * gốc gọi nên BFF giữ chặn 403 (dot-2411, không mở ở đây).
 * HOSP.API Authority_SubmitForm Ent overlay entity cũ khi sửa
 * + ApplyFlag zt + ForceIdentity (OrganizeId org phiên,
 * sanitize BFF bỏ OrganizeId client khai nên select Tổ chức
 * gốc thay bằng org phiên — residual), KHÔNG Require;
 * SysMedicineAuthorityRepo chỉ chặn trùng qxCode/qxmc/
 * loại+giá trị cùng OrganizeId (null/rỗng không khớp equality
 * nên lọt), tạo mới Insert thẳng (mã/tên/loại/giá trị null,
 * rel_lxyw* lệch loại lọt xt_qxkz, lưới GetGridJson suy
 * rel_name int.Parse(rel_value) có thể vỡ cả lưới), sửa
 * Update toàn entity (explicit rỗng xóa Mã/Tên cũ, đổi loại
 * không đổi giá trị/derived giữ bộ cũ lệch). UpdateAuthority
 * API Require gh nhưng AuthorityList vắng mặt PListOrClear
 * trả [] giữ nguyên mà vẫn Success giả, lệch dạng
 * (số/mảng/object) PList ép csv lặng lẽ. UI Next required +
 * submitAsEntity/submitDerived đúng gốc nhưng gọi thẳng
 * /api/base bỏ qua UI được. BFF ép đúng form gốc phía server
 * (tiền lệ dot-2427..2462): tạo mới Mã quyền + Tên quyền +
 * bộ rel_lxcode/rel_value/rel_lxywcode/rel_lxywdesc bắt buộc
 * khớp loại/enum, sửa vắng mặt giữ overlay cũ, explicit
 * rỗng/lệch dạng 400, sửa bộ rel_* phải gửi trọn bộ (tránh
 * derived cũ lệch loại mới); zt flag set; memo/rel_qxId nếu
 * có phải chuỗi; khóa sửa keyValue chuỗi không trắng,
 * entity.qxId khớp khóa sửa và cấm khi tạo mới; field không
 * phải property entity (ypsxCode/sfdlCode/kssCode thô,
 * rel_lxname/rel_name VO) chặn thay vì Ent bỏ qua lặng lẽ.
 * dot-2518 review vòng 73 slice 3 (A289 Relation_SubmitForm):
 * vẫn KHÔNG mở BFF/UI (gốc không caller, chờ user ký — xem
 * validateSysMedicineAuthorityRelationSubmit cuối file).
 * UpdateAuthority: gh chuỗi không trắng bắt buộc,
 * AuthorityList bắt buộc có mặt dạng chuỗi csv (explicit
 * rỗng = xóa hết như gốc, chuẩn hoá trim/bỏ rỗng/trùng giữ
 * thứ tự gồm id nhóm). Khóa entity không phân biệt hoa/thường
 * như Ent/Newtonsoft, chuỗi trim tại chỗ. Hàm sửa payload đã
 * sanitize và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 */
import { isBadKeyText } from './alias-guard';

const REL_BY_LX: Record<
  string,
  { ywcode: string; ywdesc: string; values?: ReadonlySet<string>; label: string }
> = {
  '1': {
    ywcode: 'tsypbz',
    ywdesc: 'Thuốc đặc biệt',
    values: new Set(['9', '4', '5', '6']),
    label: 'Thuốc đặc biệt',
  },
  '2': { ywcode: 'sfdlCode', ywdesc: 'Nhóm thu phí lớn', label: 'Nhóm thu phí lớn' },
  '3': {
    ywcode: 'kssCode',
    ywdesc: 'Kháng sinh',
    values: new Set(['0', '1', '2']),
    label: 'Kháng sinh',
  },
};

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);

// Field UI/VO không phải property SysMedicineAuthorityEntity:
// Ent bỏ qua lặng lẽ nên gửi thẳng là ghi thiếu mà báo thành công.
const NON_ENTITY_FIELDS = new Set([
  'ypsxcode',
  'sfdlcode',
  'ksscode',
  'rel_lxname',
  'rel_name',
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

/** Chuỗi không trắng đã trim từ mọi khóa trùng tên, else null. */
function nonBlankField(
  record: Record<string, unknown>,
  lowerName: string,
): { present: boolean; value: string | null } {
  const keys = matchingKeys(record, lowerName);
  if (keys.length === 0) return { present: false, value: null };
  let value: string | null = null;
  for (const key of keys) {
    const raw = record[key];
    if (typeof raw !== 'string' || raw.trim() === '') {
      return { present: true, value: null };
    }
    if (value !== null && value !== raw.trim()) {
      return { present: true, value: null };
    }
    value = raw.trim();
    record[key] = value;
  }
  return { present: true, value };
}

export function validateSysMedicineAuthoritySubmit(
  payload: Record<string, unknown>,
): string | null {
  const key = nonBlankField(payload, 'keyvalue');
  if (key.present && key.value === null) {
    return 'Bản ghi quyền thuốc không hợp lệ';
  }
  const editKey = key.value;
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Mã quyền';
  }

  for (const name of Object.keys(entity)) {
    if (NON_ENTITY_FIELDS.has(name.toLowerCase())) {
      return `Trường ${name} không hợp lệ`;
    }
  }

  const entityId = nonBlankField(entity, 'qxid');
  if (
    entityId.present &&
    (entityId.value === null || !isEdit || entityId.value !== editKey)
  ) {
    return 'Bản ghi quyền thuốc không hợp lệ';
  }

  for (const field of [
    // dot-2874 review156: qxCode mã chính key-check như strict
    // fk; qxmc tên giữ khoảng trắng.
    { name: 'qxcode', label: 'Mã quyền', key: true },
    { name: 'qxmc', label: 'Tên quyền', key: false },
  ] as const) {
    const f = nonBlankField(entity, field.name);
    if (!f.present) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    if (f.value === null || (field.key && isBadKeyText(f.value))) {
      return `Vui lòng nhập ${field.label}`;
    }
  }

  // Bộ rel_*: tạo mới bắt buộc trọn bộ, sửa gửi một phần là
  // giữ phần còn lại của bản ghi cũ lệch loại/giá trị mới.
  const rel = {
    lxcode: nonBlankField(entity, 'rel_lxcode'),
    value: nonBlankField(entity, 'rel_value'),
    ywcode: nonBlankField(entity, 'rel_lxywcode'),
    ywdesc: nonBlankField(entity, 'rel_lxywdesc'),
  };
  const relPresent = Object.values(rel).filter((f) => f.present).length;
  if (!isEdit && relPresent === 0) return 'Vui lòng chọn Loại';
  if (relPresent > 0) {
    if (relPresent < 4) return 'Vui lòng chọn Loại và nội dung quyền';
    const spec =
      rel.lxcode.value !== null ? REL_BY_LX[rel.lxcode.value] : undefined;
    if (!spec) return 'Trường Loại không hợp lệ';
    if (
      rel.value.value === null ||
      (spec.values && !spec.values.has(rel.value.value)) ||
      // dot-2874: loại 2 rel_value là sfdlCode FK cây thu phí
      // (loại 1/3 đã enum), key-check mã rác.
      (!spec.values && isBadKeyText(rel.value.value))
    ) {
      return `Vui lòng chọn ${spec.label}`;
    }
    if (rel.ywcode.value !== spec.ywcode || rel.ywdesc.value !== spec.ywdesc) {
      return 'Nội dung quyền không khớp Loại đã chọn';
    }
  }

  for (const name of ['memo', 'rel_qxid'] as const) {
    for (const k of matchingKeys(entity, name)) {
      const value = entity[k];
      if (
        typeof value !== 'string' ||
        // dot-2874: rel_qxId FK quyền liên hệ key-check khi có
        // giá trị (rỗng = xóa chủ đích); memo giữ khoảng trắng.
        (name === 'rel_qxid' &&
          value.trim() !== '' &&
          isBadKeyText(value.trim()))
      ) {
        return `Trường ${name === 'memo' ? 'Ghi chú' : 'Quyền liên hệ'} không hợp lệ`;
      }
      entity[k] = value.trim();
    }
  }

  for (const k of matchingKeys(entity, 'zt')) {
    const value = entity[k];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[k];
      continue;
    }
    const valid =
      typeof value === 'boolean' ||
      value === 1 ||
      value === 0 ||
      (typeof value === 'string' &&
        FLAG_VALUES.has(value.trim().toLowerCase()));
    if (!valid) return 'Trạng thái Hiệu lực không hợp lệ';
    if (typeof value === 'string') entity[k] = value.trim();
  }

  return null;
}

export function validateSysMedicineAuthorityRelationUpdateAuthority(
  payload: Record<string, unknown>,
): string | null {
  // dot-2593 review98 (A289 flow thật): allowlist gốc
  // UpdateAuthority(gh, organizeId, keyword, AuthorityList) —
  // keyword/organizeId/audit cắt, field lạ chặn thay vì API
  // bỏ qua lặng lẽ, cap gh/id 200 + tối đa 5000 quyền, chuẩn
  // hoá {gh, AuthorityList} duy nhất. Vắng AuthorityList vẫn
  // chặn; rỗng tường minh = xóa hết chủ đích như gốc.
  for (const key of Object.keys(payload)) {
    const lower = key.toLowerCase();
    if (
      lower !== 'gh' &&
      lower !== 'authoritylist' &&
      lower !== 'keyword' &&
      !RELATION_SUBMIT_AUDIT_FIELDS.has(lower)
    ) {
      return 'Tham số quan hệ ủy quyền thuốc không hợp lệ';
    }
  }
  const gh = nonBlankField(payload, 'gh');
  if (
    !gh.present ||
    gh.value === null ||
    gh.value.length > 200 ||
    // dot-2874: gh mã nhân viên FK, key-check như strict fk.
    isBadKeyText(gh.value)
  ) {
    return 'Vui lòng chọn nhân viên';
  }

  const keys = matchingKeys(payload, 'authoritylist');
  if (keys.length === 0) {
    return 'Vui lòng chọn quyền ủy quyền';
  }
  let csv: string | null = null;
  for (const k of keys) {
    const value = payload[k];
    if (typeof value !== 'string') {
      return 'Danh sách quyền ủy quyền không hợp lệ';
    }
    const ids: string[] = [];
    for (const raw of value.split(',')) {
      const id = raw.trim();
      // dot-2695 review127: dedupe CI giữ đầu như pharmacy
      // strict phía trước/relation dot-2675 (SQL CI một FK).
      if (
        !id ||
        ids.some((existing) => existing.toLowerCase() === id.toLowerCase())
      ) {
        continue;
      }
      // dot-2874: phần tử AuthorityList là qxId FK, key-check
      // mã rác (phẩy đã là dấu tách csv).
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
    payload[k] = normalized;
  }

  for (const key of Object.keys(payload)) delete payload[key];
  payload.gh = gh.value;
  payload.AuthorityList = csv ?? '';
  return null;
}

/**
 * dot-2493 review vòng 65 slice 2 (A283 Form/A285 GetFormJson/
 * A288 Index): đọc quan hệ chưa validator BFF — GetGridQx gh
 * vắng API P(r,"gh") null -> SQL b.gh=@gh trả [] giả "chưa gán
 * quyền", GetAuthorityList gh trắng -> cây checkstate 0 hết
 * (lưu tiếp xóa hết ủy quyền thật, gốc btn_edit chặn khi chưa
 * chọn dòng), GetFormJson thiếu khóa Key(r) null -> row null
 * giả, keyword/alias lệch nhau Keyword(r) ưu tiên lặng lẽ,
 * page/rows rác dispatch ép thầm 1/20, field lạ lên upstream.
 * Ép fail-closed phía server (tiền lệ dot-2486/2488): gh bắt
 * buộc cho GetGridQx/GetAuthorityList, khóa keyValue|id bắt
 * buộc cho GetFormJson (chuẩn hoá keyValue), keyword alias
 * keyword/keyWord/key như Keyword gốc, mọi text chuỗi <=200
 * trim, alias/trùng hoa-thường lệch nhau chặn, page nguyên
 * >=1 rows 1..500 (clamp Page gốc), chỉ giữ tham số gốc
 * (GetAuthorityList không phân trang). Lỗi không echo giá trị
 * client gửi; hàm sửa payload đã sanitize.
 */
const READ_MAX_TEXT_LENGTH = 200;
const READ_MAX_PAGE = 1_000_000;
const READ_MAX_ROWS = 500;

const RELATION_READ_SPECS: Record<
  string,
  { gh?: boolean; key?: boolean; paged?: boolean; keywordLabel?: string }
> = {
  SysMedicineAuthorityRelation_GetGridJson: {
    paged: true,
    keywordLabel: 'Mã nhân viên/Họ tên/Khoa phòng',
  },
  SysMedicineAuthorityRelation_GetGridQx: {
    gh: true,
    paged: true,
    keywordLabel: 'Mã quyền/Tên quyền',
  },
  SysMedicineAuthorityRelation_GetAuthorityList: {
    gh: true,
    keywordLabel: 'Tên quyền',
  },
  SysMedicineAuthorityRelation_GetFormJson: { key: true },
};

/** Text duy nhất theo các tên alias không phân biệt hoa/thường. */
function uniqueReadText(
  payload: Record<string, unknown>,
  names: readonly string[],
): { value: string | null; invalid: boolean } {
  let value: string | null = null;
  for (const name of names) {
    for (const key of matchingKeys(payload, name)) {
      const raw = payload[key];
      if (typeof raw !== 'string') return { value: null, invalid: true };
      const text = raw.trim();
      if (!text) continue;
      if (text.length > READ_MAX_TEXT_LENGTH) {
        return { value: null, invalid: true };
      }
      if (value !== null && value !== text) {
        return { value: null, invalid: true };
      }
      value = text;
    }
  }
  return { value, invalid: false };
}

function positiveReadInt(value: unknown, max: number): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  return Number.isSafeInteger(n) && n >= 1 && n <= max ? n : null;
}

export function validateSysMedicineAuthorityRelationRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const spec = RELATION_READ_SPECS[action];
  if (!spec) return 'Thao tác không hợp lệ';
  const out: Record<string, unknown> = {};

  if (spec.gh) {
    const gh = uniqueReadText(payload, ['gh']);
    if (gh.invalid) return 'Tham số Mã nhân viên không hợp lệ';
    if (!gh.value) return 'Vui lòng chọn nhân viên';
    out.gh = gh.value;
  }

  if (spec.key) {
    const key = uniqueReadText(payload, ['keyvalue', 'id']);
    if (key.invalid || !key.value) {
      return 'Bản ghi quan hệ ủy quyền thuốc không hợp lệ';
    }
    out.keyValue = key.value;
  }

  if (spec.keywordLabel) {
    const keyword = uniqueReadText(payload, ['keyword', 'key']);
    if (keyword.invalid) {
      return `Tham số ${spec.keywordLabel} không hợp lệ`;
    }
    if (keyword.value) out.keyword = keyword.value;
  }

  if (spec.paged) {
    for (const [name, label, max] of [
      ['page', 'Số trang', READ_MAX_PAGE],
      ['rows', 'Số dòng mỗi trang', READ_MAX_ROWS],
    ] as const) {
      const keys = matchingKeys(payload, name);
      if (keys.length === 0) continue;
      let parsed: number | null = null;
      for (const key of keys) {
        const n = positiveReadInt(payload[key], max);
        if (n === null || (parsed !== null && parsed !== n)) {
          return `Tham số ${label} không hợp lệ`;
        }
        parsed = n;
      }
      out[name] = parsed;
    }
  }

  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, out);
  return null;
}

/**
 * dot-2518 review vòng 73 slice 3 (A289
 * SysMedicineAuthorityRelation/SubmitForm, BFF-only residual):
 * đối chiếu gốc trực tiếp — Index.cshtml chỉ GetGridJson/
 * GetGridQx + btn_edit mở Form; Form.cshtml submitForm() lưu
 * UpdateAuthority {gh, AuthorityList csv getCheckedNodes}, KHÔNG
 * gọi SubmitForm/GetFormJson. Controller SubmitForm(entity,
 * keyValue) chỉ ép zt "true"->"1" còn lại "0" + chặn OrganizeId
 * rỗng; repo Insert/Update entity thô xt_qxkz_rel (id/qxId/gh/
 * OrganizeId/CreatorCode/CreateTime/LastModifyTime/
 * LastModifierCode/zt/memo) không kiểm gh/qxId tồn tại, trùng
 * gh+qxId, hay khóa sửa thuộc org phiên — mở BFF/UI form quan
 * hệ là bịa flow không có ở gốc và bypass cây gán quyền
 * UpdateAuthority (đã chốt dot-2411, r56 ghi chờ user ký nếu
 * muốn mở). UI Next đã có caller đúng flow gốc (Gán quyền ->
 * UpdateAuthority, Quyền đã gán -> GetGridQx) nên slice này
 * không thêm UI, không khai allowlist: validator dưới đây chạy
 * ở BFF trước chặn tường minh typed BLOCKED_DEAD_AT_ORIGIN để
 * payload lệch fail-closed 400 (không echo giá trị) và là cổng
 * sẵn sàng nếu user ký mở sau này. Chuẩn hoá tại chỗ về
 * {keyValue?, entity:{id?, gh, qxId, zt?, memo?}}: đúng một
 * khóa entity mọi hoa-thường, alias keyValue/id nhất quán
 * không trắng <=200, entity.id khớp khóa sửa/cấm khi tạo mới,
 * gh/qxId chuỗi không trắng <=200 bắt buộc (cả tạo lẫn sửa —
 * vắng mặt ở sửa là Ent overlay giữ cũ nhưng form gốc không
 * tồn tại nên không có nhánh sửa từng phần hợp lệ), zt flag
 * set như Authority_SubmitForm (rỗng tường minh chặn thay vì
 * gốc ép "0" lặng lẽ), memo chuỗi trim <=500; audit
 * (CreatorCode/CreateTime/LastModifyTime/LastModifierCode) +
 * OrganizeId client khai bị cắt, field lạ cấp cao nhất/entity
 * (qxCode/name/rel_.../departmentCode VO, AuthorityList/keyword
 * của flow cây) chặn thay vì Ent bỏ qua lặng lẽ.
 */
const RELATION_SUBMIT_AUDIT_FIELDS = new Set([
  'creatorcode',
  'createtime',
  'lastmodifytime',
  'lastmodifiercode',
  'organizeid',
]);
const RELATION_SUBMIT_ENTITY_FIELDS = new Set([
  'id',
  'gh',
  'qxid',
  'zt',
  'memo',
  ...RELATION_SUBMIT_AUDIT_FIELDS,
]);
const RELATION_SUBMIT_MAX_ID_LENGTH = 200;
const RELATION_SUBMIT_MAX_MEMO_LENGTH = 500;

export function validateSysMedicineAuthorityRelationSubmit(
  payload: Record<string, unknown>,
): string | null {
  for (const name of Object.keys(payload)) {
    const lower = name.toLowerCase();
    if (
      lower !== 'entity' &&
      lower !== 'keyvalue' &&
      lower !== 'id' &&
      !RELATION_SUBMIT_AUDIT_FIELDS.has(lower)
    ) {
      return 'Tham số quan hệ ủy quyền thuốc không hợp lệ';
    }
  }

  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length !== 1) {
    return 'Vui lòng chọn nhân viên và quyền ủy quyền';
  }
  const entity = payload[entityKeys[0]];
  if (!isPlainRecord(entity)) {
    return 'Vui lòng chọn nhân viên và quyền ủy quyền';
  }
  for (const name of Object.keys(entity)) {
    if (!RELATION_SUBMIT_ENTITY_FIELDS.has(name.toLowerCase())) {
      return 'Trường quan hệ ủy quyền thuốc không hợp lệ';
    }
  }

  // Khóa sửa: mọi alias keyValue/id có mặt phải chuỗi không
  // trắng <=200 và nhất quán (API Key(r) ưu tiên lặng lẽ theo
  // thứ tự JSON là mơ hồ ghi nhầm bản ghi).
  let editKey: string | null = null;
  for (const name of ['keyvalue', 'id'] as const) {
    for (const k of matchingKeys(payload, name)) {
      const raw = payload[k];
      if (
        typeof raw !== 'string' ||
        raw.trim() === '' ||
        raw.trim().length > RELATION_SUBMIT_MAX_ID_LENGTH ||
        // dot-2599 (review100 A289): định danh khớp nguyên văn
        // ở repo — khoảng trắng/điều khiển bên trong không bao
        // giờ khớp bản ghi thật.
        // eslint-disable-next-line no-control-regex
        /[\s\u0000-\u001f\u007f]/.test(raw.trim())
      ) {
        return 'Bản ghi quan hệ ủy quyền thuốc không hợp lệ';
      }
      if (editKey !== null && editKey !== raw.trim()) {
        return 'Bản ghi quan hệ ủy quyền thuốc không hợp lệ';
      }
      editKey = raw.trim();
    }
  }

  const entityId = nonBlankField(entity, 'id');
  if (
    entityId.present &&
    (entityId.value === null ||
      entityId.value.length > RELATION_SUBMIT_MAX_ID_LENGTH ||
      // eslint-disable-next-line no-control-regex
      /[\s\u0000-\u001f\u007f]/.test(entityId.value) ||
      editKey === null ||
      entityId.value !== editKey)
  ) {
    return 'Bản ghi quan hệ ủy quyền thuốc không hợp lệ';
  }

  const outEntity: Record<string, unknown> = {};
  if (entityId.value !== null) outEntity.id = entityId.value;
  for (const field of [
    { name: 'gh', label: 'Vui lòng chọn nhân viên' },
    { name: 'qxid', label: 'Vui lòng chọn quyền ủy quyền' },
  ] as const) {
    const f = nonBlankField(entity, field.name);
    if (
      !f.present ||
      f.value === null ||
      f.value.length > RELATION_SUBMIT_MAX_ID_LENGTH ||
      // dot-2599 (review100 A289): gh/qxId định danh như trên.
      // eslint-disable-next-line no-control-regex
      /[\s\u0000-\u001f\u007f]/.test(f.value)
    ) {
      return field.label;
    }
    outEntity[field.name === 'gh' ? 'gh' : 'qxId'] = f.value;
  }

  for (const k of matchingKeys(entity, 'zt')) {
    const value = entity[k];
    const valid =
      typeof value === 'boolean' ||
      value === 1 ||
      value === 0 ||
      (typeof value === 'string' &&
        FLAG_VALUES.has(value.trim().toLowerCase()));
    if (!valid) return 'Trạng thái Hiệu lực không hợp lệ';
    const normalized = typeof value === 'string' ? value.trim() : value;
    if ('zt' in outEntity && outEntity.zt !== normalized) {
      return 'Trạng thái Hiệu lực không hợp lệ';
    }
    outEntity.zt = normalized;
  }

  for (const k of matchingKeys(entity, 'memo')) {
    const value = entity[k];
    if (typeof value !== 'string') return 'Trường Ghi chú không hợp lệ';
    const memo = value.trim();
    // dot-2599 (review100 A289): memo chỉ tab/xuống dòng là
    // ghi chú hợp lệ, ký tự điều khiển khác chặn.
    // eslint-disable-next-line no-control-regex
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(memo)) {
      return 'Trường Ghi chú không hợp lệ';
    }
    if (memo.length > RELATION_SUBMIT_MAX_MEMO_LENGTH) {
      return 'Trường Ghi chú không hợp lệ';
    }
    if ('memo' in outEntity && outEntity.memo !== memo) {
      return 'Trường Ghi chú không hợp lệ';
    }
    outEntity.memo = memo;
  }

  for (const key of Object.keys(payload)) delete payload[key];
  if (editKey !== null) payload.keyValue = editKey;
  payload.entity = outEntity;
  return null;
}

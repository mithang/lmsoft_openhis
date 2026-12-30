/**
 * dot-2629 review110 slice3 (X-22/X-23 PARTIAL): đóng bulk tầng
 * strict cho 18 SubmitForm họ danh mục còn lại trong mẫu số con
 * dot-2626 (36/100 strict, SubmitForm 9/48): cách dùng/dạng bào
 * chế/đơn vị/phân loại/phương thức nhập xuất thuốc, dân tộc/
 * quốc tịch, chứng hậu Đông y, chẩn đoán/phẫu thuật, phòng/
 * giường bệnh, loại từ điển, phân loại phí (thường/nông nghiệp/
 * bệnh án/quan hệ loại), tần suất y lệnh. Trước đây mỗi họ chỉ
 * có validator tầng một (required/px/zt/enum riêng từng họ);
 * gọi thẳng /api/base vẫn gửi được audit/identity/top-level
 * thừa, entity field ngoài form (Ent overlay bind mọi prop
 * entity không phân biệt hoa/thường, alias trùng lấy khóa cuối
 * lặng lẽ), khóa sửa alias lệch nhau, entity-id tự chọn khi tạo
 * mới hoặc lệch khóa sửa, sửa chỉ kèm audit/field lạ thành ghi
 * chạm audit thành công giả.
 *
 * Đối chiếu gốc/UI/tier1: allowlist trường = field form thật
 * của BaseCrudClient từng trang (hideInForm audit không gửi)
 * cộng trường tier1 đã khóa là field entity thật (px cách dùng,
 * phí/cờ giường bệnh, ssmc/ssm_yb/ssmc_yb phẫu thuật); khóa sửa
 * + entity-id đúng từng họ (KeyInt yfId/cwId/yzpcId/keyValue,
 * keyValue/id, keyWord/keyValue/id loại từ điển, Key chuỗi quan
 * hệ loại phí). Chuẩn app HIS/EMR tương tự (OpenMRS/Bahmni:
 * creator/dateCreated/changedBy hệ thống đóng, validate phía
 * server) — giữ nguyên flow/nhãn gốc, chỉ vá sanitize.
 *
 * Validator chạy TRƯỚC validator tầng một từng họ trong
 * dispatch (1 import + 1 khối if ở base-bff): chỉ giữ
 * {khóa sửa?, entity:{allowlist}, orgScope="*" BFF cấp cho thư
 * viện chung}; cắt audit/identity/organize/top-level/entity
 * field lạ. Alias mọi hoa/thường vẫn nhận như API gốc nhưng
 * mọi khóa cùng trường phải khớp giá trị đã chuẩn hóa, lệch/
 * rỗng-cạnh-giá-trị-thật = mơ hồ chặn; entity vắng/list/phẳng
 * không thay entity được; entity-id chỉ đi kèm sửa và phải
 * khớp khóa sửa; sửa sau prune không còn trường form thật bị
 * chặn. Required/enum/độ dài vẫn do tier1 từng họ kiểm phía
 * sau (phòng thủ 2 lớp, không đổi thông điệp required gốc).
 * Payload hợp lệ UI qua nguyên dạng (một alias giữ spelling,
 * nhiều alias gộp canonical); lỗi tiếng Việt chỉ nêu tên
 * trường, không echo giá trị client.
 */

type FieldKind = 'text' | 'code' | 'fk' | 'int' | 'nonNegInt' | 'flag' | 'decimal';
type FieldSpec = readonly [name: string, kind: FieldKind, label: string];

interface ActionSpec {
  /** Tên bản ghi cho thông điệp khóa không hợp lệ. */
  record: string;
  /** Khóa sửa cấp cao nhất gốc (đủ để xác định sửa). */
  keyNames: readonly string[];
  /** Khóa sửa là số nguyên dương int32 (KeyInt) hay chuỗi (Key). */
  intKey: boolean;
  /** Field khóa chính trong entity UI gửi khi sửa (idField). */
  idField: string;
  fields: readonly FieldSpec[];
  /** Tier1 họ này chặn field entity lạ (không chỉ cắt) và
   * entity/Entity trùng cấp cao nhất: giữ nguyên ngữ nghĩa
   * chặt hơn đó thay vì cắt/gộp lặng lẽ. */
  strictUnknown?: boolean;
  /** Trường cha cây không được tự trỏ chính bản ghi đang sửa
   * (dot-2647 review116: ItemsType/SysChargeClassification —
   * đồng nhất rule FK tự-trỏ ở strict như core dot-2637/2647,
   * ParentId chuỗi số '07' vẫn là chính khóa 7). */
  selfParentField?: string;
}

const zt: FieldSpec = ['zt', 'flag', 'Hiệu lực'];
const px: FieldSpec = ['px', 'int', 'Thứ tự'];

const SPECS: Record<string, ActionSpec> = {
  SysMedicineUsage_SubmitForm: {
    record: 'cách dùng thuốc',
    keyNames: ['yfId', 'keyValue'],
    intKey: true,
    idField: 'yfId',
    fields: [
      ['yfCode', 'fk', 'Mã cách dùng'],
      ['yfmc', 'text', 'Tên cách dùng'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['yplx', 'code', 'Loại thuốc'],
      px,
      zt,
    ],
  },
  SysMedicineFormulation_SubmitForm: {
    record: 'dạng bào chế',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'jxId',
    fields: [
      ['jxmc', 'text', 'Tên'],
      ['jxCode', 'fk', 'Mã'],
      ['py', 'fk', 'Mã đầu chữ'],
      px,
      zt,
    ],
  },
  SysMedicineUnit_SubmitForm: {
    record: 'đơn vị thuốc',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'ypdwId',
    fields: [
      ['ypdwmc', 'text', 'Tên'],
      ['ypdwCode', 'fk', 'Mã'],
      px,
      zt,
    ],
  },
  SysMedicineClassification_SubmitForm: {
    record: 'phân loại thuốc',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'ypflId',
    fields: [
      ['ypflmc', 'text', 'Tên'],
      ['ypflCode', 'fk', 'Mã'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['bz', 'text', 'Ghi chú'],
      px,
      zt,
    ],
  },
  SysMedicineStorageIOMode_SubmitForm: {
    record: 'phương thức nhập xuất',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'crkfsId',
    fields: [
      ['crkfsmc', 'text', 'Tên'],
      ['crkfsCode', 'fk', 'Mã'],
      ['crkbz', 'code', 'Cờ xuất/nhập kho'],
      px,
      zt,
    ],
  },
  SysNation_SubmitForm: {
    record: 'dân tộc',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'mzId',
    fields: [
      ['mzCode', 'fk', 'Mã dân tộc'],
      ['mzmc', 'text', 'Tên dân tộc'],
      ['py', 'fk', 'Mã đầu chữ'],
      px,
      zt,
    ],
  },
  SysNationality_SubmitForm: {
    record: 'quốc tịch',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'gjId',
    fields: [
      ['gjCode', 'fk', 'Mã quốc tịch'],
      ['gjmc', 'text', 'Tên quốc tịch'],
      ['py', 'fk', 'Mã đầu chữ'],
      px,
      zt,
    ],
  },
  SysTCMSyndrome_SubmitForm: {
    record: 'chứng hậu Đông y',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'zhId',
    strictUnknown: true,
    fields: [
      ['zhmc', 'text', 'Tên'],
      ['zhCode', 'fk', 'Mã'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['wb', 'fk', 'Mã Wubi'],
      px,
      zt,
    ],
  },
  SysDiagnosis_SubmitForm: {
    record: 'chẩn đoán',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'zdId',
    fields: [
      ['zdmc', 'text', 'Tên chẩn đoán bản quốc gia lâm sàng'],
      ['zdCode', 'fk', 'Mã chẩn đoán bản quốc gia lâm sàng'],
      // dot-2760 review138 X-22: zdlx là mã từ điển
      // DiagnosisType (select WM/TCM) không phải text tự do —
      // 'fk' để strict isBadKeyText như tier1 key:true, rỗng
      // explicit vẫn giữ cho tier1 quyết xóa-chủ-đích.
      ['zdlx', 'fk', 'Loại chẩn đoán'],
      ['icd10', 'fk', 'ICD10'],
      ['icd10fjm', 'fk', 'ICD10 Mã bổ sung'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['zdmc_yb', 'text', 'Chẩn đoán bản BHYT'],
      ['zdCode_yb', 'fk', 'Mã bản BHYT'],
      ['wb', 'fk', 'Mã Wubi'],
      px,
      zt,
      ['mxb', 'flag', 'Bệnh mạn tính'],
    ],
  },
  SysDiagnosis_SurSubmitForm: {
    record: 'phẫu thuật',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'id',
    strictUnknown: true,
    fields: [
      ['ssm', 'fk', 'Mã phẫu thuật'],
      ['ssmc', 'text', 'Tên phẫu thuật'],
      ['ssm_yb', 'fk', 'Mã phẫu thuật BHYT'],
      ['ssmc_yb', 'text', 'Tên phẫu thuật BHYT'],
      ['ssjb', 'code', 'Cấp phẫu thuật'],
      ['sslx', 'code', 'Loại phẫu thuật'],
      ['pym', 'fk', 'Mã đầu chữ'],
      zt,
    ],
  },
  SysWardRoom_SubmitForm: {
    record: 'phòng bệnh',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'bfId',
    fields: [
      ['bqCode', 'fk', 'Khu bệnh'],
      ['bfNo', 'text', 'Số phòng'],
      ['bfCode', 'fk', 'Mã phòng'],
      ['ksCode', 'fk', 'Khoa'],
      ['bz', 'text', 'Ghi chú'],
      px,
      zt,
    ],
  },
  SysWardBed_SubmitForm: {
    record: 'giường bệnh',
    keyNames: ['cwId', 'keyValue'],
    intKey: true,
    idField: 'cwId',
    strictUnknown: true,
    fields: [
      ['bqCode', 'fk', 'Mã khu bệnh'],
      ['bfCode', 'fk', 'Phòng bệnh'],
      ['cwCode', 'fk', 'Mã'],
      ['cwmc', 'text', 'Tên'],
      ['cwlx', 'text', 'Loại giường bệnh'],
      ['cwdj', 'fk', 'Cấp giường bệnh'], // dot-2824 dict BedGrade
      ['jcbz', 'flag', 'Cờ thêm giường'],
      ['cwf', 'decimal', 'Phí giường bệnh'],
      ['djyyjsf', 'decimal', 'Phụ thu bệnh viện theo hạng'],
      ['bszlf', 'decimal', 'Phí điều trị phòng bệnh'],
      ['yymjkqjhf', 'decimal', 'Phí lọc không khí tiệt khuẩn y tế'],
      ['sfzy', 'flag', 'Chiếm giường'],
      px,
      zt,
    ],
  },
  ItemsType_SubmitForm: {
    record: 'loại từ điển',
    keyNames: ['keyWord', 'keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    selfParentField: 'ParentId',
    fields: [
      ['ParentId', 'fk', 'Cấp trên'],
      ['Name', 'text', 'Tên'],
      ['Code', 'fk', 'Mã'],
      px,
      ['Description', 'text', 'Ghi chú'],
      zt,
    ],
  },
  SysChargeClassification_SubmitForm: {
    record: 'phân loại phí',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'flId',
    selfParentField: 'ParentId',
    fields: [
      ['flCode', 'fk', 'Mã phân loại'],
      ['flmc', 'text', 'Tên phân loại'],
      ['ParentId', 'fk', 'Phân loại cấp trên'],
      ['py', 'fk', 'Mã đầu chữ'],
      px,
      zt,
    ],
  },
  SysAgriInsuranceChargeCategory_SubmitForm: {
    record: 'phân loại bảo hiểm nông nghiệp',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'dlId',
    fields: [
      ['dlmc', 'text', 'Tên phân loại'],
      ['dlCode', 'fk', 'Mã phân loại'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['mzzybz', 'text', 'Ngoại trú/nội trú'],
      px,
      zt,
    ],
  },
  SysMedicalRecordChargeCategory_SubmitForm: {
    record: 'phân loại phí bệnh án',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'dlId',
    fields: [
      ['dlmc', 'text', 'Tên phân loại'],
      ['dlCode', 'fk', 'Mã phân loại'],
      ['py', 'fk', 'Mã đầu chữ'],
      px,
      zt,
    ],
  },
  SysChargeCategoryTypeRelation_SubmitForm: {
    record: 'quan hệ phân loại phí',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    fields: [
      ['Type', 'fk', 'Loại'], // dot-2824 dict ChargeCateType
      ['dlCode', 'fk', 'Phân loại phí'],
      px,
      zt,
    ],
  },
  SysMedicalOrderFrequency_SubmitForm: {
    record: 'tần suất y lệnh',
    keyNames: ['yzpcId', 'keyValue'],
    intKey: true,
    idField: 'yzpcId',
    fields: [
      ['yzpcCode', 'fk', 'Mã'],
      ['yzpcmc', 'text', 'Tên tần suất'],
      ['yzpcmcsm', 'text', 'Mô tả tên'],
      // dot-2653 review118: tier1 nonNegInt required, số âm
      // fail-closed ngay strict (trước đây kind int cho qua).
      ['zxcs', 'nonNegInt', 'Số lần thực hiện'],
      ['zxzq', 'nonNegInt', 'Chu kỳ thực hiện'],
      ['zxzqdw', 'code', 'Đơn vị thời gian chu kỳ thực hiện'],
      ['zbz', 'code', 'Cờ tuần'],
      ['zxsj', 'text', 'Thời gian thực hiện'],
      zt,
    ],
  },
};

export const CATALOG_STRICT_ACTIONS = Object.keys(SPECS);

const FLAG_ON = new Set(['1', 'true', 'on']);
const FLAG_OFF = new Set(['0', 'false', 'off']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

const CUT_FIELDS = new Set([
  'creatorcode', 'createtime', 'lastmodifiercode',
  'lastmodifytime', 'organizeid', 'toporganizeid',
  'userid', 'staffid', 'usercode', 'rygh', 'username',
  'appid', 'token', 'isroot', 'isadministrator',
]);

/**
 * dot-2656 review119: alias khóa padded/fullwidth/zero-width
 * (' keyValue', ' px', ' CreatorCode') không khớp
 * matchingKeys nên bị cắt lặng lẽ khi rebuild allowlist —
 * sửa thành tạo mới, px/zt/parent ý định mất. Khóa mà dạng
 * gấp (NFKC + bỏ zero-width + trim + lower) trùng tên đã
 * biết nhưng không phải alias hoa/thường thật là mơ hồ
 * đích, fail-closed (đồng bộ core-submit-strict).
 */
// dot-2713 review130: gấp tên khóa gỡ đủ tập ẩn/control/
// lone-surrogate/noncharacter như alias-guard (trước chỉ
// 200B-200D/FEFF nên 'key\u2060Value' bị cắt lặng lẽ).
function hasAliasKey(
  record: Record<string, unknown>,
  knownLowers: ReadonlySet<string>,
): boolean {
  return Object.keys(record).some((key) => {
    const folded = key
      .normalize('NFKC')
      .replace(
        // eslint-disable-next-line no-control-regex, no-misleading-character-class
        /[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff9-\ufffb\ud800-\udfff\ufdd0-\ufdef\ufffe\uffff\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}]/gu,
        '',
      )
      .trim()
      .toLowerCase();
    return knownLowers.has(folded) && key.toLowerCase() !== folded;
  });
}

/**
 * Khóa/FK chuỗi chứa whitespace nội bộ/phẩy/control/
 * zero-width hoặc placeholder cây '&nbsp;' là identity/FK
 * không thể tồn tại (tiền lệ relation/delete-form dot-2601).
 * dot-2706 review129: + ký tự ẩn/bidi/fullwidth như
 * alias-guard (audit-display dot-2702).
 * dot-2713 review130: + FFFD/noncharacter/lone surrogate.
 */
function isBadKeyText(value: string): boolean {
  return (
    value.length > 256 ||
    value.toLowerCase() === '&nbsp;' ||
    // eslint-disable-next-line no-control-regex, no-misleading-character-class
    /[\s,\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uff01-\uff65\uffa0\uffe0-\uffef\ufff9-\ufffb\ufffd\ufdd0-\ufdef\ufffe\uffff\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}\u{1fffe}\u{1ffff}\u{2fffe}\u{2ffff}\u{3fffe}\u{3ffff}\u{4fffe}\u{4ffff}\u{5fffe}\u{5ffff}\u{6fffe}\u{6ffff}\u{7fffe}\u{7ffff}\u{8fffe}\u{8ffff}\u{9fffe}\u{9ffff}\u{afffe}\u{affff}\u{bfffe}\u{bffff}\u{cfffe}\u{cffff}\u{dfffe}\u{dffff}\u{efffe}\u{effff}\u{ffffe}\u{fffff}\u{10fffe}\u{10ffff}]/u.test(value) ||
    // dot-2886 review157: đồng bộ 6 họ auditCodeDisplay
    // (dot-2733/2739/2745/2751) — default-ignorable còn sót,
    // dạng gấp NFKC (so NFKC với NFC để tiếng Việt tổ hợp qua),
    // \p{C} + braille blank, homoglyph 7 script, dấu phân cách
    // giả mạo, combining mark đứng đầu. Ghi tạo identity mà
    // audit đọc coi giả mạo là lệch lớp.
    value.normalize('NFKC') !== value.normalize('NFC') ||
    /[\u180b-\u180d\ufff0-\ufff8\ufffc\u{1bca0}-\u{1bca3}\u{1d173}-\u{1d182}\u2800\u2010\u2012-\u2015\u2212\u3002\u00b7\u0387\u2027\u22c5\u2044\u2215\u29f5\u02cd]/u.test(value) ||
    /\p{C}/u.test(value) ||
    /[\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Armenian}\p{Script=Cherokee}\p{Script=Coptic}\p{Script=Lisu}\p{Script=Canadian_Aboriginal}]/u.test(value) ||
    /^\p{M}/u.test(value) ||
    // dot-2713 review130: lone surrogate là ký tự hỏng (notice dot-2686).
    /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(value)
  );
}

/** Khóa sửa chuẩn hóa thành chuỗi so sánh; null = rỗng/vắng. */
function normalizeKey(
  value: unknown,
  intKey: boolean,
): string | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  if (intKey) {
    const parsed =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^\+?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 2147483647) {
      return undefined;
    }
    return String(parsed);
  }
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  // dot-2656 review119: khóa chuỗi whitespace/phẩy/control
  // nội bộ là identity không thể tồn tại, chặn như relation.
  if (isBadKeyText(trimmed)) return undefined;
  return trimmed;
}

type Normalized =
  | { comparable: string; output: unknown }
  | 'absent'
  | null;

/**
 * dot-2683 review125 X-22: decimal .NET tối đa 29 chữ số ý
 * nghĩa (tiền lệ project-submit isDecimalText); chuỗi dài hơn
 * qua Number() mất chính xác/String() ra '1e+30', số JSON dạng
 * mũ (1e21/1e-7) cũng vậy — fail-closed như tier1.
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

function normalizeField(kind: FieldKind, value: unknown): Normalized {
  if (kind === 'text' || kind === 'code' || kind === 'fk') {
    // Chuỗi rỗng giữ nguyên: required/xóa-chủ-đích do tier1
    // từng họ quyết. Text chỉ nhận chuỗi như tier1 (số/bool
    // là lệch dạng, không ép chuỗi lặng lẽ); code là select
    // enum tier1 vẫn nhận số JSON rồi ép chuỗi (yplx/crkbz/
    // ssjb/sslx/zxzqdw/zbz).
    if (typeof value === 'string') {
      const trimmed = value.trim();
      // dot-2665 review122: FK selector khu/phòng/khoa +
      // quan hệ phân loại mã whitespace/phẩy/control/
      // zero-width/'&nbsp;' là FK không thể tồn tại như
      // khóa/parent dot-2656 (đồng bộ core); rỗng explicit
      // giữ cho tier1 quyết required. dot-2675 review124:
      // mã gốc của chính bản ghi (own-code yfCode/jxCode/
      // zdCode/icd10/cwCode/yzpcCode/...) cũng kind fk —
      // mã rác tạo bản ghi không selector nào tham chiếu
      // nổi vì phía FK đã chặn mã dạng đó.
      // dot-2806 review145: ParentId FK cây ItemsType/
      // SysChargeClassification cũng fk (trước 'text' 2/2 spec
      // catalog họ này; rác vốn đã bị guard selfParent chặn).
      // dot-2800 review144: py/wb/pym mã tra cứu cũng fk
      // (trước 'text' cả 13 spec catalog; rỗng explicit
      // py tùy chọn vẫn qua cho tier1 quyết xóa/required).
      if (kind === 'fk' && trimmed !== '' && isBadKeyText(trimmed)) {
        return null;
      }
      return { comparable: trimmed, output: trimmed };
    }
    if (
      kind === 'code' &&
      typeof value === 'number' &&
      // dot-2656 review119: enum/mã số thập phân/mũ (0.5,
      // 1e21 -> '1e+21') ép chuỗi là mã không thể hợp lệ.
      Number.isSafeInteger(value)
    ) {
      return { comparable: String(value), output: String(value) };
    }
    return null;
  }
  if (typeof value === 'string' && value.trim() === '') return 'absent';
  if (kind === 'int' || kind === 'nonNegInt') {
    const parsed =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^-?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (
      !Number.isInteger(parsed) ||
      parsed < -2147483648 ||
      parsed > 2147483647 ||
      (kind === 'nonNegInt' && parsed < 0)
    ) {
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
        : /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(text)
          ? Number(text)
          : Number.NaN;
    if (!Number.isFinite(parsed) || !isDecimalText29(text)) return null;
    const canonical = canonicalDecimalText(text);
    return { comparable: canonical, output: canonical };
  }
  // flag: một alias giữ nguyên dạng UI, so nghĩa bật/tắt.
  const on =
    typeof value === 'boolean'
      ? value
      : value === 1
        ? true
        : value === 0
          ? false
          : typeof value === 'string' &&
              FLAG_ON.has(value.trim().toLowerCase())
            ? true
            : typeof value === 'string' &&
                FLAG_OFF.has(value.trim().toLowerCase())
              ? false
              : null;
  if (on === null) return null;
  return {
    comparable: on ? '1' : '0',
    output: typeof value === 'string' ? value.trim() : value,
  };
}

/** Chuẩn hóa entity về allowlist; lỗi tiếng Việt khi lệch. */
function normalizeEntity(
  spec: ActionSpec,
  entity: Record<string, unknown>,
  editKey: string | null,
): Record<string, unknown> | string {
  const recordError = `Bản ghi ${spec.record} không hợp lệ`;
  const out: Record<string, unknown> = {};
  let realFields = 0;

  // dot-2656 review119: alias padded/fullwidth của field/
  // id/audit/identity trong entity chặn thay vì cắt lặng.
  if (
    hasAliasKey(
      entity,
      new Set([
        ...spec.fields.map(([name]) => name.toLowerCase()),
        spec.idField.toLowerCase(),
        'id',
        ...CUT_FIELDS,
      ]),
    )
  ) {
    return recordError;
  }

  if (spec.strictUnknown) {
    const allowed = new Set([
      ...spec.fields.map(([name]) => name.toLowerCase()),
      spec.idField.toLowerCase(),
      'id',
    ]);
    for (const key of Object.keys(entity)) {
      const lower = key.toLowerCase();
      if (!allowed.has(lower) && !CUT_FIELDS.has(lower)) {
        return `Trường dữ liệu ${spec.record} không hợp lệ`;
      }
    }
  }

  for (const [name, kind, label] of spec.fields) {
    const keys = matchingKeys(entity, name.toLowerCase());
    if (keys.length === 0) continue;
    let merged: { comparable: string; output: unknown } | null = null;
    let absent = false;
    for (const key of keys) {
      const normalized = normalizeField(kind, entity[key]);
      if (normalized === null) return `Trường ${label} không hợp lệ`;
      if (normalized === 'absent') {
        absent = true;
        continue;
      }
      // Text rỗng cạnh giá trị thật cũng là mơ hồ thứ tự khóa
      // ở Ent (comparable '' lệch giá trị thật) nên chặn ở
      // nhánh lệch dưới; rỗng toàn bộ giữ '' cho tier1.
      if (merged !== null && merged.comparable !== normalized.comparable) {
        return `Trường ${label} không hợp lệ`;
      }
      if (merged === null) merged = normalized;
    }
    if (absent && merged !== null) return `Trường ${label} không hợp lệ`;
    if (
      merged !== null &&
      spec.selfParentField?.toLowerCase() === name.toLowerCase() &&
      merged.comparable !== ''
    ) {
      // dot-2650 review117: tự-làm-cha khác hoa/thường vẫn là
      // chính bản ghi dưới SQL collation CI (tiền lệ Project
      // sjkmdm dot-2505) nên so không phân biệt hoa/thường
      // (giữ tương đương số '07' = khóa 7); họ intKey
      // (SysChargeClassification flId nguyên dương) ParentId
      // âm/chữ/thập phân/vượt int32 là FK không thể tồn tại,
      // fail-closed ngay strict thay vì chờ tier1. ''/'0'
      // về gốc giữ nguyên.
      const impossibleIntFk =
        spec.intKey &&
        !(
          /^\+?\d+$/.test(merged.comparable) &&
          Number(merged.comparable) <= 2147483647
        );
      if (
        impossibleIntFk ||
        // dot-2656 review119: ParentId whitespace/phẩy/
        // control/zero-width/'&nbsp;' là FK rác mọi họ cây.
        isBadKeyText(merged.comparable) ||
        (editKey !== null &&
          (merged.comparable.toLowerCase() === editKey.toLowerCase() ||
            (/^\+?\d+$/.test(merged.comparable) &&
              /^\+?\d+$/.test(editKey) &&
              Number(merged.comparable) === Number(editKey))))
      ) {
        return `Trường ${label} không hợp lệ`;
      }
    }
    if (merged !== null) {
      out[keys.length === 1 ? keys[0] : name] =
        keys.length > 1 && kind === 'flag'
          ? merged.comparable
          : merged.output;
      realFields += 1;
    }
  }

  // entity-id (idField + Id/id generic) chỉ đi kèm sửa và phải
  // khớp khóa sửa; tạo mới kèm id là client tự chọn khóa chính.
  const idLowers = new Set([spec.idField.toLowerCase(), 'id']);
  let entityId: string | null = null;
  let entityIdKey = spec.idField;
  let entityIdCount = 0;
  for (const lower of idLowers) {
    for (const key of matchingKeys(entity, lower)) {
      const normalized = normalizeKey(entity[key], spec.intKey);
      if (
        normalized === null ||
        normalized === undefined ||
        editKey === null ||
        normalized !== editKey
      ) {
        return recordError;
      }
      entityId = normalized;
      entityIdKey = key;
      entityIdCount += 1;
    }
  }
  if (entityId !== null) {
    out[entityIdCount === 1 ? entityIdKey : spec.idField] = spec.intKey
      ? Number(entityId)
      : entityId;
  }

  // Sửa chỉ kèm audit/identity/field lạ (bị cắt hết) là ghi
  // chạm audit thành công giả nên chặn; sửa chỉ entity-id/
  // rỗng giữ overlay cũ là hành vi tier1 đã khóa từng họ.
  const allowedLowers = new Set([
    ...spec.fields.map(([name]) => name.toLowerCase()),
    spec.idField.toLowerCase(),
    'id',
  ]);
  const hadCutField = Object.keys(entity).some(
    (k) => !allowedLowers.has(k.toLowerCase()),
  );
  if (editKey !== null && realFields === 0 && hadCutField) {
    return 'Vui lòng nhập ít nhất một trường trước khi lưu';
  }
  return out;
}

export function validateCatalogSubmitStrict(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const spec = SPECS[action];
  if (!spec) return null;
  const recordError = `Bản ghi ${spec.record} không hợp lệ`;

  // dot-2656 review119: alias padded/fullwidth của khóa sửa/
  // entity/audit/identity chặn thay vì cắt lặng (sửa thành
  // tạo mới).
  if (
    hasAliasKey(
      payload,
      new Set([
        ...spec.keyNames.map((k) => k.toLowerCase()),
        'id',
        'entity',
        ...CUT_FIELDS,
      ]),
    )
  ) {
    return recordError;
  }

  // Khóa sửa mọi hoa/thường phải cùng một giá trị; khóa rỗng
  // cạnh khóa thật là mơ hồ ưu tiên lặng lẽ nên chặn, rỗng toàn
  // bộ = tạo mới như tier1. 'id' ngoài keyNames gốc chỉ được
  // khớp khóa sửa, không tự nó thành khóa sửa (tần suất/cách
  // dùng/giường bệnh API không nhận id đơn độc).
  let editKey: string | null = null;
  let editKeyName = 'keyValue';
  let editKeyCount = 0;
  let editKeyEmpty = false;
  let editKeyOutput: unknown = null;
  let emptyKeyName: string | null = null;
  for (const keyName of spec.keyNames) {
    for (const key of matchingKeys(payload, keyName.toLowerCase())) {
      const normalized = normalizeKey(payload[key], spec.intKey);
      if (normalized === undefined) return recordError;
      if (normalized === null) {
        editKeyEmpty = true;
        emptyKeyName = key;
        continue;
      }
      if (editKey !== null && editKey !== normalized) return recordError;
      editKey = normalized;
      editKeyName = key;
      // Một alias giữ nguyên dạng đã gửi (chuỗi trim/số) như
      // tier1/upstream cũ; nhiều alias gộp keyValue chuỗi.
      editKeyOutput =
        typeof payload[key] === 'string'
          ? (payload[key] as string).trim()
          : payload[key];
      editKeyCount += 1;
    }
  }
  if (editKeyEmpty && editKey !== null) return recordError;
  if (!spec.keyNames.some((k) => k.toLowerCase() === 'id')) {
    for (const key of matchingKeys(payload, 'id')) {
      const normalized = normalizeKey(payload[key], spec.intKey);
      if (
        normalized === undefined ||
        (normalized !== null && normalized !== editKey)
      ) {
        return recordError;
      }
    }
  }
  if (editKeyCount > 1) editKeyName = 'keyValue';

  // entity mọi hoa/thường phải là object và khớp nhau sau
  // chuẩn hóa; vắng/list/phẳng không thay entity được.
  const entityKeys = matchingKeys(payload, 'entity');
  if (spec.strictUnknown && entityKeys.length > 1) return recordError;
  if (entityKeys.length === 0) {
    return `Vui lòng nhập ${spec.fields[0][2]}`;
  }
  let entity: Record<string, unknown> | null = null;
  for (const key of entityKeys) {
    const raw = payload[key];
    if (!isPlainRecord(raw)) return recordError;
    const normalized = normalizeEntity(spec, raw, editKey);
    if (typeof normalized === 'string') return normalized;
    if (entity !== null) {
      const semantic = (e: Record<string, unknown>) => {
        const copy: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(e)) {
          const lower = k.toLowerCase();
          copy[lower] =
            lower === 'zt' || lower === 'mxb' || lower === 'jcbz' || lower === 'sfzy'
              ? v === true ||
                v === 1 ||
                (typeof v === 'string' &&
                  FLAG_ON.has(v.trim().toLowerCase()))
                ? '1'
                : '0'
              : String(v);
        }
        return copy;
      };
      if (
        JSON.stringify(semantic(entity)) !==
        JSON.stringify(semantic(normalized))
      ) {
        return recordError;
      }
    } else {
      entity = normalized;
    }
  }
  if (entity === null) return `Vui lòng nhập ${spec.fields[0][2]}`;

  const orgScope = payload.orgScope === '*' ? '*' : undefined;
  for (const key of Object.keys(payload)) delete payload[key];
  if (editKey !== null) {
    payload[editKeyName] =
      editKeyCount > 1
        ? spec.intKey
          ? Number(editKey)
          : editKey
        : editKeyOutput;
  } else if (emptyKeyName !== null) {
    // Khóa rỗng = tạo mới như tier1, giữ nguyên khóa rỗng đã
    // gửi thay vì đổi payload upstream.
    payload[emptyKeyName] = '';
  }
  payload.entity = entity;
  if (orgScope) payload.orgScope = orgScope;
  return null;
}

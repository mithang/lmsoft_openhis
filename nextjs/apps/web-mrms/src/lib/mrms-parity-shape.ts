/**
 * dot-1341: khóa nhạy cảm + hình dạng dữ liệu parity MRMS.
 *
 * Panel chi tiết trước đây render mọi Object.entries của dòng nên lộ
 * OrganizeId (itemEntity/bafeeRelVO/PatZDListVO) và — khi sửa shape
 * GetFormJson/GetFormJsonFee (BasyVO object đơn) — cả JKKH/PATID/DH/địa
 * chỉ/SFZH. Cùng một denylist dùng cho: cột tự động của lưới, panel chi
 * tiết và strip đệ quy ở BFF (mrms-api.stripSensitive) để payload trả
 * browser cũng không còn các trường này. So khớp không phân biệt
 * hoa/thường vì VO MRMS trộn PascalCase (OrganizeId, SFZH) và thường.
 */
const SENSITIVE_KEYS = new Set([
  // Tổ chức / định danh bệnh nhân / giấy tờ / thẻ
  'organizeid', 'toporganizeid', 'jkkh', 'patid', 'healthcardno',
  'sfzh', 'sfz', 'sfzhm', 'cardno', 'zjh',
  // Điện thoại (DH bệnh nhân, DWDH cơ quan, LXRDH người liên hệ)
  'dh', 'dwdh', 'lxrdh',
  // dot-1374: tên người liên hệ (LXRXM ở BasyVO/MrbasyEntity, lxr ở
  // PatListVO/ZybrjbxxVO/BabasyVO) — cùng gói thông tin liên hệ với
  // LXRDH/LXRDZ đã strip ở dot-1341; không flow Next.js nào dùng trường
  // này ở response (grep web-mrms: 0 cột tường minh/form prefill). Tên
  // bệnh nhân XM giữ nguyên vì là định danh hồ sơ trên lưới; quan hệ
  // GX/lxrgx một mình không định danh nên giữ.
  'lxrxm', 'lxr',
  // Địa chỉ: hiện tại (XZZ), hộ khẩu (HKDZ), liên hệ (LXRDZ), cơ quan
  // (GZDWJDZ), nơi sinh (CSD) + mã bưu chính. Thành phần tỉnh/thành/
  // quận-huyện/đường (*_SN/_SI/_QX/_JD) khớp generic ở dưới.
  'xzz', 'hkdz', 'lxrdz', 'gzdwjdz', 'csd', 'address',
  'xzzyb', 'hkdyb', 'dwyb',
]);

// dot-1374 + dot-1390: thành phần địa chỉ generic *_SN (tỉnh)/_SI
// (thành phố)/_QX (quận-huyện)/_JD (đường); liệt kê từng tiền tố
// (dot-1341) sẽ lọt nếu VO thêm tiền tố địa chỉ mới (vd GZDWJDZ_SN).
// Kiểm chứng toàn repo .cs (dot-1390, grep không phân biệt hoa/thường
// tại ec1776950): 34 khóa phân biệt — 16 khóa CSD/XZZ/HKDZ/LXRDZ × 4
// hậu tố, CSDZ_QX (CIS MedicalDTO, quận/huyện nơi sinh), 16 khóa tiền
// tố chứa underscore R_CSD/R_XZZ/R_HKDZ/R_LXRDZ × 4 hậu tố (EMR
// BasyRelVO, map thẳng sang CSD_SN... ở MRHomePageDmnService) — và
// đúng 1 khóa nghiệp vụ KHÔNG phải địa chỉ: sx_qx (BabasyVO MRMS/EMR,
// nhóm truyền máu sx_hxb/sx_xxb/sx_xj/sx_qx/sx_qt; _qx ở đây là toàn
// huyết, không phải quận/huyện). Regex dot-1374 (tiền tố >= 2 ký tự,
// không underscore) vừa lọt R_*_SN/GZDW_JDZ_SN vừa nuốt sx_qx.
// Quy tắc dot-1390: tiền tố gồm các đoạn [a-z0-9] nối bằng underscore
// đơn (không đầu/cuối/đôi), tổng ký tự chữ-số >= 3 nếu không có
// underscore (CSD/XZZ/FOO khớp, sx/a/Ab không) và >= 4 nếu có
// underscore (R_CSD/GZDW_JDZ khớp, a_bc không) — đủ khớp mọi khóa địa
// chỉ thật + tiền tố mới cùng dạng, không nuốt sx_qx.
const ADDRESS_COMPONENT_RE = /^[a-z0-9]+(?:_[a-z0-9]+)*_(sn|si|qx|jd)$/;

function isAddressComponentKey(k: string): boolean {
  if (!ADDRESS_COMPONENT_RE.test(k)) return false;
  const prefix = k.slice(0, -3); // bỏ _sn/_si/_qx/_jd
  const alnum = prefix.replace(/_/g, '').length;
  return prefix.includes('_') ? alnum >= 4 : alnum >= 3;
}

export function isSensitiveParityKey(key: string): boolean {
  const k = key.toLowerCase();
  return SENSITIVE_KEYS.has(k) || isAddressComponentKey(k);
}

/**
 * dot-1374: xmldata của LoadMedicalRecordHtml là nội dung file mẫu HTML
 * DCWriter trên máy chủ (RecordControllers.cs: đọc
 * DcWriterFileRoter + blxtml + tên mẫu + ".html"; gốc .NET Web trả JSON
 * cho trình sửa PreViewV2 nạp vào editor, không in mã thô ra lưới).
 * Next.js chưa có editor đó: giữ nguyên sẽ dump toàn bộ markup (kể cả
 * script trong mẫu) thành text thô ở ô lưới/panel chi tiết và trong
 * payload BFF — không đọc được, không phải bản xem trước. Thay bằng
 * placeholder ghi rõ có mẫu + độ dài; null/rỗng giữ nguyên (note của
 * backend đã giải thích khi không đọc được file). Không render HTML
 * (tránh XSS từ file mẫu) và không mất tín hiệu "đã tải được mẫu".
 */
export function sanitizeXmldataValue(v: unknown): unknown {
  if (v === null || v === undefined || v === '') return v;
  if (typeof v === 'string') {
    // Idempotent: BFF đã thay placeholder thì parityRowsOf giữ nguyên,
    // không tính lại độ dài của chính placeholder.
    if (/^\[Mẫu HTML DCWriter: \d+ ký tự — không hiển thị mã thô\]$/.test(v)) return v;
    return `[Mẫu HTML DCWriter: ${v.length} ký tự — không hiển thị mã thô]`;
  }
  return '[Nội dung mẫu DCWriter — không hiển thị mã thô]';
}

/** Bỏ khóa nhạy cảm đệ quy (mảng + object lồng như zdlist/oplist, record). */
export function stripSensitiveDeep<T>(data: T): T {
  if (Array.isArray(data)) return data.map((d) => stripSensitiveDeep(d)) as T;
  if (data && typeof data === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      // dot-527 (fix-forward dot-1341): __proto__ gán qua out[k] sẽ đặt
      // prototype thay vì own property — loại cùng khóa nhạy cảm, mọi cấp.
      // constructor/prototype là own property thường, giữ nguyên như dot-527.
      if (k.toLowerCase() === '__proto__') continue;
      if (isSensitiveParityKey(k)) continue;
      // dot-1374: xmldata không strip hẳn (mất tín hiệu có mẫu) mà thay
      // placeholder an toàn ngay ở BFF — payload browser không còn markup.
      out[k] = k.toLowerCase() === 'xmldata'
        ? sanitizeXmldataValue(v)
        : stripSensitiveDeep(v);
    }
    return out as T;
  }
  return data;
}

/** Entries panel chi tiết: lọc khóa nhạy cảm, giá trị lồng cũng đã strip. */
export function visibleDetailEntries(
  detail: Record<string, unknown>,
): [string, unknown][] {
  return Object.entries(stripSensitiveDeep(detail));
}

/**
 * Endpoint parity trả object đơn, không phải lưới {rows}:
 * - MainRecord/GetFormJson, GetFormJsonFee: BasyVO (MainRecordController
 *   MRMS.API) — trước đây rowsOf chỉ nhận array/{rows} nên lưới luôn rỗng.
 * - Record/LoadMedicalRecordHtml: {xmldata, templateId, templateName,
 *   note, record: medicalRecordVO} — làm phẳng record vào dòng, giữ
 *   template/note, xmldata thay placeholder an toàn (dot-1374, xem
 *   sanitizeXmldataValue), OrganizeId trong record bị strip ở
 *   BFF/detail như trên.
 */
// dot-2176: export để parityTotalOf (MrmsParity) phân loại cùng
// contract endpoint khi kiểm tổng, không khai báo trùng danh sách.
export const SINGLE_OBJECT_ENDPOINTS = new Set([
  '/api/MainRecord/GetFormJson',
  '/api/MainRecord/GetFormJsonFee',
  '/api/Record/LoadMedicalRecordHtml',
]);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** BasyVO rỗng (không keyValue/zyh) toàn null/0/ngày mặc định -> không dòng. */
function hasMeaningfulValue(v: unknown): boolean {
  if (v === null || v === undefined || v === false) return false;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return v.trim() !== '' && !v.startsWith('0001-01-01');
  if (Array.isArray(v)) return v.some(hasMeaningfulValue);
  if (isPlainObject(v)) return Object.values(v).some(hasMeaningfulValue);
  return true;
}

/**
 * dot-1390: sanitize xmldata đệ quy (mọi casing, mọi cấp lồng) mà
 * không strip khóa nhạy cảm — parityRowsOf chỉ lo hình dạng dòng +
 * không dump markup mẫu DCWriter; strip vẫn là việc của BFF/chi tiết/
 * cột tự động. Idempotent nhờ sanitizeXmldataValue (placeholder qua
 * BFF giữ nguyên). Không mutate input: chỉ clone dọc đường chứa
 * xmldata cần thay, nhánh không đổi giữ nguyên tham chiếu.
 */
function sanitizeXmldataDeep<T>(data: T): T {
  if (Array.isArray(data)) {
    let changed = false;
    const out = data.map((d) => {
      const s = sanitizeXmldataDeep(d);
      if (s !== d) changed = true;
      return s;
    });
    return (changed ? out : data) as T;
  }
  if (isPlainObject(data)) {
    let out: Record<string, unknown> | null = null;
    for (const [k, v] of Object.entries(data)) {
      // __proto__ không đệ quy/gán (như stripSensitiveDeep dot-527):
      // BFF/chi tiết đã loại khóa này, ở đây giữ nguyên trong bản clone
      // bằng spread nếu có khóa khác phải thay.
      if (k.toLowerCase() === '__proto__') continue;
      const s = k.toLowerCase() === 'xmldata'
        ? sanitizeXmldataValue(v)
        : sanitizeXmldataDeep(v);
      if (s !== v) {
        out ??= { ...data };
        out[k] = s;
      }
    }
    return (out ?? data) as T;
  }
  return data;
}

export function parityRowsOf(
  data: unknown,
  endpoint: string,
): Record<string, unknown>[] {
  // dot-1390: sanitize xmldata ở MỌI nhánh trả dòng (array, {rows},
  // object đơn GetFormJson/GetFormJsonFee, LoadMedicalRecordHtml) —
  // trước đây chỉ nhánh LoadMedicalRecordHtml sanitize nên dữ liệu
  // không qua BFF ở nhánh array/rows vẫn dump markup thô ra lưới.
  if (Array.isArray(data)) {
    return data.filter(isPlainObject).map((r) => sanitizeXmldataDeep(r));
  }
  if (!isPlainObject(data)) return [];
  if (Array.isArray(data.rows)) {
    return data.rows.filter(isPlainObject).map((r) => sanitizeXmldataDeep(r));
  }
  if (!SINGLE_OBJECT_ENDPOINTS.has(endpoint)) return [];
  if (endpoint === '/api/Record/LoadMedicalRecordHtml') {
    const { record, ...rest } = data;
    const row = sanitizeXmldataDeep(
      { ...rest, ...(isPlainObject(record) ? record : {}) },
    );
    return hasMeaningfulValue(row) ? [row] : [];
  }
  const row = sanitizeXmldataDeep(data);
  return hasMeaningfulValue(row) ? [row] : [];
}

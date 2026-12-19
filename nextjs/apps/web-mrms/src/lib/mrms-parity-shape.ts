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
  // Địa chỉ: hiện tại (XZZ), hộ khẩu (HKDZ), liên hệ (LXRDZ), cơ quan
  // (GZDWJDZ), nơi sinh (CSD) + thành phần tỉnh/huyện/xã/đường và mã bưu chính
  'xzz', 'hkdz', 'lxrdz', 'gzdwjdz', 'csd', 'address',
  'xzz_sn', 'xzz_si', 'xzz_qx', 'xzz_jd',
  'hkdz_sn', 'hkdz_si', 'hkdz_qx', 'hkdz_jd',
  'lxrdz_sn', 'lxrdz_si', 'lxrdz_qx', 'lxrdz_jd',
  'csd_sn', 'csd_si', 'csd_qx', 'csd_jd',
  'xzzyb', 'hkdyb', 'dwyb',
]);

export function isSensitiveParityKey(key: string): boolean {
  return SENSITIVE_KEYS.has(key.toLowerCase());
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
      out[k] = stripSensitiveDeep(v);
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
 *   template/note/xmldata đúng contract, OrganizeId trong record bị
 *   strip ở BFF/detail như trên.
 */
const SINGLE_OBJECT_ENDPOINTS = new Set([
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

export function parityRowsOf(
  data: unknown,
  endpoint: string,
): Record<string, unknown>[] {
  if (Array.isArray(data)) return data.filter(isPlainObject);
  if (!isPlainObject(data)) return [];
  if (Array.isArray(data.rows)) return data.rows.filter(isPlainObject);
  if (!SINGLE_OBJECT_ENDPOINTS.has(endpoint)) return [];
  if (endpoint === '/api/Record/LoadMedicalRecordHtml') {
    const { record, ...rest } = data;
    const row = { ...rest, ...(isPlainObject(record) ? record : {}) };
    return hasMeaningfulValue(row) ? [row] : [];
  }
  return hasMeaningfulValue(data) ? [data] : [];
}

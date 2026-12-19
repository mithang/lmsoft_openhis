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

// dot-1374: thành phần địa chỉ generic — BasyVO có đúng 4 tiền tố
// CSD/XZZ/HKDZ/LXRDZ × _SN (tỉnh)/_SI (thành phố)/_QX (quận-huyện)/_JD
// (đường) và đó là toàn bộ khóa *_SN/_SI/_QX/_JD trong MRMS backend;
// liệt kê từng tiền tố (dot-1341) sẽ lọt nếu VO thêm tiền tố địa chỉ mới
// (vd GZDWJDZ_SN). Tiền tố >= 2 ký tự để không nuốt khóa ngắn lạ.
const ADDRESS_COMPONENT_RE = /^[a-z0-9]{2,}_(sn|si|qx|jd)$/;

export function isSensitiveParityKey(key: string): boolean {
  const k = key.toLowerCase();
  return SENSITIVE_KEYS.has(k) || ADDRESS_COMPONENT_RE.test(k);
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
    // dot-1374: BFF đã thay placeholder; sanitize lại ở đây để dữ liệu
    // không qua BFF cũng không dump markup thô ra lưới/chi tiết.
    for (const k of Object.keys(row)) {
      if (k.toLowerCase() === 'xmldata') row[k] = sanitizeXmldataValue(row[k]);
    }
    return hasMeaningfulValue(row) ? [row] : [];
  }
  return hasMeaningfulValue(data) ? [data] : [];
}

/**
 * Denylist cột động Sett (dot-1338, preferred-scan §5/§10.2).
 *
 * Các bảng động Sett render hợp mọi key Sett.API trả về, mà OrderQuery là
 * `select * from order_info` (OrderService.cs:72 — có OrganizeId, CardNo,
 * patid, dzId, CreatorCode, Id) và PatientLisReport/Detail là `select *`
 * từ Lis_Report_MZ/ZY (PatientAnonService.cs:178,214,233 — có OrganizeId).
 * Không lọc thì cột kỹ thuật/nhạy cảm thành cột bảng + lọt ra CSV/print.
 *
 * Helper này là điểm lọc DUY NHẤT cho mọi cơ chế cột động Sett
 * (dynamicColumns, 3 columnsOf, genericRowsToSection). So khớp tên cột
 * không phân biệt hoa/thường. Cột khai báo tường minh ở component (kh, zjh
 * ở khối danh tính...) không đi qua đây nên không bị ảnh hưởng; cột nghiệp
 * vụ của SQL tường minh (dlCode/dlmc/je, OrderNo/mzh/cfh/cfje/zyh...) giữ
 * nguyên.
 *
 * dot-1386 rà lại toàn bộ điểm render/export động còn lại: CSV PatientLookup
 * xuất generic cả section registration (row passthrough của proc đăng ký —
 * bảng trên màn hình chỉ hiện cột tường minh, nhưng CSV hợp mọi key) nên
 * alias của nhóm đã cấm vẫn lọt: idCardNo (trùng zjh), contPerPhoneNum/
 * ContactNum/phone (alias lxrdh/mobilephone), ADDRESS/province/city/county,
 * ybjsh/sbbh (số BHYT, alias sbkh/jkkh), zjlx/maritalStatus + người liên hệ.
 * Thêm các alias đó + PayLsh (số giao dịch thanh toán, không consumer — payload
 * Order_GetList/orders) vào denylist. Consumer tường minh không vỡ: khối
 * danh tính đọc row registration gốc (payload registration không strip),
 * cột phone/ghnm parity là cột khai báo ở action không strip hẹp.
 * KHÔNG cấm kh/zyh/mzh/sqdh/birth: khóa nghiệp vụ hiển thị có chủ đích
 * (cột Số thẻ reg-record/nội trú, mở chi tiết theo sqdh, ngày sinh khối
 * danh tính) — khóa test dot1386.
 */

/** Tên cột cấm (đã hạ thường) trong bảng động + CSV. */
const DENIED_DYNAMIC_COLUMNS = new Set([
  // Tổ chức / cấu hình kỹ thuật
  'organizeid',
  'toporganizeid',
  'appid',
  'rpthost',
  'rpturl',
  // Định danh nhạy cảm: số thẻ, giấy tờ, thẻ sức khỏe/BHYT
  'cardno',
  'healthcardno',
  'jkkh',
  'sbkh',
  'sfzh',
  'sfz',
  'sfzhm',
  'zjh',
  // dot-1386 alias cùng nhóm: idCardNo trùng zjh trong row registration;
  // ybjsh/sbbh là số BHYT; zjlx là loại giấy tờ đi cặp với zjh
  'idcardno',
  'ybjsh',
  'sbbh',
  'zjlx',
  'zjlxvalue',
  // Liên hệ cá nhân (không phải mục đích bảng viện phí/xét nghiệm động)
  'lxrdh',
  'mobilephone',
  'email',
  'wechat',
  // dot-1386 alias liên hệ/nhân thân của row registration (CSV generic
  // PatientLookup): SĐT + người liên hệ + địa chỉ nhà + hôn nhân
  'phone',
  'contperphone',
  'contperphonenum',
  'contactnum',
  'contpername',
  'contperrel',
  'contperrelvalue',
  'address',
  'province',
  'city',
  'county',
  'maritalstatus',
  'maritalstatusvalue',
  // Khóa kỹ thuật / audit nội bộ của select *
  'id',
  'patid',
  'patientid',
  'dzid',
  'creatorcode',
  'lastmodifiercode',
  // dot-1386: số giao dịch thanh toán (Order_GetList/orders, không consumer)
  'paylsh',
]);

/** Cột bí mật theo mẫu con chuỗi (giữ quy tắc CSV dot-190). */
const SECRET_COLUMN_PATTERN = /pwd|password|token|secret/i;

/** True nếu cột không được hiện ở bảng động/CSV, bất kể hoa/thường. */
export function isDeniedDynamicColumn(key: string): boolean {
  // dot-1664: key " zjh "/" token " lách denylist bằng khoảng trắng quanh.
  if (typeof key !== 'string') return false;
  const k = key.trim().toLowerCase();
  return DENIED_DYNAMIC_COLUMNS.has(k) || SECRET_COLUMN_PATTERN.test(k);
}

/**
 * Cột bảng động = hợp các key Sett.API trả về (thứ tự xuất hiện, không đoán
 * trước), đã loại cột kỹ thuật/nhạy cảm theo denylist trên.
 */
export function dynamicColumnKeys(rows: Record<string, unknown>[]): string[] {
  const keys: string[] = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    if (typeof r !== 'object' || r === null || Array.isArray(r)) continue;
    for (const k of Object.keys(r)) {
      if (!keys.includes(k) && !isDeniedDynamicColumn(k)) keys.push(k);
    }
  }
  return keys;
}

/**
 * Strip cột denylist khỏi PAYLOAD BFF (dot-1345, residual dot-1338): dot-1338
 * chỉ chặn hiển thị bảng động + CSV/print, response BFF vẫn mang
 * OrganizeId/CardNo/sfzh/zjh/token... về browser. Hàm này dùng CHUNG
 * denylist trên, đệ quy qua array/object lồng nhau, KHÔNG mutate input
 * (trả bản sao), giữ nguyên cột nghiệp vụ (kh/zyh/mzh/sqdh/birth...).
 *
 * CHỈ áp cho endpoint nuôi bảng động đã rà consumer (settapi.ts:
 * InHosBillUnpaid/OrderQuery/OrderDetailQuery/PatientLisReport/Detail).
 * KHÔNG strip mù mọi response: registration giữ zjh cho khối danh tính
 * tường minh (contact-identity.ts), in-hos-patients giữ field tường minh.
 *
 * `keep` = ngoại lệ tường minh đã chứng minh consumer cần (không phân biệt
 * hoa/thường) — dot-1353 bỏ ngoại lệ duy nhất (CardNo của OrderQuery, cột
 * 'Số thẻ' OrderSearch đã gỡ) nên hiện không caller nào dùng keep; cơ chế
 * giữ lại cho ngoại lệ tương lai có bằng chứng consumer.
 */
export function stripDeniedDynamicColumns<T>(value: T, keep: readonly string[] = []): T {
  const keepLower = new Set((Array.isArray(keep) ? keep : []).filter((k) => typeof k === 'string').map((k) => k.toLowerCase()));
  const strip = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(strip);
    if (v !== null && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
        if (isDeniedDynamicColumn(k) && !keepLower.has(k.toLowerCase())) continue;
        out[k] = strip(val);
      }
      return out;
    }
    return v;
  };
  return strip(value) as T;
}

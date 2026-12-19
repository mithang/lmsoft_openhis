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
  // Liên hệ cá nhân (không phải mục đích bảng viện phí/xét nghiệm động)
  'lxrdh',
  'mobilephone',
  'email',
  'wechat',
  // Khóa kỹ thuật / audit nội bộ của select *
  'id',
  'patid',
  'patientid',
  'dzid',
  'creatorcode',
  'lastmodifiercode',
]);

/** Cột bí mật theo mẫu con chuỗi (giữ quy tắc CSV dot-190). */
const SECRET_COLUMN_PATTERN = /pwd|password|token|secret/i;

/** True nếu cột không được hiện ở bảng động/CSV, bất kể hoa/thường. */
export function isDeniedDynamicColumn(key: string): boolean {
  return DENIED_DYNAMIC_COLUMNS.has(key.toLowerCase()) || SECRET_COLUMN_PATTERN.test(key);
}

/**
 * Cột bảng động = hợp các key Sett.API trả về (thứ tự xuất hiện, không đoán
 * trước), đã loại cột kỹ thuật/nhạy cảm theo denylist trên.
 */
export function dynamicColumnKeys(rows: Record<string, unknown>[]): string[] {
  const keys: string[] = [];
  for (const r of rows) {
    for (const k of Object.keys(r)) {
      if (!keys.includes(k) && !isDeniedDynamicColumn(k)) keys.push(k);
    }
  }
  return keys;
}

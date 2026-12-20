/**
 * Logic thuần cho cổng tra cứu bệnh nhân tổng hợp /tra-cuu-benh-nhan.
 *
 * Một mã nhập duy nhất (kh = số thẻ / mzh = số khám bệnh / zyh = số nhập
 * viện) không tự nói lên nó là loại nào — Sett.API cũng không có endpoint
 * "nhận diện mã". Cách làm đúng, không đoán: gửi mã đó vào TỪNG BFF đọc đã
 * wire (8/8 endpoint Sett.API, xem lib/settapi.ts) với đúng vai trò field
 * của từng endpoint, rồi gộp kết quả — BFF nào trả 40004 "không có bản ghi"
 * thì phần đó rỗng thật, không phải lỗi. Không endpoint mới, không endpoint
 * ghi, không hardcode dữ liệu bệnh nhân.
 *
 * Fan-out cho 1 mã `code` (mỗi mục = 1 lần gọi BFF đã có):
 * - registration: q=code (OutPatientRegistrationQuery — số thứ tự chờ khám)
 * - reg-record: kh=code + mzh=code (OutpatRegRecord — hồ sơ + ghf/zlf)
 * - in-hos-patients: zyh=code + kh=code (InHosPatientQuery)
 * - in-hos-bill-unpaid: zyh=code + kh=code (InHosBillUnpaid — nợ nội trú)
 * - orders: visitNo=code + cardNo=code (OrderQuery)
 * - lis-report: ywlx=1 mzh=code, ywlx=1 kh=code, ywlx=2 zyh=code,
 *   ywlx=2 kh=code (PatientLisReport — demo 0 dòng -> rỗng thật)
 * Chi tiết đơn / chi tiết xét nghiệm chỉ gọi khi dòng trả về có đúng khóa
 * OrderNo / sqdh (xem orderNoOf / sqdhOf) — không đoán khóa.
 */

export type Row = Record<string, unknown>;

export interface LookupCall {
  /** Khóa phần kết quả: registration | reg-record | in-hos-patients | in-hos-bill-unpaid | orders | lis-report */
  section: string;
  /** URL BFF đã có sẵn (relative, gọi bằng fetch trong browser). */
  url: string;
}

/** Chuẩn hóa mã nhập: cắt khoảng trắng 2 đầu; mã rỗng là không hợp lệ. */
export function normalizeLookupCode(raw: string): string {
  return typeof raw === 'string' ? raw.trim() : '';
}

/** Danh sách gọi BFF cho 1 mã tra cứu — thứ tự = thứ tự hiển thị các khối. */
export function lookupQuerySets(code: string): LookupCall[] {
  const c = normalizeLookupCode(code);
  const q = (p: Record<string, string>) => new URLSearchParams(p).toString();
  return [
    { section: 'registration', url: `/api/sett/registration?${q({ q: c, rows: '10', page: '1' })}` },
    { section: 'reg-record', url: `/api/sett/reg-record?${q({ kh: c })}` },
    { section: 'reg-record', url: `/api/sett/reg-record?${q({ mzh: c })}` },
    { section: 'in-hos-patients', url: `/api/sett/in-hos-patients?${q({ zyh: c })}` },
    { section: 'in-hos-patients', url: `/api/sett/in-hos-patients?${q({ kh: c })}` },
    { section: 'in-hos-bill-unpaid', url: `/api/sett/in-hos-bill-unpaid?${q({ zyh: c })}` },
    { section: 'in-hos-bill-unpaid', url: `/api/sett/in-hos-bill-unpaid?${q({ kh: c })}` },
    { section: 'orders', url: `/api/sett/orders?${q({ visitNo: c })}` },
    { section: 'orders', url: `/api/sett/orders?${q({ cardNo: c })}` },
    { section: 'lis-report', url: `/api/sett/lis-report?${q({ ywlx: '1', mzh: c })}` },
    { section: 'lis-report', url: `/api/sett/lis-report?${q({ ywlx: '1', kh: c })}` },
    { section: 'lis-report', url: `/api/sett/lis-report?${q({ ywlx: '2', zyh: c })}` },
    { section: 'lis-report', url: `/api/sett/lis-report?${q({ ywlx: '2', kh: c })}` },
  ];
}

/** Gộp các lần gọi cùng phần, khử dòng trùng (cùng JSON) — giữ thứ tự xuất hiện. */
export function dedupeRows(rows: Row[]): Row[] {
  const seen = new Set<string>();
  const out: Row[] = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    if (typeof r !== 'object' || r === null || Array.isArray(r)) continue;
    let key: string;
    try {
      key = JSON.stringify(r, Object.keys(r).sort());
    } catch {
      out.push(r);
      continue;
    }
    if (!seen.has(key)) {
      seen.add(key);
      out.push(r);
    }
  }
  return out;
}

/** Khóa OrderNo trong 1 dòng đơn hàng (không phân biệt hoa/thường); null nếu dòng không có. */
export function orderNoOf(row: Row): string | null {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return null;
  const k = Object.keys(row).find((x) => x.toLowerCase() === 'orderno');
  const v = k ? row[k] : undefined;
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

/** Khóa sqdh trong 1 dòng báo cáo xét nghiệm; null nếu dòng không có. */
export function sqdhOf(row: Row): string | null {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return null;
  const k = Object.keys(row).find((x) => x.toLowerCase() === 'sqdh');
  const v = k ? row[k] : undefined;
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

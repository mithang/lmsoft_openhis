import type { OperatorModel } from '@his-next/shared-types';
import { callBase, identityFromOperator } from './base-api';
import { sessionOrganizeId } from './org-scope';

/**
 * Số lượng người khám 12 tháng (Home/GetVisitNum) — dot-161.
 * BFF gọi HOSP.API POST /api/Base/Home_GetVisitNum (parity dot-147, token
 * dịch vụ base.api, env HOSP_API_URL) thay cho 503 BLOCKED-NO-API cũ.
 * Backend bọc đúng logic gốc theo userCode trong envelope: root -> data
 * null, admin -> toàn top org (cấu hình máy chủ), còn lại -> OrganizeId
 * của operator. Identity + OrganizeId lấy từ session đã kiểm chứng phía
 * BFF; client không khai được org (route bỏ qua query/body).
 *
 * Shape gốc VisitNumBO (Newtouch.HIS.Base.Infrastructure):
 * { OutpatientList: [{ num: int|null }], InpatientList: [{ num }] } —
 * SQL đã đệm đủ 12 tháng của năm hiện tại (f_split + LEFT JOIN, isnull 0),
 * nhưng normalize vẫn đệm 0 khi list ngắn/thiếu như view .NET gốc
 * (Default.cshtml: while length < 12 push {num:0}).
 */

export interface VisitNumMonth {
  /** Tháng 1..12 của năm hiện tại. */
  month: number;
  outpatient: number;
  inpatient: number;
}

export interface VisitNumData {
  months: VisitNumMonth[];
  outpatientTotal: number;
  inpatientTotal: number;
  /** false khi backend trả data null (tài khoản root — gốc không thống kê). */
  hasData: boolean;
}

// dot-2458 (review54 Home A079, mau typed fail-closed dot-2194/2221):
// spec .NET chung minh payload lech dang bat kha thi hop le —
// VisitNumBO {List<OutpatientVisitNumVO> OutpatientList,
// List<InpatientVisitNumVO> InpatientList}, VO chi co int? num;
// CommonDmnService.GetVisitNum SQL f_split dung 12 thang nam hien
// tai, isnull(num1,0) (count >= 0), FindList().ToList() khong null;
// BO null duy nhat la nhanh root o HomeController/Home_GetVisitNum.
// Truoc day normalize nuot moi lech spec thanh so 0 gia: raw mang ->
// hasData true 12 thang 0, raw chuoi/so -> hasData false gia root,
// list thieu/null/chuoi -> dem 0, >12 cat lang (tong doughnut goc
// cong ca list), item so tran/chuoi num/le/am/bool -> so gia tren
// bieu do. Nay lech spec throw tuong minh (route 502 / trang alert
// loi that); giu dung hanh vi goc: BO null -> hasData false dem 0,
// list ngan hon 12 dem 0 (Default.cshtml while length<12), num
// null (int?) -> 0. Alias camel chi dung khi Pascal vang mat han —
// Pascal co mat ma hong khong lui camel tot de che loi upstream.
function numOf(v: unknown, label: string): number {
  if (v === null) return 0;
  if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 2147483647) return v;
  throw new Error(`Dữ liệu số lượng người khám không hợp lệ: ${label} phải là số nguyên không âm hoặc null`);
}

function listOf(raw: Record<string, unknown>, pascal: string, camel: string): number[] {
  // dot-2510 (review71 A079): producer Newtonsoft chi serialize mot
  // casing cho moi property; ca Pascal+camel cung co la payload
  // hong — truoc day Pascal thang lang, camel lech bi che. Dong
  // bo VisitNumBoSchema o base-api (lop typed truoc normalize).
  if (pascal in raw && camel in raw) {
    throw new Error(`Dữ liệu số lượng người khám không hợp lệ: ${pascal} có cả hai khóa Pascal/camel`);
  }
  const list = pascal in raw ? raw[pascal] : raw[camel];
  if (!Array.isArray(list) || list.length > 12) {
    throw new Error(`Dữ liệu số lượng người khám không hợp lệ: ${pascal} phải là mảng tối đa 12 tháng`);
  }
  return list.map((item, i) => {
    if (
      !item ||
      typeof item !== 'object' ||
      Array.isArray(item) ||
      !('num' in item) ||
      'Num' in item
    ) {
      throw new Error(`Dữ liệu số lượng người khám không hợp lệ: ${pascal}[${i}] phải là đối tượng có đúng một khóa num`);
    }
    return numOf((item as Record<string, unknown>).num, `${pascal}[${i}].num`);
  });
}

/** Chuẩn hóa VisitNumBO -> đúng 12 tháng, đệm 0 tháng thiếu (như gốc); lệch spec throw. */
export function normalizeVisitNum(raw: unknown): VisitNumData {
  if (raw === null) {
    const months: VisitNumMonth[] = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      outpatient: 0,
      inpatient: 0,
    }));
    return { months, outpatientTotal: 0, inpatientTotal: 0, hasData: false };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Dữ liệu số lượng người khám không hợp lệ: VisitNumBO phải là đối tượng hoặc null');
  }
  const obj = raw as Record<string, unknown>;
  const outpatient = listOf(obj, 'OutpatientList', 'outpatientList');
  const inpatient = listOf(obj, 'InpatientList', 'inpatientList');
  const months: VisitNumMonth[] = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    outpatient: outpatient[i] ?? 0,
    inpatient: inpatient[i] ?? 0,
  }));
  return {
    months,
    outpatientTotal: months.reduce((s, m) => s + m.outpatient, 0),
    inpatientTotal: months.reduce((s, m) => s + m.inpatient, 0),
    hasData: true,
  };
}

/**
 * dot-2473 (review59 A077): doughnut goc Default.cshtml tong
 * ngoai+noi = 0 thi thay bang trang thai rong "Chua co so lieu
 * luot kham de ve bieu do." thay vi bieu do trang. BO null (root,
 * hasData=false) da co alert rieng, khong phai rong nay.
 */
export function isVisitNumEmpty(data: VisitNumData): boolean {
  return data.hasData && data.outpatientTotal + data.inpatientTotal === 0;
}

/**
 * dot-2510 (review71 A077): validator runtime cho du lieu chart —
 * VisitNumChart truoc day tin VisitNumData typed tran, nen months
 * thieu/trung thang, tong lech sum thang, so am/le hoac
 * hasData=false (root pad 0) ma co so deu ve duong/bang gia.
 * Bat bien tu normalizeVisitNum: dung 12 thang 1..12 theo thu tu,
 * count nguyen khong am, tong = sum tung loai, hasData=false thi
 * moi so deu 0. Lech -> null de chart hien alert loi that.
 */
export function validateVisitNumData(raw: unknown): VisitNumData | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const d = raw as Record<string, unknown>;
  if (typeof d.hasData !== 'boolean' || !Array.isArray(d.months) || d.months.length !== 12) {
    return null;
  }
  const count = (v: unknown): v is number =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
  if (!count(d.outpatientTotal) || !count(d.inpatientTotal)) return null;
  let outpatientSum = 0;
  let inpatientSum = 0;
  for (let i = 0; i < 12; i++) {
    const m = d.months[i] as Record<string, unknown> | null;
    if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
    if (m.month !== i + 1 || !count(m.outpatient) || !count(m.inpatient)) return null;
    outpatientSum += m.outpatient;
    inpatientSum += m.inpatient;
  }
  if (outpatientSum !== d.outpatientTotal || inpatientSum !== d.inpatientTotal) return null;
  if (!d.hasData && (outpatientSum !== 0 || inpatientSum !== 0)) return null;
  return raw as VisitNumData;
}

/**
 * OrganizeId gửi backend = cơ sở của operator (gốc: opr.OrganizeId), không
 * phải top org — nhánh admin backend tự dùng TopOrganizeId cấu hình.
 * Session chỉ có topOrganizeId thì dùng nó; thiếu cả hai -> null để
 * route trả 403 NO_ORGANIZE fail-closed (dot-2405 D3), không org demo.
 */
export function resolveVisitNumOrganizeId(operator: OperatorModel): string | null {
  return sessionOrganizeId(operator, 'organize');
}

export async function fetchVisitNum(operator: OperatorModel): Promise<VisitNumData> {
  const organizeId = resolveVisitNumOrganizeId(operator);
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu thông tin cơ sở');
  // dot-2510 (review71 A079): nhanh root/admin/org o backend quyet
  // dinh boi userCode trong envelope; identity rong/trang lot
  // UserCode(r)='' roi roi nhanh org thuong — thong ke theo org
  // khong danh tinh (goc opr null -> loi phien). Chan truoc
  // upstream; trim nhu backend UserCode(r).Trim().
  const identity = identityFromOperator(operator);
  if (!identity.userCode.trim()) {
    throw new Error('Phiên đăng nhập thiếu mã người dùng');
  }
  const data = await callBase(
    'Home_GetVisitNum',
    {},
    {
      identity: {
        userCode: identity.userCode.trim(),
        userName: identity.userName.trim(),
      },
      organizeId,
    },
    'any',
  );
  return normalizeVisitNum(data);
}

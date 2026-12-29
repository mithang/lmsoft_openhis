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

// dot-2458 (review54 Home A079, mẫu typed fail-closed dot-2194/2221):
// spec .NET chung minh payload lệch dạng bất kha thi hợp lệ —
// VisitNumBO {List<OutpatientVisitNumVO> OutpatientList,
// List<InpatientVisitNumVO> InpatientList}, VO chi có int? num;
// CommonDmnService.GetVisitNum SQL f_split dung 12 thang nam hiện
// tại, isnull(num1,0) (count >= 0), FindList().ToList() không null;
// BO null duy nhất là nhanh root o HomeController/Home_GetVisitNum.
// Trước đây normalize nuot mọi lệch spec thanh so 0 gia: raw mang ->
// hasData true 12 thang 0, raw chuỗi/so -> hasData false gia root,
// list thiếu/null/chuỗi -> đếm 0, >12 cắt lang (tổng doughnut gốc
// cộng ca list), item số trần/chuỗi num/lẻ/am/bool -> so gia trên
// bieu do. Nay lệch spec throw tường minh (route 502 / trang alert
// lỗi that); giữ dung hanh vi gốc: BO null -> hasData false đếm 0,
// list ngan hon 12 đếm 0 (Default.cshtml while length<12), num
// null (int?) -> 0. Alias camel chi dung khi Pascal vắng mặt hẳn —
// Pascal có mặt mà hong không lui camel tốt để che lỗi upstream.
function numOf(v: unknown, label: string): number {
  if (v === null) return 0;
  if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 2147483647) return v;
  throw new Error(`Dữ liệu số lượng người khám không hợp lệ: ${label} phải là số nguyên không âm hoặc null`);
}

function listOf(raw: Record<string, unknown>, pascal: string, camel: string): number[] {
  // dot-2510 (review71 A079): producer Newtonsoft chi serialize một
  // casing cho mỗi property; ca Pascal+camel cung có là payload
  // hong — trước đây Pascal thang lang, camel lệch bi che. Dong
  // bo VisitNumBoSchema o base-api (lop typed trước normalize).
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
 * dot-2473 (review59 A077): doughnut gốc Default.cshtml tổng
 * ngoài+nối = 0 thì thay bằng trang thai rỗng "Chua co so liệu
 * luot kham de ve bieu do." thay vi bieu do trang. BO null (root,
 * hasData=false) da có alert riêng, không phải rỗng nay.
 */
export function isVisitNumEmpty(data: VisitNumData): boolean {
  return data.hasData && data.outpatientTotal + data.inpatientTotal === 0;
}

/**
 * dot-2510 (review71 A077): validator runtime cho du liệu chart —
 * VisitNumChart trước đây tin VisitNumData typed trần, nên months
 * thiếu/trung thang, tổng lệch sum thang, so am/lẻ hoặc
 * hasData=false (root pad 0) mà có so đều vẽ đường/bảng gia.
 * Bất biến từ normalizeVisitNum: dung 12 thang 1..12 theo thu tự,
 * count nguyên không am, tổng = sum từng loại, hasData=false thì
 * mỗi so đều 0. Lệch -> null để chart hiện alert lỗi that.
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
  // dot-2510 (review71 A079): nhanh root/admin/org o backend quyết
  // định boi userCode trong envelope; identity rỗng/trang lot
  // UserCode(r)='' rồi rơi nhanh org thường — thống kê theo org
  // không danh tính (gốc opr null -> lỗi phiên). Chan trước
  // upstream; trim như backend UserCode(r).Trim().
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

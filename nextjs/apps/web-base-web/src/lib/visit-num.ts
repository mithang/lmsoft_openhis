import type { OperatorModel } from '@his-next/shared-types';
import { callBase, identityFromOperator } from './base-api';
import { DEMO_ORGANIZE_ID } from './base-bff';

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

function numOf(v: unknown): number {
  // dot-2099: num gốc int|null — chuỗi '0x10'/'1e2' qua Number()
  // trần thành số người khám giả trên biểu đồ/tổng; chỉ nguyên
  // thập phân thuần (số JSON hữu hạn giữ trunc như cũ).
  if (typeof v === 'number') return Number.isFinite(v) ? Math.trunc(v) : 0;
  if (typeof v === 'string' && /^[+-]?\d+$/.test(v.trim())) {
    const n = Number(v.trim());
    return Number.isSafeInteger(n) ? n : 0;
  }
  return 0;
}

function listOf(raw: Record<string, unknown>, pascal: string, camel: string): number[] {
  const list = raw[pascal] ?? raw[camel];
  if (!Array.isArray(list)) return [];
  return list.map((item) =>
    item && typeof item === 'object' ? numOf((item as Record<string, unknown>).num) : numOf(item),
  );
}

/** Chuẩn hóa VisitNumBO -> đúng 12 tháng, đệm 0 tháng thiếu (như gốc). */
export function normalizeVisitNum(raw: unknown): VisitNumData {
  const hasData = raw != null && typeof raw === 'object';
  const obj = hasData ? (raw as Record<string, unknown>) : {};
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
    hasData,
  };
}

/**
 * OrganizeId gửi backend = cơ sở của operator (gốc: opr.OrganizeId), không
 * phải top org — nhánh admin backend tự dùng TopOrganizeId cấu hình.
 * Session chỉ có topOrganizeId thì dùng nó; thiếu cả hai mới rơi về org
 * demo như baseContextFromSession (dot-147) để envelope không trống.
 * dot-3353: trắng coi như thiếu + trim ('' không nullish từng che
 * topOrganizeId thật và gửi OrganizeId trắng lên Home_GetVisitNum).
 */
export function resolveVisitNumOrganizeId(operator: OperatorModel): string {
  return operator.organizeId?.trim() || operator.topOrganizeId?.trim() || DEMO_ORGANIZE_ID;
}

export async function fetchVisitNum(operator: OperatorModel): Promise<VisitNumData> {
  const data = await callBase(
    'Home_GetVisitNum',
    {},
    { identity: identityFromOperator(operator), organizeId: resolveVisitNumOrganizeId(operator) },
    'any',
  );
  return normalizeVisitNum(data);
}

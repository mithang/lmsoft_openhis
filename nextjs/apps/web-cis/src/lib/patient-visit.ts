/**
 * Lượt khám ngoại trú/nội trú (dot-2038): GetPatientVisitList gốc
 * QueryWithPage theo Pagination(rows,page) nhưng đường Invoke chỉ trả
 * IList<PatientVisitInfoVO> — records/total bị mất, nên UI không biết
 * tổng; phân trang dựa vào trang đầy (đủ 20 dòng thì có thể còn trang
 * sau), không bịa tổng. Nhánh SelectTreatmentEntitie (mzh) trả 1 object.
 */
import { objectRows } from './text-normalize';

export const PATIENT_VISIT_PAGE_SIZE = 20;

/** page query BFF: vắng/trắng -> 1; nguyên 1..10000; còn lại -> null (400). */
export function parsePatientVisitPage(v: unknown): number | null {
  if (v === null || v === undefined) return 1;
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const s = String(v).trim();
  if (s === '') return 1;
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= 10000 ? n : null;
}

export type PatientVisitRow = Record<string, unknown>;

/** Chuẩn hoá data BFF thành dòng: mảng VO, {rows:[...]}, hoặc 1 object. */
export function patientVisitRows(data: unknown): PatientVisitRow[] {
  if (Array.isArray(data)) return objectRows<PatientVisitRow>(data);
  if (data !== null && typeof data === 'object') {
    const rows = (data as { rows?: unknown }).rows;
    if (Array.isArray(rows)) return objectRows<PatientVisitRow>(rows);
    return [data as PatientVisitRow];
  }
  return [];
}

/** Trang đầy đủ dòng thì có thể còn trang sau (không có records gốc). */
export function patientVisitHasNext(rowCount: number): boolean {
  return rowCount >= PATIENT_VISIT_PAGE_SIZE;
}

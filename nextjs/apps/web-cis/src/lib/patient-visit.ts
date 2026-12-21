/**
 * Lượt khám ngoại trú/nội trú (dot-2038): GetPatientVisitList gốc
 * QueryWithPage theo Pagination(rows,page) nhưng đường Invoke chỉ trả
 * IList<PatientVisitInfoVO> — records/total bị mất, nên UI không biết
 * tổng; phân trang dựa vào trang đầy (đủ 20 dòng thì có thể còn trang
 * sau), không bịa tổng. Nhánh SelectTreatmentEntitie (mzh) trả 1 object.
 */
import { formatCellValue } from '@his-next/i18n';
import { firstNonBlank, objectRows } from './text-normalize';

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

const VISIT_TIME_FIELDS = ['sj', 'ghsj', 'zlkssj', 'ryrq'] as const;
const ISO_LIKE_RE =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?(?:Z|[+-]\d{2}:?\d{2})?$/;

/**
 * dot-2141: thời gian lượt khám qua formatCellValue (dd/MM/yyyy
 * HH:mm:ss như mọi ô ngày khác) thay slice(0, 16) ISO thô
 * (yyyy-MM-dd HH:mm). ISO-shaped nhưng không phải ngày thật
 * (2026-02-30, giờ 99) hoặc sentinel 0001-01-01 của DateTime
 * mặc định .NET coi như thiếu -> thử trường dự phòng tiếp theo,
 * hết thì '—' thay vì hiện thời gian giả. Chuỗi không ISO-shaped
 * giữ nguyên qua formatCellValue như cũ (không giấu dữ liệu lạ).
 */
export function patientVisitTimeText(row: PatientVisitRow): string {
  for (const field of VISIT_TIME_FIELDS) {
    const raw = firstNonBlank(row[field]);
    if (!raw) continue;
    const m = ISO_LIKE_RE.exec(raw);
    if (m) {
      const [y, mo, d, hh, mm, ss] = m.slice(1).map((x) => (x === undefined ? 0 : Number(x)));
      const dt = new Date(Date.UTC(2000, mo - 1, d));
      dt.setUTCFullYear(y);
      const valid =
        y > 1 &&
        dt.getUTCFullYear() === y &&
        dt.getUTCMonth() === mo - 1 &&
        dt.getUTCDate() === d &&
        hh < 24 &&
        mm < 60 &&
        ss < 60;
      if (!valid) continue;
    }
    return formatCellValue(raw, field);
  }
  return '—';
}

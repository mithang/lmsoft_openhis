/**
 * Lượt khám ngoại trú/nội trú (dot-2038, fail-closed dot-2203).
 *
 * Spec đối chiếu trực tiếp .NET:
 * - ITreatmentDmnService.GetPatientVisitList(Pagination, ...) trả
 *   IList<PatientVisitInfoVO> qua QueryWithPage/PageSlice
 *   Skip((page-1)*rows).Take(rows), pagination.records = tổng thật.
 *   CisController.Invoke thấy param Pagination nên bọc data =
 *   { rows, total, page, records }: rows là mảng VO (tối đa rows=20
 *   BFF gửi), page echo trang đã bind, records nguyên >= 0,
 *   total = records>0 ? ceil(records/rows) : 0 (Pagination.total).
 *   Số dòng xác định duy nhất theo records/page; trang vượt cuối
 *   rows=[] kèm records>0 và rỗng thật rows=[]/records=0/total=0
 *   đều hợp lệ.
 * - SelectTreatmentEntitie(mzh) trả TreatEntityObj qua
 *   FirstOrDefault: 1 object, hoặc null khi không thấy; Invoke
 *   không có Pagination nên data = result ?? { ok: true } — sentinel
 *   { ok: true } (đúng 1 khóa, TreatEntityObj không có field ok)
 *   là "không thấy", không phải 1 dòng trắng.
 *
 * Trước đây patientVisitRows objectRows lọc lặng dòng rác, nhận cả
 * mảng trần/{rows} thiếu total/records/page, vô hướng/null thành
 * rỗng giả và sentinel {ok:true} thành 1 lượt khám trắng. Nay lệch
 * spec -> null để BFF trả 502 / client báo lỗi tường minh. Field
 * trong dòng (nullable string/DateTime? sj) giữ nguyên chuẩn hoá cũ.
 */
import { formatCellValue } from '@his-next/i18n';
import { firstNonBlank } from './text-normalize';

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

export interface PatientVisitListState {
  rows: PatientVisitRow[];
  records: number;
  total: number;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

/**
 * Payload danh sách Invoke {rows,total,page,records} đã kiểm
 * invariant theo trang BFF đã gửi, hoặc null khi lệch spec.
 */
export function patientVisitListState(
  data: unknown,
  page: number,
): PatientVisitListState | null {
  if (!Number.isSafeInteger(page) || page < 1 || !isRecord(data)) return null;
  const { rows, total, page: echoPage, records } = data;
  if (!Array.isArray(rows) || !isCount(records) || !isCount(total)) return null;
  if (echoPage !== page) return null;
  if (total !== (records === 0 ? 0 : Math.ceil(records / PATIENT_VISIT_PAGE_SIZE))) {
    return null;
  }
  const expected = Math.min(
    PATIENT_VISIT_PAGE_SIZE,
    Math.max(0, records - (page - 1) * PATIENT_VISIT_PAGE_SIZE),
  );
  if (rows.length !== expected) return null;
  for (const row of rows) {
    if (!isRecord(row)) return null;
  }
  return { rows: rows as PatientVisitRow[], records, total };
}

/**
 * Payload nhánh mzh: TreatEntityObj 1 object -> [row]; sentinel
 * Invoke {ok:true} (FirstOrDefault null) -> []; còn lại null.
 */
export function patientVisitSingleRows(data: unknown): PatientVisitRow[] | null {
  if (!isRecord(data)) return null;
  const keys = Object.keys(data);
  if (keys.length === 1 && keys[0] === 'ok' && data.ok === true) return [];
  return [data];
}

/** Còn trang sau theo records thật của Pagination, không đoán trang đầy. */
export function patientVisitHasNext(records: number, page: number): boolean {
  return (
    isCount(records) &&
    Number.isSafeInteger(page) &&
    page >= 1 &&
    page * PATIENT_VISIT_PAGE_SIZE < records
  );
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

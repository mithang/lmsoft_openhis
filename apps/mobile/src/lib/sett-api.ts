/**
 * Client gọi Sett.API .NET THẬT (http://127.0.0.1:7002) từ app mobile —
 * chỉ các endpoint đọc đã wire ở web (dot-6/dot-7, dot-45 BookingESB
 * Y028/Y029, dot-46 InHosPatientQuery), đã probe live, KHÔNG endpoint
 * mới, KHÔNG endpoint ghi.
 *
 * KHÁC BaseAPI: Sett.API KHÔNG có auth middleware (Program.cs không
 * UseAuthentication/UseAuthorization, controller không có [Authorize]) —
 * KHÔNG yêu cầu JWT, KHÔNG yêu cầu token. Nhưng app CHỈ gọi 2 hàm này sau
 * khi nhân viên đăng nhập CheckPwd (tab nằm sau màn gate) — bản công khai
 * cho bệnh nhân tự tra cứu vẫn chờ quyết xác thực khách, không làm ở đây.
 *
 * Envelope Sett.API: {code, msg, data, sub_code, sub_msg} — LUÔN HTTP 200.
 * code 10000 = OK; 40004 = không có bản ghi khớp (kết quả đúng, client
 * chuyển thành rỗng, giống BFF web); 20000 = lỗi (ném SettApiError).
 * KHÔNG dùng ApiClient của BaseAPI ở đây — envelope khác nhau
 * (BaseAPI bọc {httpStatus, busData:{code,msg,data}}).
 *
 * Wire format (sao đúng web-sett `src/lib/settapi.ts`, đã verify live):
 * - POST api/Patient/OutPatientRegistrationQuery {keyword, pagination}
 *   -> {list: RegistrationRow[], pagination} — 1 ca chờ demo (mzh
 *   2410120860003, "A Binh", Khoa Noi, queno 3).
 * - POST api/PatientAnon/OutpatRegRecord
 *   {AppId:"Sett", OrganizeId, methodcode:"OutpatRegRecord", paradata:{kh, mzh}}
 *   -> RegRecordRow[] — kh=10000 -> 4 dòng thật (ghf/zlf tiền thật).
 *   OrganizeId BẮT BUỘC (lấy từ session CheckPwd — topOrganizeId); không
 *   gửi thì Sett.API trả 40004.
 */
import { z } from 'zod';
import { settApiUrl } from './env';

export const SettApiCode = { OK: 10000, NOT_FOUND: 40004, ERROR: 20000 } as const;

const SettResponseSchema = z.object({
  code: z.number(),
  msg: z.string().nullable().optional(),
  data: z.unknown().nullable().optional(),
  sub_code: z.string().nullable().optional(),
  sub_msg: z.string().nullable().optional(),
});

export class SettApiError extends Error {
  constructor(
    public code: number,
    message: string,
  ) {
    super(message);
    this.name = 'SettApiError';
  }
}

const SETT_TIMEOUT_MS = 15000;

async function postSettEnvelope<T>(
  path: string,
  body: unknown,
  dataSchema: z.ZodType<T>,
): Promise<{ data: T; subMsg: string | null }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), SETT_TIMEOUT_MS);
  try {
    const res = await fetch(`${settApiUrl()}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new SettApiError(res.status, `Sett.API trả HTTP ${res.status} ở ${path}`);
    const json: unknown = await res.json();
    const env = SettResponseSchema.parse(json);
    if (env.code !== SettApiCode.OK) {
      throw new SettApiError(env.code, env.msg || `Sett.API trả code ${env.code}`);
    }
    return { data: dataSchema.parse(env.data), subMsg: env.sub_msg ?? null };
  } finally {
    clearTimeout(timer);
  }
}

async function postSett<T>(path: string, body: unknown, dataSchema: z.ZodType<T>): Promise<T> {
  const { data } = await postSettEnvelope(path, body, dataSchema);
  return data;
}

/** 1 dòng đăng ký chờ khám (đúng cột proc usp_interface_OutPatientRegistrationQuery trả về). */
export const RegistrationRowSchema = z
  .object({
    mzh: z.string().nullable().optional(),
    blh: z.string().nullable().optional(),
    brxm: z.string().nullable().optional(),
    ksmc: z.string().nullable().optional(),
    ysxm: z.string().nullable().optional(),
    ghsj: z.string().nullable().optional(),
    mjzbz: z.string().nullable().optional(),
    mjzbzValue: z.string().nullable().optional(),
    brxzmc: z.string().nullable().optional(),
    zjh: z.string().nullable().optional(),
    queno: z.number().nullable().optional(),
  })
  .passthrough();

export type RegistrationRow = z.infer<typeof RegistrationRowSchema>;

export const RegistrationListSchema = z.object({
  list: z.array(RegistrationRowSchema),
  pagination: z
    .object({ page: z.number().optional(), rows: z.number().optional(), records: z.number().optional(), total: z.number().optional() })
    .passthrough()
    .nullable()
    .optional(),
});

export type RegistrationList = z.infer<typeof RegistrationListSchema>;

/**
 * Đăng ký chờ khám — POST api/Patient/OutPatientRegistrationQuery.
 * keyword rỗng = toàn bộ ca chờ hôm nay (bảng hàng đợi). 40004 -> rỗng.
 */
export async function getOutPatientRegistration(
  keyword: string,
  page: number,
  rows: number,
): Promise<RegistrationList> {
  try {
    return await postSett(
      '/api/Patient/OutPatientRegistrationQuery',
      { keyword: keyword || '', pagination: { rows, page } },
      RegistrationListSchema,
    );
  } catch (e) {
    if (e instanceof SettApiError && e.code === SettApiCode.NOT_FOUND) {
      return { list: [], pagination: null };
    }
    throw e;
  }
}

/** 1 dòng hồ sơ đăng ký theo thẻ/mã khám (ghf/zlf là tiền VND thật). */
export const RegRecordRowSchema = z
  .object({
    mzh: z.string().nullable().optional(),
    kh: z.string().nullable().optional(),
    xm: z.string().nullable().optional(),
    blh: z.string().nullable().optional(),
    ghf: z.number().nullable().optional(),
    zlf: z.number().nullable().optional(),
    ghrq: z.string().nullable().optional(),
    brxz: z.string().nullable().optional(),
  })
  .passthrough();

export type RegRecordRow = z.infer<typeof RegRecordRowSchema>;

/**
 * Hồ sơ đăng ký theo thẻ/mã khám — POST api/PatientAnon/OutpatRegRecord.
 * OrganizeId bắt buộc (lấy từ session CheckPwd). 40004 -> [].
 */
export async function getOutpatRegRecord(
  organizeId: string,
  kh?: string,
  mzh?: string,
): Promise<RegRecordRow[]> {
  if (!organizeId || organizeId.trim() === '') {
    throw new Error('Thiếu OrganizeId — cần phiên đăng nhập CheckPwd (topOrganizeId).');
  }
  try {
    return await postSett(
      '/api/PatientAnon/OutpatRegRecord',
      { AppId: 'Sett', OrganizeId: organizeId, methodcode: 'OutpatRegRecord', paradata: { kh: kh ?? '', mzh: mzh ?? '' } },
      z.array(RegRecordRowSchema),
    );
  } catch (e) {
    if (e instanceof SettApiError && e.code === SettApiCode.NOT_FOUND) {
      return [];
    }
    throw e;
  }
}

// ---------------------------------------------------------------------------
// BookingESB CHỈ-ĐỌC — dot-45 (user duyệt 2026-12-12 ~16:53 ICT, dot-34):
// CHỈ 2 methodcode Y028 (đơn thuốc chưa thanh toán theo mzh) + Y029 (chi
// tiết hạng mục đơn). Gọi trực tiếp từ app (không qua BFF web-sett), envelope
// {AppId:"Sett", OrganizeId, methodcode, paradata} qua POST
// api/OutpBook/BookingESB. KHÔNG gọi methodcode ghi nào (Y022/Y023/Y024) —
// type-level chặn mã khác. ĐÃ PROBE LIVE (dot-34 + dot-45): Y029
// PresId=100000 -> 1 dòng thật (yp 00001899, dj 6.50, sl 1.00, je 6.50,
// dw 盒); Y028 demo TRỐNG THẬT (4 đơn thuốc đều cfzt='1' đã thu phí) —
// 40004 -> [] (cờ "không nợ" là đúng dữ liệu, không phải lỗi).
// ---------------------------------------------------------------------------

/** Methodcode BookingESB chỉ-đọc đã duyệt — type-level chặn mã khác. */
export type BookingReadMethodcode = 'Y028' | 'Y029';

/** 1 dòng đơn thuốc chưa thanh toán (Y028): cfnm, cfh, cflx, cflxmc, zje, ksmc, ysmc, klsj. */
export const BillUnpaidRowSchema = z
  .object({
    cfnm: z.union([z.string(), z.number()]).nullable().optional(),
    cfh: z.string().nullable().optional(),
    cflx: z.union([z.string(), z.number()]).nullable().optional(),
    cflxmc: z.string().nullable().optional(),
    zje: z.number().nullable().optional(),
    ksmc: z.string().nullable().optional(),
    ysmc: z.string().nullable().optional(),
    klsj: z.string().nullable().optional(),
  })
  .passthrough();

export type BillUnpaidRow = z.infer<typeof BillUnpaidRowSchema>;

/** 1 dòng chi tiết hạng mục đơn thuốc (Y029): mz_cfmx.* + cfh/cflx/cflxmc. */
export const BillItemRowSchema = z
  .object({
    cfmxId: z.union([z.string(), z.number()]).nullable().optional(),
    cfnm: z.union([z.string(), z.number()]).nullable().optional(),
    yp: z.string().nullable().optional(),
    dl: z.string().nullable().optional(),
    dj: z.number().nullable().optional(),
    sl: z.number().nullable().optional(),
    je: z.number().nullable().optional(),
    zfbl: z.number().nullable().optional(),
    zfxz: z.string().nullable().optional(),
    dw: z.string().nullable().optional(),
    jl: z.number().nullable().optional(),
    jldw: z.string().nullable().optional(),
    yfCode: z.string().nullable().optional(),
    cfh: z.string().nullable().optional(),
    cflx: z.union([z.string(), z.number()]).nullable().optional(),
    cflxmc: z.string().nullable().optional(),
  })
  .passthrough();

export type BillItemRow = z.infer<typeof BillItemRowSchema>;

/** Đọc field của 1 dòng không phân biệt hoa/thường (Sett.API trả key lẫn lộn). */
export function bookingFieldOf(row: Record<string, unknown>, name: string): unknown {
  const key = Object.keys(row).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? row[key] : undefined;
}

function bookingNumOf(row: Record<string, unknown>, name: string): number | null {
  const v = bookingFieldOf(row, name);
  if (typeof v === 'number' && !Number.isNaN(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v.trim()))) return Number(v.trim());
  return null;
}

/** Mã đơn thuốc (cfnm) của 1 dòng Y028 — khóa để gọi Y029. cfnm có thể là số hoặc chuỗi. */
export function presIdOf(row: Record<string, unknown>): string | null {
  const v = bookingFieldOf(row, 'cfnm');
  if (typeof v === 'string' && v.trim()) return v.trim();
  if (typeof v === 'number' && !Number.isNaN(v)) return String(v);
  return null;
}

/** Tổng tiền các đơn chưa thanh toán (zje) — số, chưa format. */
export function unpaidTotal(rows: Record<string, unknown>[]): number {
  return rows.reduce((sum, r) => sum + (bookingNumOf(r, 'zje') ?? 0), 0);
}

/** Tổng thành tiền các hạng mục Y029 (je) — số, chưa format. */
export function billItemsTotal(rows: Record<string, unknown>[]): number {
  return rows.reduce((sum, r) => sum + (bookingNumOf(r, 'je') ?? 0), 0);
}

/** Tiền VND vi-VN, luôn 2 chữ số thập phân (dòng phí: "6,50 ₫"). */
export function formatMoneyVndFixed(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return `${v.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₫`;
}

/**
 * Gọi BookingESB (POST api/OutpBook/BookingESB, không cần JWT — controller
 * [IgnoreTokenDecrypt], đã probe live). OrganizeId bắt buộc (lấy từ session
 * CheckPwd). 40004 -> ném SettApiError (caller chuyển thành []).
 */
async function callBookingESB<T>(
  organizeId: string,
  methodcode: BookingReadMethodcode,
  paradata: Record<string, unknown>,
  dataSchema: z.ZodType<T>,
): Promise<T> {
  if (!organizeId || organizeId.trim() === '') {
    throw new Error('Thiếu OrganizeId — cần phiên đăng nhập CheckPwd (topOrganizeId).');
  }
  const { data } = await postSettEnvelope(
    '/api/OutpBook/BookingESB',
    { AppId: 'Sett', OrganizeId: organizeId, methodcode, paradata },
    dataSchema,
  );
  return data;
}

/** Y028 — đơn thuốc ngoại trú chưa thanh toán theo mzh (cfzt='0'). 40004 -> []. */
export async function getBillUnpaidByMzh(organizeId: string, mzh: string): Promise<BillUnpaidRow[]> {
  try {
    return await callBookingESB(organizeId, 'Y028', { mzh: mzh.trim() }, z.array(BillUnpaidRowSchema));
  } catch (e) {
    if (e instanceof SettApiError && e.code === SettApiCode.NOT_FOUND) {
      return [];
    }
    throw e;
  }
}

/**
 * Y029 — chi tiết hạng mục đơn thuốc theo mã đơn (PresId = cfnm, 1 hoặc
 * nhiều mã cách nhau bằng dấu phẩy) + mzh tùy chọn. 40004 -> [].
 */
export async function getBillItemDetail(
  organizeId: string,
  presId: string,
  mzh?: string,
): Promise<BillItemRow[]> {
  const paradata: Record<string, unknown> = { PresId: presId.trim() };
  if (mzh && mzh.trim()) paradata.mzh = mzh.trim();
  try {
    return await callBookingESB(organizeId, 'Y029', paradata, z.array(BillItemRowSchema));
  } catch (e) {
    if (e instanceof SettApiError && e.code === SettApiCode.NOT_FOUND) {
      return [];
    }
    throw e;
  }
}

// ---------------------------------------------------------------------------
// Nội trú — dot-46 (tính năng #51, nghiên cứu đợt 6): InHosPatientQuery
// qua POST api/PatientAnon/InHosPatientQuery (đã wire ở web dot-7/dot-41/
// dot-44, không cần JWT). paradata rỗng = toàn bộ danh sách nội trú;
// paradata {zyh} = lọc theo số nội trú. 40004 -> [] (rỗng thật).
// Probe live dot-46: paradata {} -> 1 dòng thật (zyh 01000, zybz "3",
// ryrq 2024-10-16 16:28:56, cyrq 2024-10-24 00:00:00, zyts 8,
// bqmc "Khu 1 Khoa Noi", cw "01", brxzmc "Tu chi tra", xm 阿炳).
// ---------------------------------------------------------------------------

/** 1 dòng bệnh nhân nội trú (đúng cột proc InHosPatientQuery trả về). */
export const InHosPatientRowSchema = z
  .object({
    zyh: z.string().nullable().optional(),
    xm: z.string().nullable().optional(),
    kh: z.string().nullable().optional(),
    bqmc: z.string().nullable().optional(),
    cw: z.string().nullable().optional(),
    ryrq: z.string().nullable().optional(),
    cyrq: z.string().nullable().optional(),
    zyts: z.number().nullable().optional(),
    zybz: z.union([z.string(), z.number()]).nullable().optional(),
    brxzmc: z.string().nullable().optional(),
    nl: z.string().nullable().optional(),
  })
  .passthrough();

export type InHosPatientRow = z.infer<typeof InHosPatientRowSchema>;

/**
 * Danh sách bệnh nhân nội trú — POST api/PatientAnon/InHosPatientQuery.
 * OrganizeId bắt buộc (lấy từ session CheckPwd). zyh tùy chọn: có thì lọc
 * theo số nội trú, không có thì lấy toàn bộ danh sách. 40004 -> [].
 */
export async function getInHosPatients(
  organizeId: string,
  zyh?: string,
): Promise<InHosPatientRow[]> {
  if (!organizeId || organizeId.trim() === '') {
    throw new Error('Thiếu OrganizeId — cần phiên đăng nhập CheckPwd (topOrganizeId).');
  }
  const paradata: Record<string, unknown> = {};
  if (zyh && zyh.trim()) paradata.zyh = zyh.trim();
  try {
    return await postSett(
      '/api/PatientAnon/InHosPatientQuery',
      { AppId: 'Sett', OrganizeId: organizeId, methodcode: 'InHosPatientQuery', paradata },
      z.array(InHosPatientRowSchema),
    );
  } catch (e) {
    if (e instanceof SettApiError && e.code === SettApiCode.NOT_FOUND) {
      return [];
    }
    throw e;
  }
}

/** Lấy giá trị field của 1 dòng nội trú không phân biệt hoa/thường. */
export function inHosFieldOf(row: Record<string, unknown>, name: string): unknown {
  const key = Object.keys(row).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? row[key] : undefined;
}

/** Mã trạng thái nội trú = đã xuất viện (đã probe live, zyh 01000). */
export const DISCHARGED_ZYBZ = '3';

/** True khi dòng là BN đã xuất viện (zybz === "3", chuỗi hoặc số). */
export function isDischargedRow(row: Record<string, unknown>): boolean {
  const v = inHosFieldOf(row, 'zybz');
  return v === DISCHARGED_ZYBZ || v === 3;
}

/** Lọc danh sách nội trú chỉ giữ BN đã xuất viện (zybz=3), khử trùng. */
export function filterDischargedInHos(rows: InHosPatientRow[]): InHosPatientRow[] {
  return dedupeRows(rows).filter((r) => isDischargedRow(r as unknown as Record<string, unknown>));
}

/**
 * Nhãn trạng thái hiển thị cho 1 dòng nội trú. Đã xuất viện thì ghi rõ
 * "(mã 3)" như web #45; đang nằm thì ghi rõ mã zybz thô (không đoán nghĩa
 * mã khác) — vd "Đang nằm (mã zybz: 1)".
 */
export function inHosStatusText(row: InHosPatientRow): string {
  if (isDischargedRow(row as unknown as Record<string, unknown>)) return 'Đã xuất viện (mã 3)';
  const zybz = inHosFieldOf(row as unknown as Record<string, unknown>, 'zybz');
  if (zybz !== null && zybz !== undefined && String(zybz).trim() !== '') {
    return `Đang nằm (mã zybz: ${String(zybz).trim()})`;
  }
  return 'Đang nằm';
}

/**
 * Ngày ra/vào viện -> "24/10/2024" (chỉ ngày) hoặc "16:28:56 16/10/2024"
 * (ngày + giờ). Sett.API trả ngày giờ địa phương KHÔNG kèm múi giờ; chuỗi
 * chỉ-ngày KHÔNG được parse thành Date rồi cộng giờ (sẽ sinh giờ 07:00
 * giả) — hiển thị đúng ngày, không thêm giờ (như web `formatDischargeDate`).
 */
export function formatInHosDate(value: string | null | undefined): string {
  if (!value) return '—';
  const s = value.trim();
  if (!s) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  }
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})/);
  if (m) return `${m[4]}:${m[5]}:${m[6]} ${m[3]}/${m[2]}/${m[1]}`;
  return s;
}

/** 1 dòng hồ sơ đăng ký kèm số chờ hôm nay (nếu ca đó đang chờ khám). */
export interface PatientLookupRecord extends RegRecordRow {
  queue?: {
    queno: number | null;
    ksmc: string | null;
    ysxm: string | null;
    ghsj: string | null;
  };
}

export interface PatientLookupResult {
  /** Hồ sơ đăng ký (đã khử trùng giữa 2 lần gọi kh/mzh). */
  records: PatientLookupRecord[];
  /** Ca chờ khớp mã tra cứu (đăng ký hôm nay). */
  waiting: RegistrationRow[];
  /** true khi cả 3 lần gọi đều lỗi mạng/lỗi máy chủ (không phải 40004 rỗng). */
  allFailed: boolean;
}

/** Khử dòng trùng (cùng JSON) — giữ thứ tự xuất hiện (như web `dedupeRows`). */
export function dedupeRows<T>(rows: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const r of rows) {
    const key = JSON.stringify(r, Object.keys(r as Record<string, unknown>).sort());
    if (!seen.has(key)) {
      seen.add(key);
      out.push(r);
    }
  }
  return out;
}

/**
 * Tra cứu bệnh nhân bằng 1 mã (kh hoặc mzh) — fan-out như web
 * `lookupQuerySets` (khối #2 thu gọn): đăng ký chờ khám + reg-record theo
 * kh + reg-record theo mzh, chạy song song. 40004 ở 1 phần chỉ làm phần đó
 * rỗng, không chặn các phần còn lại.
 *
 * BẪY ĐÃ GẶP (dot-35, E2E lần 1): proc đăng ký (q) KHÔNG khớp theo số thẻ
 * kh — `registration?q=10000` trả 0 dòng (đã biết từ dot-31), nên gọi
 * registration thẳng bằng kh thì không bao giờ có số chờ. Pha 2 dưới đây
 * suy mzh từ reg-record rồi gọi registration theo từng mzh để lấy số chờ
 * thật (như kiosk dot-33 đã làm).
 */
export async function lookupPatient(
  organizeId: string,
  code: string,
): Promise<PatientLookupResult> {
  const c = code.trim();
  const parts = await Promise.all([
    getOutPatientRegistration(c, 1, 10).then(
      (v) => ({ ok: true as const, value: v.list }),
      () => ({ ok: false as const, value: [] as RegistrationRow[] }),
    ),
    getOutpatRegRecord(organizeId, c, undefined).then(
      (v) => ({ ok: true as const, value: v }),
      () => ({ ok: false as const, value: [] as RegRecordRow[] }),
    ),
    getOutpatRegRecord(organizeId, undefined, c).then(
      (v) => ({ ok: true as const, value: v }),
      () => ({ ok: false as const, value: [] as RegRecordRow[] }),
    ),
  ]);
  const records = dedupeRows([...parts[1].value, ...parts[2].value]);
  // Pha 2 — suy mzh từ hồ sơ đăng ký rồi tra số chờ theo từng mzh.
  const mzhs = [...new Set(records.map((r) => r.mzh ?? '').filter((m) => m !== ''))];
  let waiting = parts[0].value;
  let phase2Ok = parts[0].ok;
  if (mzhs.length > 0) {
    const extra = await Promise.all(
      mzhs.map((m) =>
        getOutPatientRegistration(m, 1, 10).then(
          (v) => ({ ok: true as const, value: v.list }),
          () => ({ ok: false as const, value: [] as RegistrationRow[] }),
        ),
      ),
    );
    phase2Ok = extra.some((p) => p.ok);
    waiting = dedupeRows([...waiting, ...extra.flatMap((p) => p.value)]);
  }
  const enriched = records.map((r) => {
    const q = waiting.find((w) => w.mzh !== null && w.mzh !== undefined && w.mzh !== '' && w.mzh === r.mzh);
    return q !== undefined
      ? { ...r, queue: { queno: q.queno ?? null, ksmc: q.ksmc ?? null, ysxm: q.ysxm ?? null, ghsj: q.ghsj ?? null } }
      : { ...r };
  });
  return {
    records: enriched,
    waiting,
    allFailed: parts.every((p) => !p.ok) && !phase2Ok,
  };
}

/** Nhóm ca chờ theo khoa (hàng đợi), ca đông nhất lên đầu. */
export interface DepartmentGroup {
  ksmc: string;
  count: number;
  rows: RegistrationRow[];
}

export function groupQueueByDepartment(rows: RegistrationRow[]): DepartmentGroup[] {
  const map = new Map<string, RegistrationRow[]>();
  for (const r of rows) {
    const k = (r.ksmc ?? '').trim() || 'Chưa rõ khoa';
    const arr = map.get(k) ?? [];
    arr.push(r);
    map.set(k, arr);
  }
  return [...map.entries()]
    .map(([ksmc, rs]) => ({
      ksmc,
      count: rs.length,
      rows: [...rs].sort((a, b) => {
        if (a.queno === null || a.queno === undefined) return 1;
        if (b.queno === null || b.queno === undefined) return -1;
        return a.queno - b.queno;
      }),
    }))
    .sort((a, b) => b.count - a.count || a.ksmc.localeCompare(b.ksmc, 'vi'));
}

/** Tiền VND vi-VN (ghf/zlf đã là số từ JSON, không qua culture parse). */
export function formatMoneyVnd(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return `${v.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ₫`;
}

/** "2024-10-12T08:30:00" -> "08:30 12/10"; không parse được thì trả nguyên văn. */
export function formatQueueTime(ghsj: string | null | undefined): string {
  if (!ghsj) return '—';
  const m = ghsj.match(/(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!m) return ghsj;
  return `${m[4]}:${m[5]} ${m[3]}/${m[2]}`;
}

/** "2024-10-12T08:30:00" -> "12/10/2024"; không parse được thì trả nguyên văn. */
export function formatDateVi(s: string | null | undefined): string {
  if (!s) return '—';
  const m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return s;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

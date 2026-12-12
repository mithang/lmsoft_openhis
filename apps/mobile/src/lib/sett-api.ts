/**
 * Client gọi Sett.API .NET THẬT (http://127.0.0.1:7002) từ app mobile —
 * chỉ 2 endpoint đọc đã wire ở web (dot-6/dot-7, đã probe live), KHÔNG
 * endpoint mới, KHÔNG endpoint ghi.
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

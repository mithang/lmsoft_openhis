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
 * code 10000 = OK; 40004 = Fail (ResponseBaseOld.Fail): ở endpoint tra
 * cứu là không có bản ghi khớp (client chuyển thành rỗng khi sub_code
 * rỗng/SETT_FAIL — isSettNotFound dot-2384), nhưng cũng là
 * validation/cấu hình (sub_code riêng vd GATEWAY_PARAM_REQUIRED, hoặc
 * mọi 40004 của OutPatientRegistrationQuery mà rỗng thật là 10000
 * list []) — các trường hợp đó ném SettApiError, không rỗng giả;
 * 20000 = lỗi (ném SettApiError).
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
  // dot-2102: code backend là int (10000/40004/20000) — z.number()
  // trần nhận lẻ 10000.5/vô cực 1e999 thành SettApiError mã giả;
  // .int() như web-sett dot-1637, sai dạng fail-closed generic.
  code: z.number().int(),
  msg: z.string().nullable().optional(),
  data: z.unknown().nullable().optional(),
  sub_code: z.string().nullable().optional(),
  sub_msg: z.string().nullable().optional(),
});

export class SettApiError extends Error {
  constructor(
    public code: number,
    message: string,
    // dot-2384: giữ sub_code của envelope để phân biệt rỗng thật với
    // lỗi cổng/validation cùng code 40004 (xem isSettNotFound).
    public subCode: string | null = null,
  ) {
    super(message);
    this.name = 'SettApiError';
  }
}

/**
 * dot-2384 (mẫu web-sett dot-469): chỉ 40004 "rỗng thật" (sub_code
 * rỗng/SETT_FAIL mặc định của ResponseBaseOld.Fail) mới được chuyển
 * thành danh sách rỗng. 40004 kèm sub_code riêng (vd
 * GATEWAY_PARAM_REQUIRED khi cổng BookingESB thiếu
 * OrganizeId/methodcode — BookingService.Dispatch) là lỗi cấu
 * hình/tham số: chuyển thành [] là rỗng giả, phải nổi thành lỗi.
 */
export function isSettNotFound(e: unknown): e is SettApiError {
  if (!(e instanceof SettApiError) || e.code !== SettApiCode.NOT_FOUND) return false;
  const subCode = typeof e.subCode === 'string' ? e.subCode.trim() : '';
  return !subCode || subCode === 'SETT_FAIL';
}

const SETT_TIMEOUT_MS = 15000;

/**
 * Message lỗi từ envelope Sett (dot-468): `msg` nghiệp vụ trước; `msg`
 * rỗng/toàn khoảng trắng thì giữ `sub_msg` chi tiết (trừ sub_msg dạng JSON
 * phân trang của Y009 — không đưa JSON thô ra UI), rồi `sub_code`, cuối
 * cùng mới generic tiếng Việt kèm mã. Trước đây sub_msg/sub_code bị bỏ và
 * msg toàn khoảng trắng hiện thành lỗi trống trên UI.
 */
export function settEnvelopeErrorMessage(env: {
  code: number;
  msg?: string | null;
  sub_code?: string | null;
  sub_msg?: string | null;
}): string {
  const msg = typeof env.msg === 'string' ? env.msg.trim() : '';
  if (msg) return msg;
  const subMsg = typeof env.sub_msg === 'string' ? env.sub_msg.trim() : '';
  if (subMsg && !subMsg.startsWith('{') && !subMsg.startsWith('[')) return subMsg;
  const subCode = typeof env.sub_code === 'string' ? env.sub_code.trim() : '';
  if (subCode) return `Máy chủ viện phí báo lỗi (${subCode}), vui lòng thử lại`;
  // dot-1593: code vô cực (JSON 1e999 qua z.number) -> generic không mã,
  // không hiện "mã Infinity" (lớp tiền/sao kê đã fail-closed dot-1585).
  return Number.isFinite(env.code)
    ? `Máy chủ viện phí báo lỗi (mã ${env.code}), vui lòng thử lại`
    : 'Máy chủ viện phí báo lỗi, vui lòng thử lại';
}

async function postSettEnvelope<T>(
  path: string,
  body: unknown,
  // dot-2062: input unknown (parse JSON tho) de schema transform/union khop output T.
  dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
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
    if (!res.ok) {
      // HTTP lỗi kèm envelope (nếu có) vẫn giữ msg/sub_msg nghiệp vụ thay vì
      // chỉ mã HTTP; body không phải JSON/envelope thì generic tiếng Việt.
      let detail: string | null = null;
      try {
        const errEnv = SettResponseSchema.safeParse(await res.json());
        if (errEnv.success) {
          const candidate = settEnvelopeErrorMessage(errEnv.data);
          // Chỉ dùng khi envelope thật sự có msg/sub_msg/sub_code.
          if (
            (errEnv.data.msg ?? '').trim() ||
            ((errEnv.data.sub_msg ?? '').trim() &&
              !(errEnv.data.sub_msg ?? '').trim().startsWith('{')) ||
            (errEnv.data.sub_code ?? '').trim()
          ) {
            detail = candidate;
          }
        }
      } catch {
        detail = null;
      }
      throw new SettApiError(
        res.status,
        detail ?? `Máy chủ viện phí phản hồi lỗi (mã ${res.status}), vui lòng thử lại`,
      );
    }
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      throw new SettApiError(0, 'Dữ liệu trả về không đúng định dạng, vui lòng thử lại');
    }
    const envParsed = SettResponseSchema.safeParse(json);
    if (!envParsed.success) {
      throw new SettApiError(0, 'Dữ liệu trả về không đúng định dạng, vui lòng thử lại');
    }
    const env = envParsed.data;
    if (env.code !== SettApiCode.OK) {
      throw new SettApiError(env.code, settEnvelopeErrorMessage(env), env.sub_code ?? null);
    }
    // code 10000 nhưng data sai schema/null: fail-closed tiếng Việt, không
    // để ZodError (JSON tiếng Anh) lọt ra UI, không coi là rỗng/thành công.
    const dataParsed = dataSchema.safeParse(env.data);
    if (!dataParsed.success) {
      throw new SettApiError(0, 'Dữ liệu trả về không đúng định dạng, vui lòng thử lại');
    }
    return { data: dataParsed.data, subMsg: env.sub_msg ?? null };
  } finally {
    clearTimeout(timer);
  }
}

async function postSett<T>(
  path: string,
  body: unknown,
  dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<T> {
  const { data } = await postSettEnvelope(path, body, dataSchema);
  return data;
}

/**
 * OrganizeId đã trim để gửi (dot-1618, residual dot-1609): các getter
 * trước đây chỉ kiểm trim để xét rỗng rồi gửi nguyên bản chưa trim, nên
 * topOrganizeId khoảng trắng quanh từ CheckPwd/session (schema/session
 * không trim) làm mọi tra cứu Sett thành rỗng giả 40004. Rỗng/toàn
 * khoảng trắng vẫn ném lỗi rõ ràng như cũ; mã hợp lệ không đổi payload.
 */
function requireOrganizeId(organizeId: string): string {
  const orgId = typeof organizeId === 'string' ? organizeId.trim() : '';
  if (orgId === '') {
    throw new Error('Thiếu mã cơ sở — cần phiên đăng nhập.');
  }
  return orgId;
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
  // dot-2090: pagination z.number() trần nhận page/rows/records/total
  // vô cực (JSON 1e999)/âm/thập phân thành phân trang giả — backend
  // PatientQueryService clamp page/rows >= 1, records/total là int
  // >= 0 (Pagination.total), cùng ngưỡng parseSchedulePagination
  // dot-1593 + total int().nonnegative() dot-2082. Sai dạng fail-closed
  // như total các portal; payload hợp lệ không đổi.
  // dot-2384: PatientQueryService.Query LUÔN dựng pagination đủ 6 field
  // {page, rows, sidx, sord, records, total} (sidx canonical không
  // rỗng, sord ''/asc/desc sau chuẩn hoá) kể cả khi list rỗng thật —
  // nullable/optional/thiếu field là lệch spec, fail-closed thay vì
  // nhận phân trang thiếu giả. records/total 0 thật giữ nguyên.
  pagination: z
    .object({
      page: z.number().int().min(1),
      rows: z.number().int().min(1),
      sidx: z.string().min(1),
      sord: z.enum(['', 'asc', 'desc']),
      records: z.number().int().nonnegative(),
      total: z.number().int().nonnegative(),
    })
    .passthrough(),
});

export type RegistrationList = z.infer<typeof RegistrationListSchema>;

/**
 * Đăng ký chờ khám — POST api/Patient/OutPatientRegistrationQuery.
 * keyword rỗng = toàn bộ ca chờ hôm nay (bảng hàng đợi).
 * dot-2384: rỗng thật là 10000 {list: [], pagination} (PatientQueryService
 * cố tình không Fail khi 0 dòng); 40004 ở endpoint này CHỈ là
 * validation/cấu hình (req rỗng, OrganizeId thiếu/sai, sidx/sord sai)
 * nên ném lỗi rõ — trước đây nuốt thành hàng đợi rỗng giả.
 */
export async function getOutPatientRegistration(
  keyword: string,
  page: number,
  rows: number,
): Promise<RegistrationList> {
  return postSett(
    '/api/Patient/OutPatientRegistrationQuery',
    // dot-1609: keyword khoảng trắng quanh trim như mọi mã tra cứu
    // khác (toàn khoảng trắng -> '' = toàn bộ ca chờ như đã ghi ở
    // trên); page/rows vô cực/thập phân qua pageValueOf như lịch
    // trực dot-1600 — trước đây page vô cực thành "page":null trong
    // JSON, rows 2.5 gửi nguyên. Payload hợp lệ không đổi.
    {
      keyword: keyword.trim(),
      pagination: { rows: pageValueOf(rows, 20), page: pageValueOf(page, 1) },
    },
    RegistrationListSchema,
  );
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
  const orgId = requireOrganizeId(organizeId);
  // dot-2384: PatientAnonService.OutpatRegRecord Fail validation khi
  // kh+mzh đều trống — guard tại lib như getOrderQuery, không để
  // 40004 validation bị nuốt thành [] rỗng giả ở catch dưới.
  if (!(kh ?? '').trim() && !(mzh ?? '').trim()) {
    throw new Error('Thiếu mã tra cứu — cần mã thẻ (kh) hoặc số khám (mzh).');
  }
  try {
    return await postSett(
      '/api/PatientAnon/OutpatRegRecord',
      // dot-1618: kh/mzh khoảng trắng quanh trim như mọi mã tra cứu
      // khác (toàn khoảng trắng -> '' giữ nguyên key như payload cũ).
      { AppId: 'Sett', OrganizeId: orgId, methodcode: 'OutpatRegRecord', paradata: { kh: (kh ?? '').trim(), mzh: (mzh ?? '').trim() } },
      z.array(RegRecordRowSchema),
    );
  } catch (e) {
    if (isSettNotFound(e)) {
      return [];
    }
    throw e;
  }
}

// ---------------------------------------------------------------------------
// BookingESB CHỈ-ĐỌC — dot-45 (user duyệt 2026-12-12 ~16:53 ICT, dot-34):
// 4 methodcode đã duyệt — Y028 (đơn thuốc chưa thanh toán theo mzh) +
// Y029 (chi tiết hạng mục đơn) + Y009 (lịch trực bác sĩ, optype=1) +
// Y021 (bản ghi đặt lịch; user duyệt riêng ~17:01 ICT, dot-34). Gọi trực
// tiếp từ app (không qua BFF web-sett), envelope {AppId:"Sett",
// OrganizeId, methodcode, paradata} qua POST api/OutpBook/BookingESB.
// KHÔNG gọi methodcode ghi nào (Y022/Y023/Y024) — type-level chặn mã khác.
// ĐÃ PROBE LIVE (dot-34 + dot-45 + dot-49): Y029 PresId=100000 -> 1 dòng
// thật (yp 00001899, dj 6.50, sl 1.00, je 6.50, dw 盒); Y028 demo TRỐNG
// THẬT (4 đơn thuốc đều cfzt='1' đã thu phí); Y009/Y021 demo TRỐNG THẬT
// (lịch trực toàn 2024, OutDate >= today lọc cứng; mz_gh_book 0 dòng) —
// 40004 -> [] (rỗng thật, không phải lỗi).
// ---------------------------------------------------------------------------

/** Methodcode BookingESB chỉ-đọc đã duyệt — type-level chặn mã khác. */
export type BookingReadMethodcode = 'Y028' | 'Y029' | 'Y009' | 'Y021';

/** 1 dòng đơn thuốc chưa thanh toán (Y028): cfnm, cfh, cflx, cflxmc, zje, ksmc, ysmc, klsj. */
export const BillUnpaidRowSchema = z
  .object({
    cfnm: z.union([z.string(), z.number()]).nullable().optional(),
    cfh: z.string().nullable().optional(),
    cflx: z.union([z.string(), z.number()]).nullable().optional(),
    cflxmc: z.string().nullable().optional(),
    // dot-1618: tiền có thể là chuỗi số như cfnm/cflx (bookingNumOf đã
    // cộng chuỗi số từ trước) — schema number thuần làm hỏng cả danh sách.
    zje: z.union([z.string(), z.number()]).nullable().optional(),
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
    dj: z.union([z.string(), z.number()]).nullable().optional(),
    sl: z.union([z.string(), z.number()]).nullable().optional(),
    je: z.union([z.string(), z.number()]).nullable().optional(),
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

/**
 * Đọc field của 1 dòng không phân biệt hoa/thường (Sett.API trả key lẫn
 * lộn). dot-1593: key có khoảng trắng quanh (" cfnm ") cũng khớp — nhãn
 * sao kê đã trim key ở dot-1585 nhưng helper đọc field thì chưa, nên mã
 * đơn/tổng tiền/khung giờ dưới key lệch khoảng trắng bị coi như thiếu.
 */
export function bookingFieldOf(row: Record<string, unknown>, name: string): unknown {
  const key = Object.keys(row).find((k) => k.trim().toLowerCase() === name.trim().toLowerCase());
  return key ? row[key] : undefined;
}

/**
 * Số thập phân từ field có thể là chuỗi số (dot-1618): Number() trần
 * nhận cả hex/binary/octal ("0x10" -> 16, "0b101" -> 5) thành tiền/số
 * đếm giả — cột số của Sett.API không bao giờ là hex. Chỉ nhận dạng
 * thập phân (kể cả khoa học "1e3"; "1e999" -> Infinity để lớp hiển thị
 * fail-closed '—' như dot-1585), còn lại null.
 */
function decimalNumberOf(v: unknown): number | null {
  if (typeof v === 'number') return Number.isNaN(v) ? null : v;
  if (typeof v === 'string') {
    const t = v.trim();
    if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t)) return Number(t);
  }
  return null;
}

function bookingNumOf(row: Record<string, unknown>, name: string): number | null {
  return decimalNumberOf(bookingFieldOf(row, name));
}

/** Mã đơn thuốc (cfnm) của 1 dòng Y028 — khóa để gọi Y029. cfnm có thể là số hoặc chuỗi. */
export function presIdOf(row: Record<string, unknown>): string | null {
  const v = bookingFieldOf(row, 'cfnm');
  if (typeof v === 'string' && v.trim()) return v.trim();
  // dot-1593: cfnm vô cực (JSON 1e999) -> null fail-closed như
  // formatTextValue, không hiện/gửi mã đơn "Infinity"; 0/mã thật giữ nguyên.
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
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

/**
 * Tiền VND vi-VN, luôn 2 chữ số thập phân (dòng phí: "6,50 ₫").
 * dot-1585: vô cực (tổng tràn số, JSON 1e999, chuỗi số "1e999" qua
 * bookingNumOf) -> '—' fail-closed như formatMoneyVndValue dot-1510,
 * không hiện "∞ ₫" (Number.isNaN không chặn Infinity).
 */
export function formatMoneyVndFixed(v: unknown): string {
  // dot-1618: nhận cả chuỗi số thập phân (zje/dj/je union string|number)
  // giữ đúng 2 chữ số thập phân; hex/rỗng/object/vô cực -> '—'.
  const n = decimalNumberOf(v);
  if (n === null || !Number.isFinite(n)) return '—';
  return `${n.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₫`;
}

/**
 * Gọi BookingESB (POST api/OutpBook/BookingESB, không cần JWT — controller
 * [IgnoreTokenDecrypt], đã probe live). OrganizeId bắt buộc (lấy từ session
 * CheckPwd). Trả {data, subMsg} (subMsg cần cho Y009 optype=1: Pagination
 * JSON). optype=null/undefined thì không gửi key optype. 40004 -> ném
 * SettApiError (caller chuyển thành []).
 */
async function callBookingESB<T>(
  organizeId: string,
  methodcode: BookingReadMethodcode,
  paradata: Record<string, unknown>,
  dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
  optype?: string | null,
): Promise<{ data: T; subMsg: string | null }> {
  const body: Record<string, unknown> = {
    AppId: 'Sett',
    OrganizeId: requireOrganizeId(organizeId),
    methodcode,
    paradata,
  };
  if (optype !== null && optype !== undefined) body.optype = optype;
  return postSettEnvelope('/api/OutpBook/BookingESB', body, dataSchema);
}

/** Y028 — đơn thuốc ngoại trú chưa thanh toán theo mzh (cfzt='0'). 40004 rỗng thật -> []. */
export async function getBillUnpaidByMzh(organizeId: string, mzh: string): Promise<BillUnpaidRow[]> {
  // dot-2384: mzh là khóa bắt buộc của Y028 (SQL gh.mzh=@mzh) — trống
  // thì backend chỉ trả Fail không-dòng, nuốt thành [] là "không nợ"
  // giả. Guard tại lib, không gọi fetch.
  if (!mzh.trim()) {
    throw new Error('Thiếu số khám (mzh) — cần số khám để tra đơn chưa thanh toán.');
  }
  try {
    const { data } = await callBookingESB(organizeId, 'Y028', { mzh: mzh.trim() }, z.array(BillUnpaidRowSchema));
    return data;
  } catch (e) {
    if (isSettNotFound(e)) {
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
  // dot-2384: BookingService.BillItemDetail Fail validation khi
  // PresId trống — guard tại lib, không để catch nuốt thành [].
  if (!presId.trim()) {
    throw new Error('Thiếu mã đơn (PresId) — cần mã đơn để tra chi tiết hạng mục.');
  }
  const paradata: Record<string, unknown> = { PresId: presId.trim() };
  if (mzh && mzh.trim()) paradata.mzh = mzh.trim();
  try {
    const { data } = await callBookingESB(organizeId, 'Y029', paradata, z.array(BillItemRowSchema));
    return data;
  } catch (e) {
    if (isSettNotFound(e)) {
      return [];
    }
    throw e;
  }
}

// ---------------------------------------------------------------------------
// Lịch trực + lịch hẹn — dot-49 (tính năng #52, nghiên cứu đợt 6; bản
// mobile của dot-34 Y009/Y021, đã wire ở web): Y009 lịch trực bác sĩ
// (optype=1: phân trang phía server, sub_msg mang Pagination JSON),
// Y021 bản ghi đặt lịch (tra theo kh). Không endpoint mới, không
// endpoint ghi. ĐÃ PROBE LIVE dot-49: Y009 (ksrq hôm nay -> +30 ngày)
// và Y021 (paradata {}) đều trả 40004 — TRỐNG THẬT trên demo
// (Y009: SQL lọc cứng OutDate >= today, 206 dòng demo toàn 2024;
// Y021: bảng mz_gh_book 0 dòng toàn bộ) — 40004 -> [].
// ---------------------------------------------------------------------------

/** Ngày hôm nay (yyyy-MM-dd, giờ địa phương) — mặc định lọc lịch trực. */
export function todayStr(d = new Date()): string {
  const y = String(d.getFullYear()).padStart(4, '0');
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Cộng n ngày vào chuỗi yyyy-MM-dd (vd mặc định đến ngày = hôm nay + 30).
 * dot-1600: ngày không có thật trên lịch (2024-02-31, 2024-13-01) trước
 * đây lăn sang tháng khác thành ngày lọc giả; days NaN/vô cực/thập phân
 * cho "NaN-NaN-NaN" hoặc lăn ngày — cả hai -> null fail-closed để nơi gọi
 * fallback ngày thật (lich-truc: `addDaysStr(fromDate, 30) ?? fromDate`).
 */
export function addDaysStr(dateStr: string, days: number): string | null {
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m || !Number.isInteger(days)) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const day = Number(m[3]);
  const probe = new Date(2000, 0, 1);
  probe.setFullYear(y, mo - 1, day);
  if (probe.getFullYear() !== y || probe.getMonth() !== mo - 1 || probe.getDate() !== day) {
    return null;
  }
  const d = new Date(2000, 0, 1);
  d.setFullYear(y, mo - 1, day + days);
  // dot-1609: days nguyên nhưng tràn khỏi lịch yyyy-MM-dd (9999-12-31
  // +1 -> "10000-01-01", 0001-01-01 -1 -> "0000-12-31", days cực lớn
  // -> "0NaN-NaN-NaN") -> null fail-closed như ngày giả ở trên.
  const ry = d.getFullYear();
  if (Number.isNaN(d.getTime()) || ry < 1 || ry > 9999) return null;
  return todayStr(d);
}

/**
 * page/rows phân trang khả thi (dot-1600, residual dot-1593): parse phía
 * nhận đã chặn vô cực/thập phân, nhưng phía dựng paradata chỉ kiểm >= 1
 * nên page vô cực thành `"page":null` trong JSON pagination, rows thập
 * phân gửi nguyên 2.5. Số nguyên hữu hạn >= 1 giữ nguyên, còn lại mặc
 * định — payload hợp lệ không đổi. dot-1609 dùng chung cho
 * getOutPatientRegistration (trước đây gửi nguyên page/rows).
 */
function pageValueOf(v: number | undefined, fallback: number): number {
  return v !== undefined && Number.isInteger(v) && v >= 1 ? v : fallback;
}

/**
 * Chỉ gửi field lọc có giá trị thật, đã trim (dot-1609): paradata lịch
 * trực/hẹn trước đây gửi nguyên " 01 "/"   " nên lọc theo khoảng trắng
 * thành rỗng giả, trong khi buildOrderQueryParadata đã trim + bỏ rỗng
 * từ dot-50. Giá trị hợp lệ giữ nguyên payload.
 */
function putTrimmedField(
  paradata: Record<string, unknown>,
  key: string,
  value: string | undefined,
): void {
  if (value && value.trim()) paradata[key] = value.trim();
}

/** Paradata Y009 optype=1: ksrq/jsrq/ks/ysgh + pagination chuỗi JSON. */
export function buildScheduleParadata(params: {
  fromDate?: string;
  toDate?: string;
  ks?: string;
  ysgh?: string;
  page?: number;
  rows?: number;
}): Record<string, unknown> {
  const page = pageValueOf(params.page, 1);
  const rows = pageValueOf(params.rows, 20);
  const paradata: Record<string, unknown> = {
    pagination: JSON.stringify({ page, rows, sidx: '', sord: '' }),
  };
  putTrimmedField(paradata, 'ksrq', params.fromDate);
  putTrimmedField(paradata, 'jsrq', params.toDate);
  putTrimmedField(paradata, 'ks', params.ks);
  putTrimmedField(paradata, 'ysgh', params.ysgh);
  return paradata;
}

/** Paradata Y021: kh/ksrq/jsrq/ks/ysgh/yyzt/bookId (đều tùy chọn). */
export function buildBookRecordParadata(params: {
  kh?: string;
  ksrq?: string;
  jsrq?: string;
  ks?: string;
  ysgh?: string;
  yyzt?: string;
  bookId?: string;
}): Record<string, unknown> {
  const paradata: Record<string, unknown> = {};
  putTrimmedField(paradata, 'kh', params.kh);
  putTrimmedField(paradata, 'ksrq', params.ksrq);
  putTrimmedField(paradata, 'jsrq', params.jsrq);
  putTrimmedField(paradata, 'ks', params.ks);
  putTrimmedField(paradata, 'ysgh', params.ysgh);
  putTrimmedField(paradata, 'yyzt', params.yyzt);
  putTrimmedField(paradata, 'bookId', params.bookId);
  return paradata;
}

/**
 * Parse sub_msg Pagination của Y009 optype=1 -> {page, rows, records}
 * hoặc null khi không parse được. dot-1593: page/rows/records phải là
 * số nguyên khả thi (page/rows >= 1, records >= 0) — JSON 1e999 (vô
 * cực), số âm hay thập phân không phải phân trang thật, trả null để
 * getDoctorSchedule fallback {page, rows, records: data.length}.
 */
export function parseSchedulePagination(
  subMsg: string | null | undefined,
): { page: number; rows: number; records: number } | null {
  if (!subMsg) return null;
  try {
    const parsed = JSON.parse(subMsg) as { page?: unknown; rows?: unknown; records?: unknown };
    if (
      typeof parsed.page === 'number' &&
      Number.isInteger(parsed.page) &&
      parsed.page >= 1 &&
      typeof parsed.rows === 'number' &&
      Number.isInteger(parsed.rows) &&
      parsed.rows >= 1 &&
      typeof parsed.records === 'number' &&
      Number.isInteger(parsed.records) &&
      parsed.records >= 0
    ) {
      return { page: parsed.page, rows: parsed.rows, records: parsed.records };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * 1 dòng lịch trực bác sĩ (Y009 — đúng cột proc GetSchedule trả về:
 * ScheduId, OutDate yyyy-MM-dd, ysgh, ysxm, czks, czksmc, RegType,
 * Title, Period, PeriodDesc, TotalNum, PeriodStart, PeriodEnd, RegFee,
 * IsCancel, CancelReason, CancelTime, YYNum, ghpbid, IsBook, ghlx, zlxm,
 * weekdd, ghxmmc, zlxmmc).
 */
export const ScheduleRowSchema = z
  .object({
    ScheduId: z.union([z.string(), z.number()]).nullable().optional(),
    OutDate: z.string().nullable().optional(),
    ysgh: z.string().nullable().optional(),
    ysxm: z.string().nullable().optional(),
    czks: z.string().nullable().optional(),
    czksmc: z.string().nullable().optional(),
    RegType: z.string().nullable().optional(),
    Title: z.string().nullable().optional(),
    Period: z.string().nullable().optional(),
    PeriodDesc: z.string().nullable().optional(),
    TotalNum: z.union([z.string(), z.number()]).nullable().optional(),
    PeriodStart: z.string().nullable().optional(),
    PeriodEnd: z.string().nullable().optional(),
    RegFee: z.union([z.string(), z.number()]).nullable().optional(),
    IsCancel: z.union([z.string(), z.number()]).nullable().optional(),
    CancelReason: z.string().nullable().optional(),
    CancelTime: z.string().nullable().optional(),
    YYNum: z.union([z.string(), z.number()]).nullable().optional(),
    ghpbid: z.union([z.string(), z.number()]).nullable().optional(),
    IsBook: z.union([z.string(), z.number()]).nullable().optional(),
    ghlx: z.string().nullable().optional(),
    zlxm: z.string().nullable().optional(),
    weekdd: z.union([z.string(), z.number()]).nullable().optional(),
    ghxmmc: z.string().nullable().optional(),
    zlxmmc: z.string().nullable().optional(),
  })
  .passthrough();

export type ScheduleRow = z.infer<typeof ScheduleRowSchema>;

/**
 * 1 bản ghi đặt lịch (Y021 — đúng cột proc BookRecordQuery trả về:
 * BookId, yyzt (chữ Việt sẵn: 'Đã đặt hẹn'/'Đã hết hạn'/'Đã đăng ký'/
 * 'Đã hủy đặt hẹn'), ScheduId, ghxz, patid, xm, xb ('Nam'/'Nữ'), lxdh,
 * kh, ks (tên khoa), ys (tên bác sĩ), OutDate, RegType (tên loại),
 * Period, PeriodStart, PeriodEnd, QueueNo, RegFee, PayFee, PayLsh,
 * PayTime, CancelReason, CancelTime, mzh, ghrq, AppId, yynr).
 */
export const BookRecordRowSchema = z
  .object({
    BookId: z.union([z.string(), z.number()]).nullable().optional(),
    yyzt: z.string().nullable().optional(),
    ScheduId: z.union([z.string(), z.number()]).nullable().optional(),
    ghxz: z.string().nullable().optional(),
    patid: z.string().nullable().optional(),
    xm: z.string().nullable().optional(),
    xb: z.string().nullable().optional(),
    lxdh: z.string().nullable().optional(),
    kh: z.string().nullable().optional(),
    ks: z.string().nullable().optional(),
    ys: z.string().nullable().optional(),
    OutDate: z.string().nullable().optional(),
    RegType: z.string().nullable().optional(),
    Period: z.string().nullable().optional(),
    PeriodStart: z.string().nullable().optional(),
    PeriodEnd: z.string().nullable().optional(),
    QueueNo: z.union([z.string(), z.number()]).nullable().optional(),
    RegFee: z.union([z.string(), z.number()]).nullable().optional(),
    PayFee: z.union([z.string(), z.number()]).nullable().optional(),
    PayLsh: z.string().nullable().optional(),
    PayTime: z.string().nullable().optional(),
    CancelReason: z.string().nullable().optional(),
    CancelTime: z.string().nullable().optional(),
    mzh: z.string().nullable().optional(),
    ghrq: z.string().nullable().optional(),
    AppId: z.string().nullable().optional(),
    yynr: z.string().nullable().optional(),
  })
  .passthrough();

export type BookRecordRow = z.infer<typeof BookRecordRowSchema>;

/**
 * Parse ngày/giờ dạng máy từ Sett.API cho HIỂN THỊ (dot-1414) — dùng chung
 * cho lịch trực/hẹn, nội trú, hàng đợi, bệnh nhân. Nhận chắc chắn các dạng:
 * yyyy-MM-dd / yyyy/MM/dd / yyyyMMdd / dd/MM/yyyy / dd-MM-yyyy, kèm giờ tùy
 * chọn HH:mm[:ss[.fff]] (phân cách T hoặc khoảng trắng), ISO kèm múi giờ
 * (Z/±HH:mm -> quy về giờ địa phương), en-US MM/dd/yyyy hh:mm[:ss] AM/PM,
 * vi-VN dd/MM/yyyy hh:mm[:ss] SA/CH và gọn yyyyMMddHHmm[ss].
 * Ngày/giờ phải có thật trên lịch (2024-13-45, 29/02/2023, 25:00 -> null).
 * Chuỗi không parse được -> null để nơi hiển thị fallback '—', KHÔNG hiện
 * chuỗi thô dạng máy; payload/logic (todayStr, scheduleOutDateOf, paradata)
 * không qua hàm này.
 */
interface MachineDateTime {
  y: number;
  mo: number;
  d: number;
  h?: number;
  mi?: number;
  sec?: number;
}

function machineDateTime(
  y: number,
  mo: number,
  d: number,
  h?: string,
  mi?: string,
  sec?: string,
): MachineDateTime | null {
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
    return null;
  }
  if (h === undefined) return { y, mo, d };
  const hh = Number(h);
  const mm = Number(mi);
  const ss = sec === undefined ? undefined : Number(sec);
  if (hh > 23 || mm > 59 || (ss !== undefined && ss > 59)) return null;
  return { y, mo, d, h: hh, mi: mm, sec: ss };
}

function parseMachineDateTime(value: string | null | undefined): MachineDateTime | null {
  if (!value) return null;
  const s = value.trim();
  if (!s) return null;
  // en-US có AM/PM: MM/dd/yyyy hh:mm[:ss] AM — dấu AM/PM làm hết mơ hồ dd/MM.
  let m = s.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*([AaPp])[Mm]$/,
  );
  if (m) {
    const h12 = Number(m[4]);
    if (h12 < 1 || h12 > 12) return null;
    const h = String((h12 % 12) + ((m[7] ?? '').toLowerCase() === 'p' ? 12 : 0));
    return machineDateTime(Number(m[3]), Number(m[1]), Number(m[2]), h, m[5], m[6]);
  }
  // vi-VN có SA/CH: dd/MM/yyyy hh:mm[:ss] SA|CH (thứ tự Việt giữ nguyên).
  m = s.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*(SA|CH)$/i,
  );
  if (m) {
    const h12 = Number(m[4]);
    if (h12 < 1 || h12 > 12) return null;
    const h = String((h12 % 12) + ((m[7] ?? '').toUpperCase() === 'CH' ? 12 : 0));
    return machineDateTime(Number(m[3]), Number(m[2]), Number(m[1]), h, m[5], m[6]);
  }
  // dd/MM/yyyy hoặc dd-MM-yyyy (đã là thứ tự Việt) kèm giờ tùy chọn.
  m = s.match(
    /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/,
  );
  if (m) return machineDateTime(Number(m[3]), Number(m[2]), Number(m[1]), m[4], m[5], m[6]);
  // yyyy-MM-dd / yyyy/MM/dd / yyyyMMdd kèm giờ + múi giờ tùy chọn.
  m = s.match(
    /^(\d{4})(?:[-/](\d{1,2})[-/](\d{1,2})|(\d{2})(\d{2}))(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/,
  );
  if (!m) {
    // Gọn máy yyyyMMddHHmm[ss] — chỉ nhận khi ngày/giờ có thật.
    const c = s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?$/);
    return c ? machineDateTime(Number(c[1]), Number(c[2]), Number(c[3]), c[4], c[5], c[6]) : null;
  }
  const parsed = machineDateTime(
    Number(m[1]),
    Number(m[2] ?? m[4]),
    Number(m[3] ?? m[5]),
    m[6],
    m[7],
    m[8],
  );
  if (!parsed || !m[9]) return parsed;
  // Có múi giờ rõ ràng thì quy về giờ địa phương như màn Tài khoản.
  const dt = new Date(s.replace(' ', 'T'));
  if (Number.isNaN(dt.getTime())) return null;
  return {
    y: dt.getFullYear(),
    mo: dt.getMonth() + 1,
    d: dt.getDate(),
    h: dt.getHours(),
    mi: dt.getMinutes(),
    sec: dt.getSeconds(),
  };
}

const pad2 = (n: number): string => String(n).padStart(2, '0');
/** Năm hiển thị luôn 4 chữ số (dot-1618: 0999 không thành "999"). */
const padYear = (y: number): string => String(y).padStart(4, '0');

/** Giờ hiển thị HH:mm từ giờ thuần (HH:mm[:ss]) hoặc datetime dạng máy; sai -> null. */
function machineTimeHm(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const s = value.trim();
  const t = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/);
  if (t) {
    return Number(t[1]) <= 23 && Number(t[2]) <= 59 && (t[3] === undefined || Number(t[3]) <= 59)
      ? `${pad2(Number(t[1]))}:${t[2]}`
      : null;
  }
  const parsed = parseMachineDateTime(s);
  return parsed && parsed.h !== undefined ? `${pad2(parsed.h)}:${pad2(parsed.mi ?? 0)}` : null;
}

/** Khung giờ trực của 1 dòng Y009 — như web `periodCell`: "Buổi (giờ – giờ)" hoặc "giờ – giờ" hoặc "—". */
export function scheduleTimeRange(row: Record<string, unknown>): string {
  const start = machineTimeHm(bookingFieldOf(row, 'PeriodStart'));
  const end = machineTimeHm(bookingFieldOf(row, 'PeriodEnd'));
  const desc = bookingFieldOf(row, 'PeriodDesc');
  const span = start && end ? `${start} – ${end}` : '—';
  return typeof desc === 'string' && desc.trim() ? `${desc.trim()} (${span})` : span;
}

/**
 * Ngày OutDate (yyyy-MM-dd) của 1 dòng Y009/Y021, null khi không đọc
 * được. dot-1600: regex tiền tố cũ nhận cả ngày giả (2024-13-45,
 * 2024-02-31), đuôi rác ("2024-10-12abc") và giờ giả (25:00) thành ngày
 * logic thật — nay khớp toàn chuỗi + kiểm lịch/giờ thật như
 * parseMachineDateTime dot-1414; datetime thật giữ nguyên phần ngày.
 */
export function scheduleOutDateOf(row: Record<string, unknown>): string | null {
  const v = bookingFieldOf(row, 'OutDate');
  if (typeof v !== 'string' || !v.trim()) return null;
  const m = v
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/);
  if (!m) return null;
  // dot-1609: độ lệch múi giờ giả (+99:99, +07:60) trước đây lọt regex
  // và bị bỏ qua nên ngày vẫn thành ngày logic thật -> null như giờ giả.
  const tz = m[7];
  if (tz && tz !== 'Z') {
    const digits = tz.slice(1).replace(':', '');
    if (Number(digits.slice(0, 2)) > 23 || Number(digits.slice(2, 4)) > 59) return null;
  }
  return machineDateTime(Number(m[1]), Number(m[2]), Number(m[3]), m[4], m[5], m[6])
    ? `${m[1]}-${m[2]}-${m[3]}`
    : null;
}

/**
 * Y009 — lịch trực bác sĩ (optype=1: phân trang phía server, sub_msg mang
 * Pagination). Mặc định từ ngày = hôm nay, đến ngày = hôm nay + 30 (như
 * web dot-34). 40004 -> {rows: [], pagination records 0} (rỗng thật).
 */
export async function getDoctorSchedule(
  organizeId: string,
  params: { fromDate?: string; toDate?: string; ks?: string; ysgh?: string; page?: number; rows?: number },
): Promise<{ rows: ScheduleRow[]; pagination: { page: number; rows: number; records: number } }> {
  const page = pageValueOf(params.page, 1);
  const rowsPerPage = pageValueOf(params.rows, 20);
  try {
    const { data, subMsg } = await callBookingESB(
      organizeId,
      'Y009',
      buildScheduleParadata(params),
      z.array(ScheduleRowSchema),
      '1',
    );
    return { rows: data, pagination: parseSchedulePagination(subMsg) ?? { page, rows: rowsPerPage, records: data.length } };
  } catch (e) {
    if (isSettNotFound(e)) {
      return { rows: [], pagination: { page, rows: rowsPerPage, records: 0 } };
    }
    throw e;
  }
}

/**
 * Y021 — bản ghi đặt lịch (mz_gh_book, chỉ-đọc). paradata: kh / ksrq /
 * jsrq / ks / ysgh / yyzt / bookId (đều tùy chọn; không ksrq+jsrq thì
 * mặc định OutDate từ 3 tháng trước đến 15 ngày tới — xem code gốc).
 * LƯU Ý: SQL lọc a.AppId='Sett' (AppId gửi) — đặt lịch qua kênh khác có
 * AppId khác sẽ không hiện ở đây (đúng thiết kế gốc của 8016). Y021
 * KHÔNG có filter mzh — tra theo kh (số thẻ) hoặc bookId. 40004 -> [].
 */
export async function getBookRecords(
  organizeId: string,
  params: { kh?: string; ksrq?: string; jsrq?: string; ks?: string; ysgh?: string; yyzt?: string; bookId?: string },
): Promise<BookRecordRow[]> {
  try {
    const { data } = await callBookingESB(
      organizeId,
      'Y021',
      buildBookRecordParadata(params),
      z.array(BookRecordRowSchema),
    );
    return data;
  } catch (e) {
    if (isSettNotFound(e)) {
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
  const orgId = requireOrganizeId(organizeId);
  const paradata: Record<string, unknown> = {};
  if (zyh && zyh.trim()) paradata.zyh = zyh.trim();
  try {
    return await postSett(
      '/api/PatientAnon/InHosPatientQuery',
      { AppId: 'Sett', OrganizeId: orgId, methodcode: 'InHosPatientQuery', paradata },
      z.array(InHosPatientRowSchema),
    );
  } catch (e) {
    if (isSettNotFound(e)) {
      return [];
    }
    throw e;
  }
}

/**
 * Lấy giá trị field của 1 dòng nội trú không phân biệt hoa/thường.
 * dot-1593: trim key như bookingFieldOf — " zybz "="3" phải là đã xuất
 * viện, không bị xếp nhầm đang nằm vì key lệch khoảng trắng.
 */
export function inHosFieldOf(row: Record<string, unknown>, name: string): unknown {
  const key = Object.keys(row).find((k) => k.trim().toLowerCase() === name.trim().toLowerCase());
  return key ? row[key] : undefined;
}

/** Mã trạng thái nội trú = đã xuất viện (đã probe live, zyh 01000). */
export const DISCHARGED_ZYBZ = '3';

/**
 * True khi dòng là BN đã xuất viện (zybz === "3", chuỗi hoặc số).
 * dot-1609: giá trị chuỗi khoảng trắng quanh (" 3 ") cũng là mã 3 —
 * key đã trim ở dot-1593 nhưng giá trị thì chưa, nên dòng bị xếp đang
 * nằm trong khi inHosStatusText hiện "Đang nằm (mã 3)" tự mâu thuẫn.
 * Chỉ trim, không chuẩn hoá số: "03"/"3.0"/object/bool vẫn không phải.
 */
export function isDischargedRow(row: Record<string, unknown>): boolean {
  const v = inHosFieldOf(row, 'zybz');
  return v === 3 || (typeof v === 'string' && v.trim() === DISCHARGED_ZYBZ);
}

/** Lọc danh sách nội trú chỉ giữ BN đã xuất viện (zybz=3), khử trùng. */
export function filterDischargedInHos(rows: InHosPatientRow[]): InHosPatientRow[] {
  return dedupeRows(rows).filter((r) => isDischargedRow(r as unknown as Record<string, unknown>));
}

// ---------------------------------------------------------------------------
// Sơ đồ giường mobile — dot-80 (tính năng #79, nghiên cứu đợt 8; bản
// mobile của #71/#49, mở rộng tab Nội trú #51): lọc theo khu (bqmc) +
// danh sách BN đang nằm. Lọc hoàn toàn client-side trên danh sách đã tải
// qua getInHosPatients — KHÔNG endpoint mới, KHÔNG đoán mã khoa (phiên
// đăng nhập CheckPwd không trả mã khoa; xem tab noi-tru.tsx).
// ---------------------------------------------------------------------------

/** Lọc danh sách nội trú chỉ giữ BN ĐANG NẰM (zybz khác "3"), khử trùng. */
export function filterInpatientInHos(rows: InHosPatientRow[]): InHosPatientRow[] {
  return dedupeRows(rows).filter((r) => !isDischargedRow(r as unknown as Record<string, unknown>));
}

/**
 * Tên khu (bqmc) của 1 dòng, đã trim; rỗng khi không có khu. dot-1600:
 * đọc qua inHosFieldOf như zybz (dot-1593) — key lệch hoa/thường/khoảng
 * trắng (" BQMC ") trước đây bị coi như không có khu nên mất chip lọc và
 * lọc khu loại nhầm dòng; giá trị object/bool/vô cực dưới key lệch (lọt
 * schema passthrough) -> rỗng fail-closed qua formatTextValue, không vỡ
 * `.trim()` như đọc thẳng row.bqmc.
 */
export function wardOf(row: InHosPatientRow): string {
  return formatTextValue(inHosFieldOf(row as unknown as Record<string, unknown>, 'bqmc'), '');
}

/**
 * Các khu (bqmc) DISTINCT có trong danh sách đã tải, xếp theo tiếng Việt;
 * khu rỗng/không có tên bị bỏ (không hiện chip rỗng). Demo chỉ có
 * "Khu 1 Khoa Noi" — danh sách này KHÔNG phải danh sách khoa của bệnh viện.
 */
export function distinctWards(rows: InHosPatientRow[]): string[] {
  const seen = new Set<string>();
  for (const r of rows) {
    const w = wardOf(r);
    if (w !== '') seen.add(w);
  }
  return [...seen].sort((a, b) => a.localeCompare(b, 'vi'));
}

/** Nhãn chip "Tất cả" — lọc khu tắt (hiện mọi khu có trong danh sách). */
export const ALL_WARDS = 'Tất cả';

/**
 * Lọc danh sách nội trú theo khu đã chọn. `ALL_WARDS` (hoặc rỗng) = giữ
 * toàn bộ; khu khác = chỉ giữ dòng có bqmc đúng tên khu đó.
 */
export function filterInHosByWard(rows: InHosPatientRow[], ward: string): InHosPatientRow[] {
  const w = ward.trim();
  if (w === '' || w === ALL_WARDS) return [...rows];
  return rows.filter((r) => wardOf(r) === w);
}

/**
 * Nhãn trạng thái hiển thị cho 1 dòng nội trú. Đã xuất viện thì ghi rõ
 * "(mã 3)" như web #45; đang nằm thì ghi rõ mã trạng thái (không đoán nghĩa
 * mã khác) — vd "Đang nằm (mã 1)".
 */
export function inHosStatusText(row: InHosPatientRow): string {
  if (isDischargedRow(row as unknown as Record<string, unknown>)) return 'Đã xuất viện (mã 3)';
  // dot-1585: zybz đọc không phân biệt hoa/thường (inHosFieldOf) nên key
  // lệch case (ZYBZ) lọt qua schema passthrough với object/bool/vô cực;
  // String() cũ hiện "[object Object]"/"true"/"Infinity" làm mã trạng
  // thái. Qua formatTextValue dot-1536 fail-closed: mã thật (kể cả 0,
  // "03", khoảng trắng quanh) giữ nguyên, còn lại chỉ "Đang nằm".
  const zybz = formatTextValue(inHosFieldOf(row as unknown as Record<string, unknown>, 'zybz'), '');
  return zybz !== '' ? `Đang nằm (mã ${zybz})` : 'Đang nằm';
}

/**
 * Ngày ra/vào viện -> "24/10/2024" (chỉ ngày) hoặc "16:28:56 16/10/2024"
 * (ngày + giờ). Sett.API trả ngày giờ địa phương KHÔNG kèm múi giờ; chuỗi
 * chỉ-ngày KHÔNG được parse thành Date rồi cộng giờ (sẽ sinh giờ 07:00
 * giả) — hiển thị đúng ngày, không thêm giờ (như web `formatDischargeDate`).
 */
export function formatInHosDate(value: string | null | undefined): string {
  const p = parseMachineDateTime(value);
  if (!p) return '—';
  const date = `${pad2(p.d)}/${pad2(p.mo)}/${padYear(p.y)}`;
  if (p.h === undefined) return date;
  const time =
    p.sec === undefined
      ? `${pad2(p.h)}:${pad2(p.mi ?? 0)}`
      : `${pad2(p.h)}:${pad2(p.mi ?? 0)}:${pad2(p.sec)}`;
  return `${time} ${date}`;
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
  /**
   * true khi kết quả không đáng tin để kết luận "không tìm thấy": cả 3 lần
   * gọi đều lỗi, hoặc có phần lỗi mà phần còn lại rỗng (dot-468 — lỗi một
   * phần không bị nuốt thành rỗng giả; 40004 rỗng thật không tính là lỗi).
   */
  allFailed: boolean;
  /** true khi có phần lỗi nhưng vẫn có dữ liệu thật để hiển thị kèm cảnh báo. */
  partialFailed: boolean;
}

/**
 * Khóa ổn định cho dedupeRows (dot-1609): JSON.stringify với replacer
 * mảng khóa cũ nuốt dòng KHÁC nhau thành trùng — vô cực/NaN thành null
 * như null thật, và key lồng nhau ngoài danh sách khóa cấp 1 bị bỏ nên
 * {q:{queno:1}} trùng {q:{queno:2}}. Khóa đệ quy sắp xếp key mọi cấp,
 * phân biệt vô cực/NaN/-0/null; key undefined coi như vắng mặt như JSON
 * cũ. Dòng là dữ liệu JSON từ API (không vòng lặp).
 */
function dedupeKeyOf(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number') return Object.is(v, -0) ? 'number:-0' : `number:${v}`;
  if (typeof v === 'string') return `string:${JSON.stringify(v)}`;
  if (typeof v === 'boolean' || typeof v === 'bigint') return `${typeof v}:${v}`;
  if (v instanceof Date) return `date:${v.getTime()}`;
  if (Array.isArray(v)) return `array:[${v.map(dedupeKeyOf).join(',')}]`;
  if (typeof v === 'object') {
    const rec = v as Record<string, unknown>;
    const parts = Object.keys(rec)
      .filter((k) => rec[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${dedupeKeyOf(rec[k])}`);
    return `object:{${parts.join(',')}}`;
  }
  return `${typeof v}:${String(v)}`;
}

/** Khử dòng trùng (cùng nội dung) — giữ thứ tự xuất hiện (như web `dedupeRows`). */
export function dedupeRows<T>(rows: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const r of rows) {
    const key = dedupeKeyOf(r);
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
  // dot-1600: mzh có khoảng trắng quanh (" 2410120860003 ") trước đây
  // gửi nguyên làm keyword pha 2 và không khớp mzh sạch của ca chờ nên
  // mất số chờ — trim như mọi mã tra cứu khác (mzh/presId/orderNo đã
  // trim ở getter); mzh toàn khoảng trắng không tra pha 2.
  const mzhs = [...new Set(records.map((r) => (r.mzh ?? '').trim()).filter((m) => m !== ''))];
  let waiting = parts[0].value;
  let phase2Ok = parts[0].ok;
  let phase2Failed = false;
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
    phase2Failed = extra.some((p) => !p.ok);
    waiting = dedupeRows([...waiting, ...extra.flatMap((p) => p.value)]);
  }
  const enriched = records.map((r) => {
    const rmzh = (r.mzh ?? '').trim();
    const q =
      rmzh === '' ? undefined : waiting.find((w) => (w.mzh ?? '').trim() === rmzh);
    return q !== undefined
      ? { ...r, queue: { queno: q.queno ?? null, ksmc: q.ksmc ?? null, ysxm: q.ysxm ?? null, ghsj: q.ghsj ?? null } }
      : { ...r };
  });
  const anyFailed = parts.some((p) => !p.ok) || phase2Failed;
  const hasData = enriched.length > 0 || waiting.length > 0;
  const allFailed =
    (parts.every((p) => !p.ok) && !phase2Ok) || (anyFailed && !hasData);
  return {
    records: enriched,
    waiting,
    allFailed,
    partialFailed: anyFailed && hasData && !allFailed,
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
        // dot-1600: queno vô cực (JSON -1e999 qua z.number) trước đây
        // xếp đầu hàng đợi dù hiển thị '—' — coi như thiếu số chờ, xếp
        // cuối như null; queno hữu hạn (kể cả 0) giữ nguyên thứ tự.
        const aq = a.queno !== null && a.queno !== undefined && Number.isFinite(a.queno) ? a.queno : null;
        const bq = b.queno !== null && b.queno !== undefined && Number.isFinite(b.queno) ? b.queno : null;
        if (aq === null) return bq === null ? 0 : 1;
        if (bq === null) return -1;
        return aq - bq;
      }),
    }))
    .sort((a, b) => b.count - a.count || a.ksmc.localeCompare(b.ksmc, 'vi'));
}

/**
 * Tiền VND vi-VN (ghf/zlf đã là số từ JSON, không qua culture parse).
 * dot-1585: vô cực -> '—' như formatMoneyVndFixed, không hiện "∞ ₫".
 */
export function formatMoneyVnd(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return `${v.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ₫`;
}

/**
 * Tiền VND từ field BookingESB có thể là chuỗi số (dot-1510): RegFee/
 * PayFee của Y021 khai schema union string|number và web-sett
 * `formatBookingMoney` đã format cả chuỗi số, nhưng thẻ lịch hẹn mobile
 * chỉ nhận number nên phí dạng chuỗi ("15000") hiện thành '—' dù dữ
 * liệu thật. Chuỗi số (kể cả khoảng trắng quanh) -> formatMoneyVnd như
 * số; rỗng/chữ/object/Infinity -> '—' fail-closed (không trả chuỗi thô
 * như web, đúng nguyên tắc dot-1473). Payload/logic không qua hàm này.
 * dot-1522: dùng chung cho RegFee lịch trực Y009 (cột "Phí khám" của
 * web-sett DoctorSchedule) — trước đây thẻ lịch trực mobile thiếu hẳn
 * cột này dù schema đã khai RegFee union string|number.
 */
export function formatMoneyVndValue(v: unknown): string {
  const n = decimalNumberOf(v);
  return n !== null && Number.isFinite(n) ? formatMoneyVnd(n) : '—';
}

/**
 * Số đếm từ field lịch trực Y009 có thể là chuỗi (dot-1516, residual
 * dot-1510): TotalNum/YYNum khai schema union string|number (gốc Sett
 * BookingService.GetSchedule select thẳng 2 cột này từ
 * mz_ghpb_schedule), nhưng thẻ lịch trực mobile render `?? '—'` nên
 * chuỗi rỗng/toàn khoảng trắng hiện trống sau nhãn. Số và chuỗi số
 * (kể cả khoảng trắng quanh, 0 thật) -> đếm vi-VN như web-sett
 * DoctorSchedule (formatStatementValue, số nguyên -> formatCountVi);
 * rỗng/chữ/object/Infinity -> '—' fail-closed, không trả chuỗi thô
 * (web còn trả String(v) cho chuỗi nên ô rỗng ở web vẫn trống — ngoài
 * phạm vi mobile). Nhãn chính trên thẻ nên hiện '—' như null, không
 * ẩn đoạn như PayFee/QueueNo (đoạn phụ tùy chọn). Payload/logic
 * không qua hàm này.
 */
export function formatCountValue(v: unknown): string {
  const n = decimalNumberOf(v) ?? NaN;
  return Number.isFinite(n)
    ? n.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
    : '—';
}

/**
 * Chữ hiển thị trên thẻ từ field chuỗi/số có thể rỗng (dot-1536,
 * residual dot-1522): thẻ hàng đợi render `field ?? '—'` cho field
 * RegistrationRow khai z.string().nullable().optional() (brxm/mzh/
 * ksmc/ysxm) nên chuỗi rỗng/toàn khoảng trắng lọt qua zod và hiện
 * trống sau nhãn (ysxm toàn khoảng trắng còn truthy -> "BS   ").
 * Chuỗi thật -> nguyên vẹn (cắt khoảng trắng quanh; mã như mzh giữ
 * số 0 đầu, không qua format số), số hữu hạn (kể cả 0 thật của
 * queno) -> chuỗi số; rỗng/khoảng trắng/object/mảng/bool/vô cực ->
 * fallback fail-closed ('—' mặc định, hoặc nhãn riêng như 'Chưa rõ
 * khoa'/'' để ẩn đoạn phụ). Chỉ dùng cho hiển thị, payload/logic
 * không qua hàm này. dot-1539 áp thêm màn benh-nhan (RecordCard/
 * WaitingRow), dot-1544 áp thêm màn noi-tru (InHosSummaryCard/
 * InpatientRow/DischargeRow), dot-1553 áp thêm màn thu-phi
 * (UnpaidRow/BillItemCard), dot-1559 áp thêm màn lich-truc
 * (ScheduleCard/BookRecordCard), dot-1565 áp thêm màn thuoc
 * (UsageRow/FormulationRow), dot-1567 áp màn index (yfmc/account)
 * + sao-ke (orderNo) — không còn `?? '—'` hiển thị, dot-1577 áp nốt
 * residual tai-khoan (account, fallback 'Chưa đăng nhập') + modules
 * (moduleId lạ/rỗng trong câu "không có mô-đun nào có mã …").
 */
export function formatTextValue(v: unknown, fallback = '—'): string {
  if (typeof v === 'string') return v.trim() !== '' ? v.trim() : fallback;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return fallback;
}

/** "2024-10-12T08:30:00" -> "08:30 12/10"; chỉ-ngày -> "12/10/2024"; không parse được -> '—'. */
export function formatQueueTime(ghsj: string | null | undefined): string {
  const p = parseMachineDateTime(ghsj);
  if (!p) return '—';
  return p.h === undefined
    ? `${pad2(p.d)}/${pad2(p.mo)}/${padYear(p.y)}`
    : `${pad2(p.h)}:${pad2(p.mi ?? 0)} ${pad2(p.d)}/${pad2(p.mo)}`;
}

/** "2024-10-12T08:30:00" -> "12/10/2024"; không parse được -> '—', không hiện chuỗi thô. */
export function formatDateVi(s: string | null | undefined): string {
  const p = parseMachineDateTime(s);
  return p ? `${pad2(p.d)}/${pad2(p.mo)}/${padYear(p.y)}` : '—';
}

// ---------------------------------------------------------------------------
// Sao kê viện phí — dot-50 (tính năng #53, nghiên cứu đợt 6 §3 #53; bản
// mobile của #9 trên web, đã wire ở web dot-13):
// POST api/OrderCenter/OrderQuery {AppId:"Sett", OrganizeId,
//   methodcode:"OrderQuery", paradata:{OrderNo?|CardNo?|VisitNo?}} — cần
//   1 trong 3 mã; POST api/OrderCenter/OrderDetailQuery {paradata:{OrderNo}}.
// Envelope Sett.API {code,msg,data,sub_code,sub_msg}: 10000 OK, 40004 =
// không có bản ghi (rỗng, không phải lỗi), 20000 = lỗi.
// Schema passthrough z.object({}).passthrough() vì OrderQuery trả
// select * order_info; chi tiết trả {mzList}/{zyList} (dot-1488 audit
// OrderService gốc). Demo 0 đơn hàng (probe các đợt trước: VisitNo/CardNo
// đều 40004) nên cột hiển thị vẫn động theo key thật, chỉ gắn nhãn Việt
// cho cột đã biết nghĩa (STATEMENT_LABELS), cột lạ giữ tên gốc.
// Ghi đơn / thanh toán (OrderCreate, PayOrder...) KHÔNG gọi — chờ quyết
// mở khóa ghi #1, chỉ tra cứu.
// ---------------------------------------------------------------------------

/** 1 dòng đơn hàng / 1 dòng chi tiết đơn — schema passthrough (select *). */
export const OrderRowSchema = z.object({}).passthrough();

export type OrderRow = z.infer<typeof OrderRowSchema>;

/** 1 dòng sao kê — alias của OrderRow, cùng kiểu với web itemized-statement.ts. */
export type StatementRow = Record<string, unknown>;

export interface OrderQueryParams {
  OrderNo?: string;
  CardNo?: string;
  VisitNo?: string;
}

/** Paradata OrderQuery: chỉ gửi mã đã nhập (trim), bỏ mã rỗng. */
export function buildOrderQueryParadata(params: OrderQueryParams): Record<string, string> {
  const paradata: Record<string, string> = {};
  if (params.OrderNo && params.OrderNo.trim()) paradata.OrderNo = params.OrderNo.trim();
  if (params.CardNo && params.CardNo.trim()) paradata.CardNo = params.CardNo.trim();
  if (params.VisitNo && params.VisitNo.trim()) paradata.VisitNo = params.VisitNo.trim();
  return paradata;
}

/**
 * Sao kê đơn hàng — POST api/OrderCenter/OrderQuery.
 * OrganizeId bắt buộc (lấy từ session CheckPwd); cần ít nhất 1 trong 3 mã
 * (OrderNo/CardNo/VisitNo) — thiếu thì ném lỗi rõ ràng, không gọi fetch.
 * 40004 -> [] (demo 0 đơn hàng: không có đơn khớp là kết quả đúng).
 */
export async function getOrderQuery(organizeId: string, params: OrderQueryParams): Promise<OrderRow[]> {
  const orgId = requireOrganizeId(organizeId);
  const paradata = buildOrderQueryParadata(params);
  if (Object.keys(paradata).length === 0) {
    throw new Error('Cần ít nhất một mã tra cứu: mã đơn, mã thẻ hoặc mã lần khám.');
  }
  try {
    return await postSett(
      '/api/OrderCenter/OrderQuery',
      { AppId: 'Sett', OrganizeId: orgId, methodcode: 'OrderQuery', paradata },
      z.array(OrderRowSchema),
    );
  } catch (e) {
    if (isSettNotFound(e)) {
      return [];
    }
    throw e;
  }
}

/**
 * Hình data chi tiết đơn THẬT của Sett.API (OrderService.OrderDetail,
 * dot-1488 audit payload): KHÔNG phải mảng thuần mà là object
 * {mzList:[...]} (đơn ngoại trú) hoặc {zyList:[...]} (đơn nội trú) —
 * đúng OrderDetailVO gốc. Trước đây schema ép z.array nên đơn thật nào
 * cũng lỗi "không đúng định dạng" (demo 0 đơn nên chưa lộ). Nhận cả
 * mảng thuần để tương thích fixture/backend cũ; object không có
 * mzList/zyList vẫn fail-closed như cũ, không coi là rỗng.
 */
// dot-2062: annotate output OrderRow[] de union transform khop Promise<OrderRow[]> (tsc mobile).
const OrderDetailDataSchema: z.ZodType<OrderRow[], z.ZodTypeDef, unknown> = z.union([
  z.array(OrderRowSchema),
  z
    .object({
      mzList: z.array(OrderRowSchema).optional(),
      zyList: z.array(OrderRowSchema).optional(),
    })
    .passthrough()
    // dot-2384: OrderService.OrderDetail trả anonymous type đúng MỘT
    // key ({mzList} hoặc {zyList}, list không bao giờ null, [] thật
    // khi đơn không có dòng chi tiết) — cả hai key là lệch spec,
    // fail-closed thay vì lặng lẽ bỏ zyList; không key nào cũng fail.
    .refine((d) => Array.isArray(d.mzList) !== Array.isArray(d.zyList))
    .transform((d) => d.mzList ?? d.zyList ?? []),
]);

/**
 * Chi tiết đơn hàng — POST api/OrderCenter/OrderDetailQuery.
 * OrganizeId + OrderNo bắt buộc. 40004 -> [].
 */
export async function getOrderDetailQuery(organizeId: string, orderNo: string): Promise<OrderRow[]> {
  const orgId = requireOrganizeId(organizeId);
  const no = orderNo?.trim() ?? '';
  if (no === '') {
    throw new Error('Thiếu mã đơn — cần mã đơn để tra chi tiết.');
  }
  try {
    return await postSett(
      '/api/OrderCenter/OrderDetailQuery',
      { AppId: 'Sett', OrganizeId: orgId, methodcode: 'OrderDetailQuery', paradata: { OrderNo: no } },
      OrderDetailDataSchema,
    );
  } catch (e) {
    if (isSettNotFound(e)) {
      return [];
    }
    throw e;
  }
}

/**
 * Helper thuần port từ web `itemized-statement.ts` (dot-13) — KHÔNG gán
 * đơn vị tiền cho field chưa biết là tiền; field ĐÃ biết là tiền thì màn
 * hình dùng formatMoneyVnd/formatMoneyVndFixed.
 */

/**
 * Số đơn hàng của 1 dòng (tìm key `OrderNo` không phân biệt hoa/thường;
 * dot-1593: key khoảng trắng quanh " OrderNo " cũng khớp như nhãn
 * statementLabel dot-1585, không còn hiện "Đơn —" kèm dòng Mã đơn thật).
 */
export function orderNoOf(row: StatementRow): string | null {
  const key = Object.keys(row).find((k) => k.trim().toLowerCase() === 'orderno');
  const v = key ? row[key] : undefined;
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

/**
 * Cột bảng = hợp các key Sett.API trả về (thứ tự xuất hiện), không đoán
 * trước. dot-1609: key lệch hoa/thường/khoảng trắng của cùng 1 cột
 * ("OrderNo" + " orderno ", "" + "  ") trước đây thành 2 dòng nhãn
 * trùng ("Mã đơn" ×2, "—" ×2) trên thẻ sao kê — khử trùng theo key đã
 * trim + hạ hoa/thường như orderNoOf/statementLabel, giữ key gốc đầu
 * tiên để nơi gọi tra giá trị row[key] như cũ.
 */
export function columnsOf(rows: StatementRow[]): string[] {
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const r of rows) {
    for (const k of Object.keys(r)) {
      const norm = k.trim().toLowerCase();
      if (!seen.has(norm)) {
        seen.add(norm);
        keys.push(k);
      }
    }
  }
  return keys;
}

/**
 * Nhãn tiếng Việt cho cột sao kê ĐÃ biết nghĩa (dot-1409, mở rộng dot-1488
 * theo payload THẬT của Sett.API): OrderQuery là `select * from order_info`
 * (cột theo OrderInfoEntity + insert/update OrderService: PayLsh/PayerId/
 * PayTime/PayWay/SettTradeNo/Memo/patid/CreatorCode/CreateTime/
 * LastModifierCode/LastModifyTime/OrganizeId/zt); OrderDetailQuery mzList
 * (OrderNo/mzh/cfh/cfje/cfmc=cflxmc/cflx/ksmc/ysmc/brxz/sfxmmc/sfxm/
 * cfxmmx=cfnm) và zyList (OrderNo/zyh/dlcode/dlmc/je) — nhãn lấy đúng
 * cách gọi đã dùng ở mobile/web-sett (mzh Số khám, zyh Số nội trú,
 * sfxmmc Tên hạng mục, dlmc Tên phân loại...). Cột chưa biết nghĩa
 * (Id, dzId, cột lạ) giữ nguyên tên gốc — schema động, đổi thành nhãn
 * chung sẽ mất thông tin để đối chiếu, không đoán nghĩa.
 */
const STATEMENT_LABELS: Record<string, string> = {
  orderno: 'Mã đơn',
  cardno: 'Mã thẻ',
  visitno: 'Mã lần khám',
  ordertype: 'Loại đơn',
  orderstu: 'Trạng thái',
  orderamt: 'Số tiền',
  payfee: 'Đã trả',
  paylsh: 'Số giao dịch thanh toán',
  payerid: 'Người thanh toán',
  paytime: 'Thời gian thanh toán',
  payway: 'Phương thức thanh toán',
  setttradeno: 'Số quyết toán nội bộ',
  memo: 'Ghi chú',
  organizeid: 'Mã cơ sở',
  patid: 'Mã bệnh nhân',
  creatorcode: 'Người tạo',
  createtime: 'Ngày tạo',
  lastmodifiercode: 'Người sửa đổi cuối',
  lastmodifytime: 'Thời gian sửa đổi cuối',
  zt: 'Trạng thái hiệu lực',
  orderdate: 'Ngày đơn',
  totalamount: 'Tổng tiền',
  quantity: 'Số lượng',
  qty: 'Số lượng',
  ispaid: 'Đã thanh toán',
  itemname: 'Tên hạng mục',
  price: 'Đơn giá',
  amount: 'Số tiền',
  mzh: 'Số khám',
  zyh: 'Số nội trú',
  cfh: 'Số đơn',
  cfje: 'Số tiền',
  cfmc: 'Loại đơn',
  cflx: 'Mã loại đơn',
  cflxmc: 'Loại đơn',
  brxz: 'Mã đối tượng',
  sfxm: 'Mã hạng mục',
  sfxmmc: 'Tên hạng mục',
  cfxmmx: 'Mã đơn thuốc',
  dlcode: 'Mã phân loại',
  dlmc: 'Tên phân loại',
  ksmc: 'Khoa',
  ysmc: 'Bác sĩ',
  yp: 'Mã thuốc',
  dw: 'Đơn vị',
  dj: 'Đơn giá',
  sl: 'Số lượng',
  je: 'Số tiền',
};

export function statementLabel(key: string): string {
  // dot-1585: cột động (columnsOf) có thể là key rỗng/toàn khoảng trắng
  // -> nhãn trống ": giá trị", hoặc key có khoảng trắng quanh
  // (" OrderNo ") trượt bảng nhãn (chỉ hạ hoa/thường) và hiện thô.
  // Trim trước khi tra; rỗng -> '—' fail-closed, cột lạ giữ tên đã trim.
  const k = key.trim();
  if (k === '') return '—';
  return STATEMENT_LABELS[k.toLowerCase()] ?? k;
}

/**
 * Giá trị 1 ô: số nguyên -> đếm vi-VN, số thập phân -> 2 chữ số, bool ->
 * Có/Không, chuỗi ngày/giờ dạng máy -> dd/MM/yyyy (kèm giờ nếu có) qua
 * helper ngày dot-1414 (formatInHosDate): nhận ISO kèm múi giờ/phần lẻ
 * giây (quy về giờ địa phương), ngày/giờ giả (2024-13-45, 25:00) -> '—'
 * thay vì format như thật/trả thô (dot-1469, residual dot-1414; regex
 * dot-1409 trước đây sót cả hai). Chỉ chuỗi dạng ngày CÓ dấu phân cách
 * mới qua helper — mã đơn (ORD-...), mã thuần số (thẻ/lần khám, kể cả
 * 8 số giống yyyyMMdd) và chữ thường giữ nguyên, payload tra cứu không đổi.
 * dot-1473: ô rỗng/toàn khoảng trắng -> '—' (trước đây hiện trống, residual
 * ghi ở dot-1469); giá trị object/mảng (cột lồng nhau trong schema động)
 * -> '—' thay vì chuỗi máy thô "[object Object]"/nối phẩy. Chuỗi thường
 * trả bản đã trim để không hiện khoảng trắng thừa quanh nhãn.
 * dot-1585: số vô cực (JSON 1e999 trong cột passthrough) -> '—', không
 * hiện "∞" (Number.isNaN cũ không chặn Infinity).
 */
export function formatStatementValue(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return '—';
    return Number.isInteger(v)
      ? v.toLocaleString('vi-VN', { maximumFractionDigits: 0 })
      : v.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  if (typeof v === 'string') {
    const s = v.trim();
    if (s === '') return '—';
    if (/^(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4})(?:[T ].*)?$/.test(s)) {
      return formatInHosDate(s);
    }
    return s;
  }
  // Object/mảng/hàm/symbol: không có nhãn hiển thị trung thực -> '—',
  // không đưa chuỗi máy thô ("[object Object]") ra UI.
  return '—';
}

/** Key React ổn định cho 1 dòng đơn: OrderNo thật, nếu không có thì theo vị trí. */
export function statementRowKey(row: StatementRow, index: number): string {
  return orderNoOf(row) ?? `dong-${index}`;
}

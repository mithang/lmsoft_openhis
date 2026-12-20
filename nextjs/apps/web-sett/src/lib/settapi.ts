import { z } from 'zod';
import { stripDeniedDynamicColumns } from './dynamic-columns';
import { settApiUrl } from './env';

/**
 * BFF client gọi Sett.API .NET THẬT (http://127.0.0.1:7002) — portal Sett.
 *
 * KHÁC BaseAPI: Sett.API KHÔNG có auth middleware (Program.cs: không
 * UseAuthentication/UseAuthorization, controller không có [Authorize]);
 * các route đều [IgnoreTokenDecrypt] theo comment gốc — KHÔNG yêu cầu JWT,
 * KHÔNG yêu cầu token. Đã probe live 2026-12-11 (xem ROUTE-INVENTORY.md §4):
 * - POST api/Patient/OutPatientRegistrationQuery {keyword, pagination}
 *   -> code 10000, 1 dòng thật (mzh 2410120860003, "A Binh", Khoa Noi).
 * - POST api/PatientAnon/OutpatRegRecord {OrganizeId, paradata:{kh:"10000"}}
 *   -> code 10000, 4 dòng thật (ghf/zlf tiền thật). LƯU Ý: OrganizeId là
 *   bắt buộc — không gửi thì 40004 "Không tìm thấy bản ghi liên quan"
 *   (đã đo trực tiếp); BFF lấy TopOrganizeId từ session CheckPwd.
 * - POST api/PatientAnon/InHosPatientQuery / InHosBillUnpaid,
 *   POST api/OrderCenter/OrderQuery: endpoint trả lời thật (40004 khi
 *   không có bản ghi khớp — đó là kết quả đúng, không phải lỗi kết nối).
 * - POST api/PatientAnon/PatientLisReport {paradata:{ywlx:"1", mzh:"2410120860003"}}
 *   -> code 40004 "Không tìm thấy báo cáo xét nghiệm" (probe 2026-12-12,
 *   cả mzh + kh ngoại trú và kh nội trú đều 40004 — demo KHÔNG có dòng nào
 *   trong Lis_Report_MZ/ZY; 0 dòng là kết quả đúng, BFF chuyển thành []).
 * - POST api/PatientAnon/PatientLisReportDetail {paradata:{sqdh:"NOPE", ywlx:"1"}}
 *   -> code 40004 "Không tìm thấy chi tiết báo cáo xét nghiệm"; thiếu
 *   sqdh/ywlx -> 40004 "Thông tin quan trọng(sqdh,ywlx) không được để trống".
 *   (ResponseBaseOld.Fail có code = ResultCode.FAIL = 40004 — xem
 *   BookingModels.cs:12; 40004 ở đây là "không có bản ghi", KHÔNG phải lỗi
 *   kết nối. BFF chuyển 40004 của 2 endpoint LIS thành danh sách rỗng + note,
 *   giống OrderQuery.)
 *
 * Envelope Sett.API: {code, msg, data, sub_code, sub_msg} — code 10000 = OK,
 * 40004 = không tìm thấy / thiếu tham số, 20000 = lỗi. LUÔN HTTP 200.
 *
 * CHỈ ĐỌC trong vòng này: 8 endpoint đọc đã mở (registration, reg-record,
 * in-hos-patients, in-hos-bill-unpaid, lis-report, lis-report-detail,
 * order-query, order-detail-query) — CẢ 8 ĐÃ WIRED (lis-report +
 * lis-report-detail wire ở vòng dot-6, 2026-12-12; probe thật đều 40004 vì
 * demo không có báo cáo xét nghiệm — BFF trả danh sách rỗng, không bịa dòng).
 * 5 endpoint GHI (OrderCreate, LockerApply, PayOrder, PayOutpOrder,
 * PayInHosOrder) + BookingESB (dispatch hỗn hợp
 * đọc/ghi theo methodcode) KHÔNG gọi live — ghi đơn/thanh toán tiền thật
 * cần quyết mở khóa ghi riêng (xem blocked.ts id sett-write / sett-booking).
 *
 * NGOẠI LỆ ĐÃ DUYỆT (user 2026-12-12 ~16:53 ICT: Y028/Y029/Y009 chỉ-đọc;
 * ~17:01 ICT: Y021 chỉ-đọc — xem booking-esb-probe-report.md): 4 methodcode
 * CHỈ ĐỌC của BookingESB đã wire ở cuối file (dot-34) — BFF chỉ hardcode
 * đúng 4 mã này, KHÔNG nhận methodcode từ client; KHÔNG gọi methodcode ghi
 * nào (Y022/Y023/Y024/Y004-optype-1) qua cùng cổng.
 */

export const SettApiCode = { OK: 10000, NOT_FOUND: 40004, ERROR: 20000 } as const;

// dot-2076 (mẫu dot-2073/2074/2075): inline nullable cũ ném vỡ cả
// danh sách/envelope vì 1 field sai kiểu, z.number() còn cho
// Infinity/NaN lọt thành số giả. Chỉ chuỗi thật (nguyên văn) + số
// hữu hạn mới thành chuỗi, chỉ số hữu hạn thật mới là số; bool/
// Infinity/NaN/object/mảng -> null (thiếu), null/thiếu giữ nguyên.
const optStr = z
  .unknown()
  .optional()
  .transform((v): string | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );
const optNum = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isFinite(v)
        ? v
        : null,
  );
const SettResponseSchema = z.object({
  // dot-1637: code 1e999 -> Infinity / lẻ qua z.number() thành
  // SettApiError code Infinity (route JSON code:null, message "mã
  // Infinity"); code gốc là số nguyên (10000/40004/20000) — sai dạng
  // fail-closed 20000 như parity dot-1621.
  code: z.number().int(),
  msg: optStr,
  data: z.unknown().nullable().optional(),
  sub_code: optStr,
  sub_msg: optStr,
});

export class SettApiError extends Error {
  constructor(
    public code: number,
    message: string,
    public subCode: string | null = null,
    public subMsg: string | null = null,
  ) {
    super(message);
    this.name = 'SettApiError';
  }
}

/**
 * dot-469: dựng message lỗi từ envelope mà không mất sub_msg/sub_code.
 * Backend Sett (ResponseBaseOld.Fail/Error) để chi tiết ở msg, sub_msg=''
 * và sub_code='SETT_FAIL'/'SETT_ERROR' hoặc mã riêng (vd
 * GATEWAY_PARAM_REQUIRED, PARITY_KEY_REQUIRED); các host khác trong họ
 * envelope này lại để chi tiết ở sub_msg. Ưu tiên sub_msg (trim) rồi msg
 * (trim — msg toàn khoảng trắng không được thành lỗi trống), và giữ mã
 * riêng trong message để chẩn đoán không bị nuốt ở BFF/UI.
 */
export function settErrorMessage(env: {
  code: number;
  msg?: string | null;
  sub_code?: string | null;
  sub_msg?: string | null;
}): string {
  const subMsg = typeof env.sub_msg === 'string' ? env.sub_msg.trim() : '';
  const msg = typeof env.msg === 'string' ? env.msg.trim() : '';
  const subCode = typeof env.sub_code === 'string' ? env.sub_code.trim() : '';
  const base = subMsg || msg || `Sett.API trả mã ${env.code}`;
  if (subCode && subCode !== 'SETT_FAIL' && subCode !== 'SETT_ERROR' && !base.includes(subCode)) {
    return `${base} [${subCode}]`;
  }
  return base;
}

/**
 * dot-469: chỉ 40004 "rỗng thật" (sub_code rỗng/SETT_FAIL mặc định của
 * ResponseBaseOld.Fail) mới được BFF chuyển thành danh sách rỗng.
 * 40004 kèm sub_code riêng (vd GATEWAY_PARAM_REQUIRED khi thiếu
 * OrganizeId ở cổng BookingESB) là lỗi cấu hình/tham số — chuyển thành
 * [] hay "không nợ" là thành công giả, phải nổi lên thành lỗi.
 */
export function isSettNotFound(e: unknown): e is SettApiError {
  if (!(e instanceof SettApiError) || e.code !== SettApiCode.NOT_FOUND) return false;
  const subCode = typeof e.subCode === 'string' ? e.subCode.trim() : '';
  return !subCode || subCode === 'SETT_FAIL';
}

// dot-2076: ZodType<T, ..., unknown> để T suy theo OUTPUT của schema
// transform (optStr/optNum) thay vì input unknown (mẫu cast dot-2075).
async function postSett<T>(path: string, body: unknown, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>): Promise<T> {
  const { data } = await postSettEnvelope(path, body, dataSchema);
  return data;
}

/**
 * POST Sett.API, trả cả `data` lẫn `sub_msg` của envelope — cần cho Y009
 * optype=1 (sub_msg mang Pagination JSON {page, rows, sidx, sord, records}).
 * postSett thường vẫn chỉ trả data (tương thích các BFF cũ).
 */
async function postSettEnvelope<T>(
  path: string,
  body: unknown,
  dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<{ data: T; subMsg: string | null }> {
  let res: Response;
  try {
    res = await fetch(`${settApiUrl()}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw new SettApiError(0, 'Không kết nối được Sett.API (mất kết nối hoặc quá thời gian chờ), vui lòng thử lại');
  }
  if (!res.ok) {
    // dot-469: HTTP lỗi vẫn có thể kèm envelope {msg, sub_code, sub_msg}
    // (proxy/host trung gian) — giữ chi tiết đó thay vì chỉ "HTTP <status>".
    const env = SettResponseSchema.safeParse(await res.json().catch(() => null));
    if (env.success && (env.data.msg?.trim() || env.data.sub_msg?.trim())) {
      throw new SettApiError(
        env.data.code !== SettApiCode.OK ? env.data.code : res.status,
        settErrorMessage(env.data),
        env.data.sub_code ?? null,
        env.data.sub_msg ?? null,
      );
    }
    throw new SettApiError(res.status, `Sett.API trả HTTP ${res.status} ở ${path}`);
  }
  // dot-1621: body không phải JSON / JSON null / envelope sai dạng /
  // data chứa entry null (schema dòng object) -> SettApiError trung thực,
  // không ném SyntaxError/ZodError thô lên BFF/UI.
  const env = SettResponseSchema.safeParse(await res.json().catch(() => null));
  if (!env.success) {
    throw new SettApiError(SettApiCode.ERROR, `Sett.API trả dữ liệu không hợp lệ ở ${path}`);
  }
  if (env.data.code !== SettApiCode.OK) {
    throw new SettApiError(env.data.code, settErrorMessage(env.data), env.data.sub_code ?? null, env.data.sub_msg ?? null);
  }
  const data = dataSchema.safeParse(env.data.data);
  if (!data.success) {
    throw new SettApiError(SettApiCode.ERROR, `Sett.API trả dữ liệu không hợp lệ ở ${path}`);
  }
  return { data: data.data, subMsg: env.data.sub_msg ?? null };
}

/** 1 dòng đăng ký chờ khám (đúng cột proc usp_interface_OutPatientRegistrationQuery trả về). */
export const RegistrationRowSchema = z
  .object({
    mzh: optStr,
    blh: optStr,
    brxm: optStr,
    ksmc: optStr,
    ysxm: optStr,
    ghsj: optStr,
    mjzbz: optStr,
    mjzbzValue: optStr,
    brxzmc: optStr,
    zjh: optStr,
    queno: optNum,
  })
  .passthrough();

const paginationCount = z.number().int().nonnegative().optional().catch(undefined);
export const RegistrationListSchema = z.object({
  list: z.array(RegistrationRowSchema),
  // dot-1651: pagination records/page/rows/total Infinity/âm/lẻ trước đây
  // qua z.number() rồi JSON thành null/tổng giả ở route; field hỏng bị bỏ
  // (consumer bffCount fallback theo list thật), list thật vẫn giữ.
  // dot-1770: `.strip()` allowlist 4 field đã khai thay `.passthrough()`
  // (consumer chỉ đọc records) — field lạ không lọt về browser. Dòng
  // registration ở trên vẫn passthrough theo lock dot-1345 (contact-identity).
  pagination: z
    .object({ page: paginationCount, rows: paginationCount, records: paginationCount, total: paginationCount })
    .strip()
    .nullable()
    .optional(),
});

/** Đăng ký chờ khám — POST api/Patient/OutPatientRegistrationQuery. */
export async function getOutPatientRegistration(keyword: string, page: number, rows: number) {
  // dot-1633: page/rows Infinity/lẻ không gửi pagination hỏng (null/lẻ)
  // xuống gốc — cùng chuẩn getBookingSchedule dot-1611; rows trần 50
  // như route registration/cashier (caller thật tối đa 50).
  const safePage = Number.isInteger(page) && page >= 1 ? page : 1;
  const safeRows = Number.isInteger(rows) && rows >= 1 ? Math.min(50, rows) : 10;
  // dot-1868: chuan hoa keyword tai bien lib nhu getSysUserPage
  // (baseapi) / buildChargeItemPageQuery (manage-api) — route
  // registration da trim va goc .NET PatientQueryService cung Trim
  // keyword truoc khi dung LIKE, nen day la lop phong thu nhat
  // quan, khong phai sua rong gia dang ton tai; gia tri that la
  // keyword runtime khong phai chuoi (so/object) khong con gui
  // JSON hong xuong model keyword:string cua goc.
  const kw = typeof keyword === 'string' ? keyword.trim() : '';
  return postSett(
    '/api/Patient/OutPatientRegistrationQuery',
    { keyword: kw, pagination: { rows: safeRows, page: safePage } },
    RegistrationListSchema,
  );
}

/**
 * Hồ sơ đăng ký theo thẻ/mã khám — POST api/PatientAnon/OutpatRegRecord (cần OrganizeId).
 * dot-1770: `.strip()` allowlist thay `.passthrough()`; dot-1786
 * fix-forward verify dot-1770/1778 FAIL: allowlist đúng 10 field —
 * 8 field cũ + `mjzbz`/`ghzt` mà visit-timeline đọc từ dòng reg-record
 * (fallback "Mã mjzbz"/nhãn thiếu/CSV, entry khai ghzt) từng bị strip
 * mất. Consumer còn lại: PatientLookup cột tường
 * minh, payment-object-groups/AdminOps/cashier-desk/OpsDashboard chỉ
 * subset mzh/ghf/zlf. Cột SQL chưa consumer tường minh
 * (ghnm/patid/ks/ys/ghly/ckf/gbf/xb/jsrq/ScheduId) + field lạ/nhạy cảm
 * vẫn strip, không lọt về browser qua BFF reg-record. mjzbz/ghzt loose
 * chuỗi|số hữu hạn + `.catch(undefined)` như InHos dot-1770: consumer
 * asString nhận cả số, field hỏng bỏ không vỡ cả danh sách.
 */
const looseRegRecordText = z
  .union([z.string(), z.number().finite()])
  .nullable()
  .optional()
  .catch(undefined);
export const RegRecordRowSchema = z
  .object({
    mzh: optStr,
    kh: optStr,
    xm: optStr,
    blh: optStr,
    ghf: optNum,
    zlf: optNum,
    ghrq: optStr,
    brxz: optStr,
    mjzbz: looseRegRecordText,
    ghzt: looseRegRecordText,
  })
  .strip();

export async function getOutpatRegRecord(organizeId: string, kh?: string, mzh?: string) {
  return postSett(
    '/api/PatientAnon/OutpatRegRecord',
    { AppId: 'Sett', OrganizeId: typeof organizeId === 'string' ? organizeId.trim() : '', methodcode: 'OutpatRegRecord', paradata: { kh: kh ?? '', mzh: mzh ?? '' } },
    z.array(RegRecordRowSchema),
  );
}

/**
 * Bệnh nhân nội trú — POST api/PatientAnon/InHosPatientQuery (kh/zjh/xm/zyh, cần OrganizeId).
 * dot-1770: `.strip()` allowlist thay `.passthrough()`, khai thêm đúng 5
 * field passthrough consumer trong repo đã đọc (discharge-list/in-hos-list/
 * in-hos-summary/shift-handover/Ops+AdminOps: cyrq/zybz/brxzmc/nl/xb) bên
 * cạnh 7 field cũ — hợp 12 field, field lạ không lọt về browser. 5 field
 * mới loose chuỗi|số hữu hạn + `.catch(undefined)` như paginationCount:
 * zybz số 3 thật vẫn qua (isDischarged nhận cả số), field hỏng bị bỏ thay
 * vì vỡ parse cả danh sách (trước passthrough consumer asString -> null).
 */
const loosePatientText = z
  .union([z.string(), z.number().finite()])
  .nullable()
  .optional()
  .catch(undefined);
export const InHosPatientRowSchema = z
  .object({
    zyh: optStr,
    xm: optStr,
    kh: optStr,
    bqmc: optStr,
    cw: optStr,
    ryrq: optStr,
    zyts: optNum,
    cyrq: loosePatientText,
    zybz: loosePatientText,
    brxzmc: loosePatientText,
    nl: loosePatientText,
    xb: loosePatientText,
  })
  .strip();

export async function getInHosPatientQuery(organizeId: string, params: { kh?: string; zjh?: string; xm?: string; zyh?: string }) {
  return postSett(
    '/api/PatientAnon/InHosPatientQuery',
    { AppId: 'Sett', OrganizeId: typeof organizeId === 'string' ? organizeId.trim() : '', methodcode: 'InHosPatientQuery', paradata: params },
    z.array(InHosPatientRowSchema),
  );
}

/** Hóa đơn nội trú chưa thanh toán — POST api/PatientAnon/InHosBillUnpaid. */
export async function getInHosBillUnpaid(organizeId: string, params: { kh?: string; zyh?: string; xm?: string }) {
  // dot-1345: endpoint nuôi bảng động (PatientLookup/InHosSummary + CSV) —
  // strip cột denylist khỏi payload BFF, consumer không đọc cột nào bị strip.
  return stripDeniedDynamicColumns(await postSett(
    '/api/PatientAnon/InHosBillUnpaid',
    { AppId: 'Sett', OrganizeId: typeof organizeId === 'string' ? organizeId.trim() : '', methodcode: 'InHosBillUnpaid', paradata: params },
    z.array(z.object({}).passthrough()),
  ));
}

/** Đơn hàng — POST api/OrderCenter/OrderQuery (cần 1 trong OrderNo/CardNo/VisitNo). */
export async function getOrderQuery(organizeId: string, params: { OrderNo?: string; CardNo?: string; VisitNo?: string }) {
  // dot-1345: select * order_info nuôi bảng động (PatientLookup/
  // ItemizedStatement + CSV) nên strip denylist ở payload.
  // dot-1353: bỏ ngoại lệ keep CardNo của dot-1345 — OrderSearch không còn
  // cột 'Số thẻ' tường minh, 2 consumer orders còn lại (PatientLookup/
  // ItemizedStatement) chỉ render cột động (denylist dot-1338 đã ẩn CardNo)
  // + orderNoOf cho chi tiết; cardNo chỉ còn là khóa tra cứu đầu vào.
  // Payload orders nay strip hết denied kể cả CardNo.
  return stripDeniedDynamicColumns(await postSett(
    '/api/OrderCenter/OrderQuery',
    { AppId: 'Sett', OrganizeId: typeof organizeId === 'string' ? organizeId.trim() : '', methodcode: 'OrderQuery', paradata: params },
    z.array(z.object({}).passthrough()),
  ));
}

/**
 * dot-1500 (residual dot-1488): hình data chi tiết đơn THẬT của Sett.API
 * (OrderService.OrderDetail) KHÔNG phải mảng thuần mà là object
 * {mzList:[...]} (đơn ngoại trú: OrderNo/mzh/cfh/cfje/cfmc/cflx/ksmc/
 * ysmc/brxz/sfxmmc/sfxm/cfxmmx) hoặc {zyList:[...]} (đơn nội trú:
 * OrderNo/zyh/dlcode/dlmc/je) — đúng OrderDetailVO gốc. Trước đây schema
 * ép z.array nên đơn thật nào cũng lỗi parse ở BFF (demo 0 đơn nên chưa
 * lộ; mobile đã sửa ở dot-1488, web-sett còn sót). Nhận cả mảng thuần để
 * tương thích fixture/backend cũ (test dot-1345); object không có
 * mzList/zyList (hoặc null/sai kiểu) vẫn fail-closed, không coi là rỗng.
 */
const OrderDetailDataSchema = z.union([
  z.array(z.object({}).passthrough()),
  z
    .object({
      mzList: z.array(z.object({}).passthrough()).optional(),
      zyList: z.array(z.object({}).passthrough()).optional(),
    })
    .passthrough()
    .refine((d) => Array.isArray(d.mzList) || Array.isArray(d.zyList))
    .transform((d) => d.mzList ?? d.zyList ?? []),
]);

/** Chi tiết đơn hàng — POST api/OrderCenter/OrderDetailQuery. */
export async function getOrderDetailQuery(organizeId: string, orderNo: string) {
  // dot-1345: bảng động PatientLookup/ItemizedStatement + CSV; consumer chỉ
  // đọc cột nghiệp vụ tường minh (OrderNo/mzh/zyh/dlcode/je...) — strip hết.
  // dot-1500: unwrap {mzList}/{zyList} ở schema trên, payload gửi giữ nguyên.
  return stripDeniedDynamicColumns(await postSett(
    '/api/OrderCenter/OrderDetailQuery',
    { AppId: 'Sett', OrganizeId: typeof organizeId === 'string' ? organizeId.trim() : '', methodcode: 'OrderDetailQuery', paradata: { OrderNo: orderNo } },
    OrderDetailDataSchema,
  ));
}

/**
 * Báo cáo xét nghiệm — POST api/PatientAnon/PatientLisReport.
 * Nguồn tham số (chỉ đọc):
 * ~/workspace/lmsoft_openhis/Newtouch.HIS.Sett/Newtouch.Sett.API/Services/PatientAnonService.cs
 * (PatientLisReport): ywlx "1" = ngoại trú (tra Lis_Report_MZ qua mzh -> ghnm
 * hoặc kh -> ghnm mới nhất), ywlx "2" = nội trú (Lis_Report_ZY qua zyh, hoặc
 * kh -> zyh mới nhất). Không có báo cáo khớp -> Fail 40004 "Không tìm thấy
 * báo cáo xét nghiệm" (postSett ném SettApiError 40004; BFF chuyển thành []).
 * KHÔNG đoán field dòng trả về: Sett.API trả `select *` từ Lis_Report_MZ/ZY
 * (cột thật chỉ biết khi có dòng — demo 0 dòng, probe 2026-12-12) nên schema
 * là passthrough; trang hiển thị đúng key/value Sett.API trả về.
 */
export const LisReportRowSchema = z.object({}).passthrough();
export type LisReportRow = z.infer<typeof LisReportRowSchema>;

export async function getPatientLisReport(
  organizeId: string,
  params: { ywlx: '1' | '2'; mzh?: string; kh?: string; zyh?: string },
) {
  // dot-1345: select * Lis_Report_* nuôi bảng động (LisReportSearch/
  // PatientLookup/InHosSummary + CSV); consumer chỉ cần sqdh để mở chi
  // tiết + cột nghiệp vụ — strip OrganizeId/sfzh/zjh/token... ở payload.
  return stripDeniedDynamicColumns(await postSett(
    '/api/PatientAnon/PatientLisReport',
    { AppId: 'Sett', OrganizeId: typeof organizeId === 'string' ? organizeId.trim() : '', methodcode: 'PatientLisReport', paradata: params },
    z.array(LisReportRowSchema),
  ));
}

/**
 * Chi tiết báo cáo xét nghiệm — POST api/PatientAnon/PatientLisReportDetail.
 * Nguồn (PatientLisReportDetail, cùng file): bắt buộc sqdh + ywlx (thiếu ->
 * Fail 40004 "Thông tin quan trọng(sqdh,ywlx) không được để trống"); ywlx "2"
 * đọc Lis_Report_ZY, còn lại Lis_Report_MZ, lọc sqdh + OrganizeId. Không có
 * dòng khớp -> Fail 40004 "Không tìm thấy chi tiết báo cáo xét nghiệm"
 * (BFF chuyển thành [] + note, giống LisReport).
 */
export const LisReportDetailRowSchema = z.object({}).passthrough();
export type LisReportDetailRow = z.infer<typeof LisReportDetailRowSchema>;

export async function getPatientLisReportDetail(organizeId: string, sqdh: string, ywlx: '1' | '2') {
  // dot-1345: như PatientLisReport — bảng động + CSV, strip ở payload.
  return stripDeniedDynamicColumns(await postSett(
    '/api/PatientAnon/PatientLisReportDetail',
    { AppId: 'Sett', OrganizeId: typeof organizeId === 'string' ? organizeId.trim() : '', methodcode: 'PatientLisReportDetail', paradata: { sqdh, ywlx } },
    z.array(LisReportDetailRowSchema),
  ));
}

// ---------------------------------------------------------------------------
// BookingESB — CHỈ 4 methodcode CHỈ ĐỌC đã duyệt (dot-34, user 2026-12-12):
// Y028 (đơn thuốc chưa thanh toán theo mzh), Y029 (chi tiết hạng mục đơn),
// Y009 (lịch trực bác sĩ), Y021 (bản ghi đặt lịch). ĐÃ PROBE LIVE (xem
// booking-esb-probe-report.md): Y029 có dữ liệu thật (PresId=100000 -> 1
// dòng, PresId=100001,100002 -> 6 dòng); Y028/Y009/Y021 endpoint chạy đúng
// nhưng demo TRỐNG THẬT (đơn thuốc toàn đã thu phí; lịch trực toàn 2024;
// mz_gh_book 0 dòng) — BFF chuyển 40004 thành danh sách rỗng + note.
// KHÔNG gọi methodcode ghi nào (Y022/Y023/Y024/Y004-optype-1) — BFF route
// chỉ hardcode đúng 4 mã dưới, KHÔNG nhận methodcode từ client.
// ---------------------------------------------------------------------------

/** Methodcode BookingESB chỉ-đọc đã duyệt — type-level chặn mã khác. */
export type BookingReadMethodcode = 'Y028' | 'Y029' | 'Y009' | 'Y021';

export const BookingRowSchema = z.object({}).passthrough();
export type BookingRow = z.infer<typeof BookingRowSchema>;

/**
 * Gọi BookingESB (POST api/OutpBook/BookingESB, không cần JWT — controller
 * [IgnoreTokenDecrypt], đã probe live). Trả {rows, subMsg} (subMsg cần cho
 * Y009 optype=1: Pagination JSON). optype=null thì không gửi key optype.
 */
export async function callBookingESB(
  organizeId: string,
  methodcode: BookingReadMethodcode,
  optype: string | null,
  paradata: Record<string, unknown>,
): Promise<{ rows: BookingRow[]; subMsg: string | null }> {
  const body: Record<string, unknown> = {
    AppId: 'Sett',
    OrganizeId: typeof organizeId === 'string' ? organizeId.trim() : '',
    methodcode,
    paradata,
  };
  if (optype !== null) body.optype = optype;
  const { data, subMsg } = await postSettEnvelope('/api/OutpBook/BookingESB', body, z.array(BookingRowSchema));
  return { rows: data, subMsg };
}

/** Y028 — đơn thuốc ngoại trú chưa thanh toán theo mzh (cfzt='0'). */
export async function getBillUnpaidByMzh(organizeId: string, mzh: string): Promise<BookingRow[]> {
  const { rows } = await callBookingESB(organizeId, 'Y028', null, { mzh });
  return rows;
}

/** Y029 — chi tiết hạng mục đơn thuốc theo danh sách cfnm (PresId, cách nhau bằng dấu phẩy) + mzh tùy chọn. */
export async function getBillItemDetail(
  organizeId: string,
  presId: string,
  mzh?: string,
): Promise<BookingRow[]> {
  const paradata: Record<string, unknown> = { PresId: presId };
  if (mzh) paradata.mzh = mzh;
  const { rows } = await callBookingESB(organizeId, 'Y029', null, paradata);
  return rows;
}

/** Y009 — lịch trực bác sĩ (optype=1: phân trang phía server, sub_msg mang Pagination). */
export async function getBookingSchedule(
  organizeId: string,
  params: { fromDate?: string; toDate?: string; ks?: string; ysgh?: string; page?: number; rows?: number },
): Promise<{ rows: BookingRow[]; pagination: { page: number; rows: number; records: number | null } }> {
  // dot-1611: page/rows Infinity/lẻ không gửi pagination hỏng xuống gốc.
  const page = params.page && Number.isInteger(params.page) && params.page >= 1 ? params.page : 1;
  const rowsPerPage = params.rows && Number.isInteger(params.rows) && params.rows >= 1 ? Math.min(100, params.rows) : 20; // dot-1633: trần 100, rows khổng lồ không kéo toàn bộ lịch trực
  const paradata: Record<string, unknown> = {
    pagination: JSON.stringify({ page, rows: rowsPerPage, sidx: '', sord: '' }),
  };
  if (params.fromDate) paradata.ksrq = params.fromDate;
  if (params.toDate) paradata.jsrq = params.toDate;
  if (params.ks) paradata.ks = params.ks;
  if (params.ysgh) paradata.ysgh = params.ysgh;
  const { rows, subMsg } = await callBookingESB(organizeId, 'Y009', '1', paradata);
  let records: number | null = null;
  if (subMsg) {
    try {
      const parsed = JSON.parse(subMsg) as { records?: unknown };
      if (typeof parsed.records === 'number' && Number.isInteger(parsed.records) && parsed.records >= 0) records = parsed.records;
    } catch {
      records = null;
    }
  }
  return { rows, pagination: { page, rows: rowsPerPage, records } };
}

/**
 * Y021 — bản ghi đặt lịch (mz_gh_book, chỉ-đọc). paradata: kh / ksrq /
 * jsrq / ks / ys(ysgh) / yyzt / bookId (đều tùy chọn; không ksrq+jsrq thì
 * mặc định OutDate từ 3 tháng trước đến 15 ngày tới — xem code gốc).
 * LƯU Ý: SQL lọc a.AppId='Sett' (AppId BFF gửi) — đặt lịch qua kênh khác
 * có AppId khác sẽ không hiện ở đây (đúng thiết kế gốc của 8016).
 */
export async function getBookRecord(
  organizeId: string,
  params: { kh?: string; ksrq?: string; jsrq?: string; ks?: string; ysgh?: string; yyzt?: string; bookId?: string },
): Promise<BookingRow[]> {
  const paradata: Record<string, unknown> = {};
  if (params.kh) paradata.kh = params.kh;
  if (params.ksrq) paradata.ksrq = params.ksrq;
  if (params.jsrq) paradata.jsrq = params.jsrq;
  if (params.ks) paradata.ks = params.ks;
  if (params.ysgh) paradata.ysgh = params.ysgh;
  if (params.yyzt) paradata.yyzt = params.yyzt;
  if (params.bookId) paradata.bookId = params.bookId;
  const { rows } = await callBookingESB(organizeId, 'Y021', null, paradata);
  return rows;
}

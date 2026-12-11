import { z } from 'zod';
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
 */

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

async function postSett<T>(path: string, body: unknown, dataSchema: z.ZodType<T>): Promise<T> {
  const res = await fetch(`${settApiUrl()}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new SettApiError(res.status, `Sett.API trả HTTP ${res.status} ở ${path}`);
  const json = (await res.json()) as unknown;
  const env = SettResponseSchema.parse(json);
  if (env.code !== SettApiCode.OK) {
    throw new SettApiError(env.code, env.msg || `Sett.API trả code ${env.code}`);
  }
  return dataSchema.parse(env.data);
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

export const RegistrationListSchema = z.object({
  list: z.array(RegistrationRowSchema),
  pagination: z
    .object({ page: z.number().optional(), rows: z.number().optional(), records: z.number().optional(), total: z.number().optional() })
    .passthrough()
    .nullable()
    .optional(),
});

/** Đăng ký chờ khám — POST api/Patient/OutPatientRegistrationQuery. */
export async function getOutPatientRegistration(keyword: string, page: number, rows: number) {
  return postSett(
    '/api/Patient/OutPatientRegistrationQuery',
    { keyword: keyword || '', pagination: { rows, page } },
    RegistrationListSchema,
  );
}

/** Hồ sơ đăng ký theo thẻ/mã khám — POST api/PatientAnon/OutpatRegRecord (cần OrganizeId). */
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

export async function getOutpatRegRecord(organizeId: string, kh?: string, mzh?: string) {
  return postSett(
    '/api/PatientAnon/OutpatRegRecord',
    { AppId: 'Sett', OrganizeId: organizeId, methodcode: 'OutpatRegRecord', paradata: { kh: kh ?? '', mzh: mzh ?? '' } },
    z.array(RegRecordRowSchema),
  );
}

/** Bệnh nhân nội trú — POST api/PatientAnon/InHosPatientQuery (kh/zjh/xm/zyh, cần OrganizeId). */
export const InHosPatientRowSchema = z
  .object({
    zyh: z.string().nullable().optional(),
    xm: z.string().nullable().optional(),
    kh: z.string().nullable().optional(),
    bqmc: z.string().nullable().optional(),
    cw: z.string().nullable().optional(),
    ryrq: z.string().nullable().optional(),
    zyts: z.number().nullable().optional(),
  })
  .passthrough();

export async function getInHosPatientQuery(organizeId: string, params: { kh?: string; zjh?: string; xm?: string; zyh?: string }) {
  return postSett(
    '/api/PatientAnon/InHosPatientQuery',
    { AppId: 'Sett', OrganizeId: organizeId, methodcode: 'InHosPatientQuery', paradata: params },
    z.array(InHosPatientRowSchema),
  );
}

/** Hóa đơn nội trú chưa thanh toán — POST api/PatientAnon/InHosBillUnpaid. */
export async function getInHosBillUnpaid(organizeId: string, params: { kh?: string; zyh?: string; xm?: string }) {
  return postSett(
    '/api/PatientAnon/InHosBillUnpaid',
    { AppId: 'Sett', OrganizeId: organizeId, methodcode: 'InHosBillUnpaid', paradata: params },
    z.array(z.object({}).passthrough()),
  );
}

/** Đơn hàng — POST api/OrderCenter/OrderQuery (cần 1 trong OrderNo/CardNo/VisitNo). */
export async function getOrderQuery(organizeId: string, params: { OrderNo?: string; CardNo?: string; VisitNo?: string }) {
  return postSett(
    '/api/OrderCenter/OrderQuery',
    { AppId: 'Sett', OrganizeId: organizeId, methodcode: 'OrderQuery', paradata: params },
    z.array(z.object({}).passthrough()),
  );
}

/** Chi tiết đơn hàng — POST api/OrderCenter/OrderDetailQuery. */
export async function getOrderDetailQuery(organizeId: string, orderNo: string) {
  return postSett(
    '/api/OrderCenter/OrderDetailQuery',
    { AppId: 'Sett', OrganizeId: organizeId, methodcode: 'OrderDetailQuery', paradata: { OrderNo: orderNo } },
    z.array(z.object({}).passthrough()),
  );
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
  return postSett(
    '/api/PatientAnon/PatientLisReport',
    { AppId: 'Sett', OrganizeId: organizeId, methodcode: 'PatientLisReport', paradata: params },
    z.array(LisReportRowSchema),
  );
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
  return postSett(
    '/api/PatientAnon/PatientLisReportDetail',
    { AppId: 'Sett', OrganizeId: organizeId, methodcode: 'PatientLisReportDetail', paradata: { sqdh, ywlx } },
    z.array(LisReportDetailRowSchema),
  );
}

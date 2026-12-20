/**
 * Envelope request/response của BaseAPI (.NET) — nguồn kiểm chứng:
 * - openhis-core/Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Interface/Request.cs
 * - .../RequestBase.cs, Result.cs (BusResult), ResponseBase.cs (ResponseResultCode)
 * - .../Pagination.cs (Pagination, OLPagination), PageResponse.cs (PageResponseRow)
 */
import { z } from 'zod';
import { nullableInt, nullableStr, optionalInt } from './guards.js';

/** Mã kết quả nghiệp vụ. SUCCESS=10000; FAIL khác 10000 (đủ enum ResponseBase.cs). */
export const ResponseResultCode = {
  Default: -1,
  SUCCESS: 10000,
  ERROR: 20000,
  INVALIDTOKEN: 40000,
  FAILOfAuth: 40001,
  FAILOfRequestRepeat: 40002,
  FAIL: 40004,
  FAILOfConfigInit: 400040,
  FAILOfPwdError: 400041,
  FAILOfEmpty: 410001,
  FAILOfExists: 410002,
} as const;
export type ResponseResultCode = (typeof ResponseResultCode)[keyof typeof ResponseResultCode];

/**
 * Envelope {code,msg,data} + sub_code/sub_msg của ResponseBaseOld (API.Common):
 * lỗi nghiệp vụ thường msg=null, chi tiết nằm ở sub_msg (vd Herp/OR/Sett.API).
 * Phải khai 2 trường này, không zod strip mất chi tiết lỗi (dot-493; app-level
 * dot-461/464 đã phải parse tay vì schema chung thiếu chúng).
 */
export const BusResultSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    // dot-2077: code là enum nguyên .NET (ResponseResultCode) và là
    // trường quyết định success/fail — giữ strict int (Infinity/NaN/
    // lẻ/chuỗi/object/mảng fail-closed ở api-client BAD_SCHEMA,
    // không bịa code); mã nguyên lạ vẫn qua để api-client xử lý
    // != 10000 như cũ. msg/sub_* chỉ là mô tả: sai kiểu -> null
    // (số hữu hạn thành chuỗi) thay vì ném vỡ cả envelope.
    code: z.number().int(),
    msg: nullableStr,
    sub_code: nullableStr,
    sub_msg: nullableStr,
    data: dataSchema.nullable().optional(),
  });
export type BusResult<T> = {
  code: number;
  msg?: string | null;
  sub_code?: string | null;
  sub_msg?: string | null;
  data?: T | null;
};

/** Request<T>: { AppId (bắt buộc), OrganizeId?, Timestamp "yyyy-MM-dd HH:mm:ss", Data } */
export const RequestEnvelopeSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    AppId: z.string().min(1),
    // dot-2077: OrganizeId mô tả/phạm vi, sai kiểu -> null; AppId +
    // Timestamp quyết định request nên giữ strict như cũ.
    OrganizeId: nullableStr,
    // ISO 8601 — System.Text.Json không parse được "yyyy-MM-dd HH:mm:ss"
    // dù comment C# trong RequestBase.cs ghi định dạng đó (đã verify live 2026-12-11).
    Timestamp: z.string().datetime(),
    Data: dataSchema.nullable().optional(),
  });
export type RequestEnvelope<T> = { AppId: string; OrganizeId?: string | null; Timestamp: string; Data?: T | null };

/** Timestamp cho envelope: ISO 8601 (vd "2026-12-11T13:30:00.000Z"). */
export function formatDotNetTimestamp(d = new Date()): string {
  return d.toISOString();
}

/** Pagination (.NET): rows mặc định 15, page mặc định 1; total được tính ở server. */
export const PaginationSchema = z.object({
  // dot-2077: mọi field đều nullable/optional trong .NET (int?/string?)
  // nên rác (Infinity/NaN/lẻ/âm/object/mảng/bool) -> null thay vì
  // ném vỡ; giá trị hợp lệ giữ nguyên, null/thiếu giữ nguyên.
  rows: nullableInt(1),
  page: nullableInt(1),
  sidx: nullableStr,
  sord: nullableStr,
  records: nullableInt(0),
  total: nullableInt(0),
});
export type Pagination = z.infer<typeof PaginationSchema>;

/** Phân trang offset/limit (OLPagination<T>). */
export const OLPaginationSchema = <T extends z.ZodTypeAny>(querySchema: T) =>
  z.object({
    order: nullableStr,
    sort: nullableStr,
    // offset/limit quyết định trang truy vấn và là field bắt buộc
    // khi dựng request ở các portal — giữ strict int (Infinity/NaN/
    // lẻ/âm/chuỗi fail-closed, không lặng lẽ truy vấn sai trang).
    offset: z.number().int().nonnegative(),
    limit: z.number().int().positive(),
    search: nullableStr,
    queryParams: querySchema.nullable().optional(),
    // total optional: rác -> undefined thay vì ném vỡ request.
    total: optionalInt(0),
  });
export type OLPagination<T> = {
  order?: string | null; sort?: string | null; offset: number; limit: number;
  search?: string | null; queryParams?: T | null; total?: number;
};

/** PageResponseRow<T>: { total, rows } — shape phân trang của API list. */
export type PageResponseRow<T> = { total: number; rows?: T | null };

/**
 * Shape jqGrid của web .NET: { rows, total, page, records }.
 * Nguồn: Pagination.cs (rows/page/records/total) + PageResponse.cs.
 * TODO (P1): đối chiếu lại 1 response grid thật trên portal (vd: SysUser grid)
 * để khẳng định tên trường `records`/`total` ở tầng web.
 */
export type JqGridPage<T> = { rows: T[]; total: number; page: number; records: number };
// dot-2077: total/page/records bắt buộc + quyết định phân trang nên
// giữ strict int (Infinity/NaN/lẻ/chuỗi/object fail-closed); không
// bịa tổng số/trang khi dữ liệu rác, chưa có consumer trong repo.
export const JqGridPageSchema = <T extends z.ZodTypeAny>(rowSchema: T) =>
  z.object({ rows: z.array(rowSchema), total: z.number().int().nonnegative(), page: z.number().int().positive(), records: z.number().int().nonnegative() });

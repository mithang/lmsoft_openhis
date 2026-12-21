/**
 * dot-2209 (partial-fix162): chuẩn hoá payload phí BHYT/quyết toán
 * fail-closed. Spec đối chiếu trực tiếp:
 * - .NET EMR.API EmrController.GetPatientInsuranceFee: resp.data LUÔN
 *   là PatInsuranceFeeDto từ MRHomePageDmnService.GetPatInsuranceFee
 *   (dto = FirstOrDefault() ?? new PatInsuranceFeeDto { zyh }, không
 *   bao giờ null/mảng/chuỗi).
 * - PatInsuranceFeeDto.settlements: List<PatSettlementDto> khởi tạo
 *   = new List<>() và service LUÔN gán dto.settlements =
 *   FindList<PatSettlementDto>(...zy_js...).ToList() — luôn là mảng
 *   dòng object, rỗng thật [] khi chưa quyết toán/không có hồ sơ
 *   nội trú Sett, không bao giờ null/thiếu/không phải mảng.
 * - Trường DTO: zyh/xm/kh/blh/brxz/brxzmc string (nullable);
 *   PatSettlementDto: jsnm long (không nullable), zyts int?,
 *   zje/zlfy/zffy/flzffy/jzfy/xjzf decimal?, zyh/brxz/xjzffs/fph/
 *   jszt/jsxz/CreatorCode string (nullable), jsksrq/jsjsrq/sfrq/
 *   CreateTime DateTime? (chuỗi JSON|null). Sai kiểu ở trường đã
 *   biết là payload lạ; trường thiếu/null (nullable) và trường phụ
 *   ngoài DTO giữ hợp lệ như cũ.
 * - BFF GET /api/emr/home?action=insurance-fee luôn trả
 *   { ok:true, data, count:1 } khi thành công (emrResultCount của
 *   object không rows = 1); lỗi là { ok:false, error }.
 * Trước đây BFF parse bằng row()/EmrRowSchema.nullable() (null/{}
 * lọt thành ok:true) và client `Array.isArray(data?.settlements)
 * ? ... : []`: payload lạ (thiếu/null settlements, data null) bị
 * nuốt thành "chưa có lần quyết toán nào (rỗng thật)" giả, dòng
 * quyết toán không phải object còn crash render. Nay payload sai
 * shape -> lỗi tường minh ở cả BFF (schema riêng) lẫn client,
 * rỗng thật [] giữ nguyên.
 */

export type PatientSettlementRow = Record<string, unknown>;
export type PatientInsuranceFeeData = Record<string, unknown> & {
  settlements: PatientSettlementRow[];
};

const MALFORMED = 'Dữ liệu phí BHYT/quyết toán trả về không đúng định dạng';

/** Trường string nullable của PatInsuranceFeeDto. */
const DTO_STRING_FIELDS = new Set(['zyh', 'xm', 'kh', 'blh', 'brxz', 'brxzmc']);
/** Trường string nullable của PatSettlementDto (khóa thường hoá). */
const SETTLEMENT_STRING_FIELDS = new Set([
  'zyh', 'brxz', 'xjzffs', 'fph', 'jszt', 'jsxz', 'creatorcode',
]);
/** Trường decimal? của PatSettlementDto (tiền quyết toán). */
const SETTLEMENT_MONEY_FIELDS = new Set([
  'zje', 'zlfy', 'zffy', 'flzffy', 'jzfy', 'xjzf',
]);
/** Trường DateTime? của PatSettlementDto (chuỗi JSON|null). */
const SETTLEMENT_DATE_FIELDS = new Set([
  'jsksrq', 'jsjsrq', 'sfrq', 'createtime',
]);

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isSettlementRow = (v: unknown): v is PatientSettlementRow =>
  isPlainObject(v) &&
  Object.entries(v).every(([k, val]) => {
    const key = k.toLowerCase();
    // jsnm long không nullable: có mặt thì phải số nguyên an toàn.
    if (key === 'jsnm') {
      return typeof val === 'number' && Number.isSafeInteger(val);
    }
    // zyts int? nullable.
    if (key === 'zyts') {
      return val === null || (typeof val === 'number' && Number.isSafeInteger(val));
    }
    if (SETTLEMENT_MONEY_FIELDS.has(key)) {
      return val === null || (typeof val === 'number' && Number.isFinite(val));
    }
    if (SETTLEMENT_STRING_FIELDS.has(key) || SETTLEMENT_DATE_FIELDS.has(key)) {
      return val === null || typeof val === 'string';
    }
    // Trường ngoài DTO (phụ/legacy) giữ nguyên, không hiển thị/ghi.
    return true;
  });

/** data GetPatientInsuranceFee đúng spec: DTO object + settlements mảng dòng. */
export function isPatientInsuranceFeeData(
  v: unknown,
): v is PatientInsuranceFeeData {
  if (!isPlainObject(v)) return false;
  // settlements bắt buộc có mặt và là mảng (rỗng thật [] giữ nguyên).
  if (!Array.isArray(v.settlements) || !v.settlements.every(isSettlementRow)) {
    return false;
  }
  return Object.entries(v).every(([k, val]) => {
    if (k === 'settlements') return true;
    if (DTO_STRING_FIELDS.has(k.toLowerCase())) {
      return val === null || typeof val === 'string';
    }
    return true;
  });
}

export type PatientInsuranceFeeResp =
  | { ok: true; data: PatientInsuranceFeeData }
  | { ok: false; error: string };

/** Envelope BFF {ok,data,count} -> DTO phí BHYT, hoặc lỗi tường minh. */
export function parsePatientInsuranceFeeResp(
  json: unknown,
): PatientInsuranceFeeResp {
  if (!isPlainObject(json)) return { ok: false, error: MALFORMED };
  if (json.ok === false) {
    return {
      ok: false,
      error: typeof json.error === 'string' && json.error.trim() ? json.error.trim() : 'không rõ',
    };
  }
  if (json.ok !== true || !isPatientInsuranceFeeData(json.data)) {
    return { ok: false, error: MALFORMED };
  }
  // Route luôn gửi count = 1 cho DTO object; thiếu/lệch = payload lạ.
  if (json.count !== 1) return { ok: false, error: MALFORMED };
  return { ok: true, data: json.data };
}

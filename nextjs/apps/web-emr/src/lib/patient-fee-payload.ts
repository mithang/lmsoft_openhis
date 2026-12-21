/**
 * dot-2211 (partial-fix164, verify204): chuẩn hoá payload phí bệnh
 * nhân fail-closed. Spec đối chiếu trực tiếp:
 * - .NET EMR.API EmrController.GetPatientFeeDetail: resp.data LUÔN
 *   là object ẩn danh { zyh, source, fee } — zyh = req.zyh (đã qua
 *   Require không trống), source chỉ 'sett-proc' hoặc
 *   'view-fallback' (nhánh catch proc), fee là object ẩn danh đủ
 *   30 khoản mục MainFeeInfo (FEE_ITEMS) lấy từ BasyVO (vo truyền
 *   vào new BasyVO() và domain trả chính vo đó, không bao giờ
 *   null/thiếu khoản).
 * - Mỗi khoản BasyVO là decimal? — JSON chỉ số hữu hạn hoặc null
 *   (null = khoản chưa có phí, giữ nguyên; toàn bộ null là rỗng
 *   thật). Chuỗi số/bool/mảng/object/Infinity không phải decimal?
 *   nên là payload lạ, không hiện '—' lặng như thiếu dữ liệu.
 * - BFF GET /api/emr/home?action=fee luôn trả
 *   { ok:true, data, count:1 } khi thành công (emrResultCount của
 *   object không rows = 1); lỗi là { ok:false, error }.
 * Trước đây BFF parse bằng row()/EmrRowSchema.nullable() (null/{}
 * lọt thành ok:true) và client `(res.data as Row) ?? null` +
 * `(data?.fee) ?? null`: payload lạ (data/fee null/thiếu/sai kiểu,
 * source lạ) bị nuốt thành "chưa có dữ liệu phí (rỗng thật)" giả
 * hoặc nhãn nguồn Sett giả. Nay payload sai shape -> lỗi tường
 * minh ở cả BFF (schema riêng) lẫn client, rỗng thật (fee đủ
 * khoản, toàn null) giữ nguyên.
 */

import { FEE_ITEMS } from './patient-fee';

export type PatientFeeSource = 'sett-proc' | 'view-fallback';
export type PatientFeeData = Record<string, unknown> & {
  zyh: string;
  source: PatientFeeSource;
  fee: Record<string, number | null>;
};

const MALFORMED = 'Dữ liệu phí bệnh nhân trả về không đúng định dạng';

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** fee đúng spec: đủ 30 khoản decimal? (số hữu hạn|null). */
const isPatientFee = (v: unknown): v is Record<string, number | null> =>
  isPlainObject(v) &&
  FEE_ITEMS.every(({ key }) =>
    Object.hasOwn(v, key) &&
    (v[key] === null ||
      (typeof v[key] === 'number' && Number.isFinite(v[key]))),
  );

/** data GetPatientFeeDetail đúng spec: {zyh, source, fee}. */
export function isPatientFeeData(v: unknown): v is PatientFeeData {
  if (!isPlainObject(v)) return false;
  // zyh echo req.zyh đã qua Require: chuỗi không trống, luôn có mặt.
  if (typeof v.zyh !== 'string' || v.zyh.trim() === '') return false;
  // source chỉ 2 giá trị controller gán; lạ/thiếu không suy nhãn giả.
  if (v.source !== 'sett-proc' && v.source !== 'view-fallback') return false;
  return isPatientFee(v.fee);
}

export type PatientFeeResp =
  | { ok: true; data: PatientFeeData }
  | { ok: false; error: string };

/** Envelope BFF {ok,data,count} -> dữ liệu phí, hoặc lỗi tường minh. */
export function parsePatientFeeResp(json: unknown): PatientFeeResp {
  if (!isPlainObject(json)) return { ok: false, error: MALFORMED };
  if (json.ok === false) {
    return {
      ok: false,
      error: typeof json.error === 'string' && json.error.trim() ? json.error.trim() : 'không rõ',
    };
  }
  if (json.ok !== true || !isPatientFeeData(json.data)) {
    return { ok: false, error: MALFORMED };
  }
  // Route luôn gửi count = 1 cho object {zyh,source,fee}; lệch = lạ.
  if (json.count !== 1) return { ok: false, error: MALFORMED };
  return { ok: true, data: json.data };
}

/**
 * dot-2156 (verify150 partial-fix110): chuẩn hoá envelope BFF bệnh án
 * fail-closed. Spec đối chiếu:
 * - .NET Manage MedicalBlController: MedicalCenterPatInfo /
 *   MedicalCenterDiaglist / MedicalCenterBlwsTree trả
 *   BusResult<List<...>>; MedicalHomeController.MedicalHomeRecord trả
 *   BusResult<MedicalHomeVO> (một object).
 * - BFF /api/benh-an/{patients,diag,tree,mau}: data luôn là mảng row
 *   (typedRows/filterTemplates, count=data.length); trang-bia: data là
 *   object trang bìa hoặc null thật khi chưa có trang bìa (40004).
 * Trước đây client set trần `Array.isArray(res?.data) ? res.data : []`:
 * payload lạ (object/chuỗi/số/null ở view danh sách, mảng/chuỗi/số ở
 * trang bìa) bị nuốt thành trắng/rỗng giả, PatientDetail còn báo
 * "không tìm thấy bệnh nhân" giả; row null/rác làm crash khi đọc field.
 * Nay payload sai shape -> lỗi tường minh; [] thật và null trang-bia
 * thật giữ nguyên hành vi cũ.
 */

export type EmrRecordKind = 'list' | 'record';

export interface EmrRecordResp {
  ok: true | false;
  error?: string;
  data?: Record<string, unknown>[] | Record<string, unknown> | null;
  count?: number;
  total?: number;
}

const MALFORMED = 'Dữ liệu bệnh án trả về không đúng định dạng';

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isCount = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0;

export function normalizeEmrRecordResp(json: unknown, kind: EmrRecordKind): EmrRecordResp {
  if (!isPlainObject(json)) return { ok: false, error: MALFORMED };
  if (json.ok === false) {
    return typeof json.error === 'string' && json.error.trim()
      ? { ok: false, error: json.error }
      : { ok: false };
  }
  if (json.ok !== true) return { ok: false, error: MALFORMED };
  if (
    ('count' in json && json.count !== undefined && !isCount(json.count)) ||
    ('total' in json && json.total !== undefined && !isCount(json.total))
  ) {
    return { ok: false, error: MALFORMED };
  }
  const base: EmrRecordResp = { ok: true };
  if (isCount(json.count)) base.count = json.count;
  if (isCount(json.total)) base.total = json.total;
  if (kind === 'list') {
    if (!Array.isArray(json.data) || !json.data.every(isPlainObject)) {
      return { ok: false, error: MALFORMED };
    }
    return { ...base, data: json.data };
  }
  // record (trang bìa): null thật = chưa có trang bìa; object phải có
  // ít nhất một trường, {} rỗng là payload lạ chứ không phải trang bìa.
  if (json.data === null) return { ...base, data: null };
  if (!isPlainObject(json.data) || Object.keys(json.data).length === 0) {
    return { ok: false, error: MALFORMED };
  }
  return { ...base, data: json.data };
}

/**
 * dot-2228 (partial-fix180): đóng residual 5 chỗ component
 * `Array.isArray(res?.data) ? res.data : []` (+ trang bìa
 * `res?.data && !Array.isArray(...) ? ... : null`). normalize ở
 * biên fetch (dot-2156) đã chặn payload lệch, nhưng fallback trần
 * ở component vẫn nuốt lặng nếu envelope ok:true sai shape lọt
 * qua đường khác — thành rỗng/trắng giả. Accessor fail-closed:
 * chưa tải (null) / ok:false -> []/null (State hiện loading/lỗi,
 * không phải rỗng giả); ok:true đúng shape -> nguyên dữ liệu
 * ([] thật, null trang-bìa thật, field nullable trong row giữ);
 * ok:true lệch shape -> ném lỗi tường minh như rowsOf EmrUi.
 */
export function emrRecordRows(res: EmrRecordResp | null): Record<string, unknown>[] {
  if (!res || res.ok !== true) return [];
  if (Array.isArray(res.data) && res.data.every(isPlainObject)) return res.data;
  throw new Error(MALFORMED);
}

export function emrRecordData(res: EmrRecordResp | null): Record<string, unknown> | null {
  if (!res || res.ok !== true) return null;
  if (res.data === null) return null;
  if (isPlainObject(res.data) && Object.keys(res.data).length > 0) return res.data;
  throw new Error(MALFORMED);
}

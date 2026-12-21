/**
 * dot-2204 (partial-fix157): chuẩn hoá payload lượng vào/ra điều dưỡng
 * fail-closed. Spec đối chiếu trực tiếp:
 * - .NET EMR.API EmrController.Clinical.GetSrlScl: resp.data LUÔN là
 *   object { srl: GetSrlScl(...), scl: GetScl(...) }, mỗi nhánh là
 *   IList<bl_hljl_srsclEntity> từ FindList -> SqlSugar ToList()
 *   (mảng, rỗng thật khi không có dòng; không bao giờ null/thiếu nhánh).
 * - bl_hljl_srsclEntity: mc/ml/dw/tj/ysxz đều là string (nullable),
 *   nên JSON chỉ có chuỗi hoặc null; số/bool/object/mảng ở các trường
 *   đoạn là payload lạ. Trường thiếu/null giữ hợp lệ (dòng legacy),
 *   formatSegments hiển thị phần rỗng như cũ.
 * Trước đây BFF parse bằng EmrRowSchema.nullable() (record tự do hoặc
 * null) và client `(j.data ?? {})` + nhánh `?? []`: payload lạ
 * (null/{}/thiếu nhánh/nhánh không phải mảng/dòng rác) bị nuốt thành
 * "Đã nạp 0 đoạn" + xoá trắng textarea — người dùng tưởng chưa có dữ
 * liệu rồi nhập đoạn mới và lưu đè batch thật (SaveSrlBatch/
 * SaveSclBatch thay cả batch theo zyh/rq/sj/bllx); nhánh là chuỗi còn
 * làm formatSegments crash vì không có .map. Nay payload sai shape ->
 * lỗi tường minh ở cả BFF (schema) lẫn client, textarea giữ nguyên.
 */

export type SrlSclKind = 'srl' | 'scl';
export type SrlSclRow = Record<string, unknown>;
export interface SrlSclData {
  srl: SrlSclRow[];
  scl: SrlSclRow[];
}

const MALFORMED = 'Dữ liệu lượng vào/ra trả về không đúng định dạng';
const SEGMENT_FIELDS = new Set(['mc', 'ml', 'dw', 'tj', 'ysxz']);

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isSrlSclRow = (v: unknown): v is SrlSclRow =>
  isPlainObject(v) &&
  Object.entries(v).every(
    ([k, val]) =>
      !SEGMENT_FIELDS.has(k.toLowerCase()) || val === null || typeof val === 'string',
  );

const isSrlSclBranch = (v: unknown): v is SrlSclRow[] =>
  Array.isArray(v) && v.every(isSrlSclRow);

/** data GetSrlScl đúng spec: object có cả srl+scl, mỗi nhánh mảng dòng. */
export function isSrlSclData(v: unknown): v is SrlSclData {
  return isPlainObject(v) && isSrlSclBranch(v.srl) && isSrlSclBranch(v.scl);
}

export type SrlSclResp =
  | { ok: true; rows: SrlSclRow[] }
  | { ok: false; error: string };

/** Envelope BFF {ok,data} -> dòng của nhánh kind, hoặc lỗi tường minh. */
export function parseSrlSclResp(json: unknown, kind: SrlSclKind): SrlSclResp {
  if (!isPlainObject(json)) return { ok: false, error: MALFORMED };
  if (json.ok === false) {
    return {
      ok: false,
      error: typeof json.error === 'string' && json.error.trim() ? json.error.trim() : 'không rõ',
    };
  }
  if (json.ok !== true || !isSrlSclData(json.data)) {
    return { ok: false, error: MALFORMED };
  }
  return { ok: true, rows: kind === 'scl' ? json.data.scl : json.data.srl };
}

/**
 * dot-2206 (partial-fix159): chuẩn hoá payload cấu hình hệ thống EMR
 * fail-closed. Spec đối chiếu trực tiếp:
 * - .NET EMR.API DefaultController.SysConfigList: resp.data LUÔN là
 *   q...Take(100).ToList() — List<SysConfigEntity>, rỗng thật [] khi
 *   không khớp keyword, không bao giờ null/object/chuỗi.
 * - SysConfigEntity (12 cột Sys_Config): Id/OrganizeId/Code/Name/
 *   Value/Memo/CreatorCode/LastModifierCode/zt là string (nullable),
 *   CreateTime DateTime (chuỗi JSON, không null), LastModifyTime
 *   DateTime? (chuỗi|null), px int? (số nguyên|null). Số/bool/object/
 *   mảng ở trường chuỗi, px thập phân/chuỗi, CreateTime null đều là
 *   payload lạ. Trường thiếu/null (nullable) giữ hợp lệ như cũ.
 * - BFF GET /api/cau-hinh luôn trả { ok:true, data, count:data.length }
 *   khi thành công; lỗi là { ok:false, error } kèm HTTP lỗi.
 * Trước đây BFF parse bằng rows()/EmrRowsSchema (pagedRows lọc lặng
 * dòng không phải object) và client `json.data ?? []`: payload lạ
 * (thiếu data/null/dòng rác bị lọc) bị nuốt thành "Tổng số dòng: 0 /
 * Không có dòng cấu hình nào khớp" giả, data không phải mảng còn
 * crash rows.map; catch còn setRows([]) hiện rỗng giả cạnh banner
 * lỗi. Nay payload sai shape -> lỗi tường minh ở cả BFF (schema
 * riêng) lẫn client, không hiện bảng rỗng giả.
 */

export type SysConfigRow = Record<string, unknown>;

const MALFORMED = 'Dữ liệu cấu hình hệ thống trả về không đúng định dạng';

/** Trường string nullable của SysConfigEntity (khóa thường hoá). */
const STRING_FIELDS = new Set([
  'id', 'organizeid', 'code', 'name', 'value', 'memo',
  'creatorcode', 'lastmodifiercode', 'zt',
]);
/** Trường ngày: CreateTime không nullable, LastModifyTime nullable. */
const DATE_FIELDS = new Map<string, boolean>([
  ['createtime', false],
  ['lastmodifytime', true],
]);

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isSysConfigRow = (v: unknown): v is SysConfigRow =>
  isPlainObject(v) &&
  Object.entries(v).every(([k, val]) => {
    const key = k.toLowerCase();
    if (STRING_FIELDS.has(key)) return val === null || typeof val === 'string';
    if (DATE_FIELDS.has(key)) {
      return typeof val === 'string' || (val === null && DATE_FIELDS.get(key) === true);
    }
    if (key === 'px') {
      return val === null || (typeof val === 'number' && Number.isSafeInteger(val));
    }
    // Trường ngoài entity (phụ/legacy) giữ nguyên, không hiển thị/ghi.
    return true;
  });

/** data SysConfigList đúng spec: mảng dòng entity (rỗng thật []). */
export function isSysConfigRows(v: unknown): v is SysConfigRow[] {
  return Array.isArray(v) && v.every(isSysConfigRow);
}

export type SysConfigResp =
  | { ok: true; rows: SysConfigRow[] }
  | { ok: false; error: string };

/** Envelope BFF {ok,data,count} -> dòng cấu hình, hoặc lỗi tường minh. */
export function parseSysConfigResp(json: unknown): SysConfigResp {
  if (!isPlainObject(json)) return { ok: false, error: MALFORMED };
  if (json.ok === false) {
    return {
      ok: false,
      error: typeof json.error === 'string' && json.error.trim() ? json.error.trim() : 'không rõ',
    };
  }
  if (json.ok !== true || !isSysConfigRows(json.data)) {
    return { ok: false, error: MALFORMED };
  }
  // Route luôn gửi count = data.length; thiếu/lệch = payload bị cắt/lạ.
  if (
    typeof json.count !== 'number' ||
    !Number.isSafeInteger(json.count) ||
    json.count !== json.data.length
  ) {
    return { ok: false, error: MALFORMED };
  }
  return { ok: true, rows: json.data };
}

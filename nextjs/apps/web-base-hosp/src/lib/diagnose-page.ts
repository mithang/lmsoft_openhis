/**
 * dot-2184 partial-fix137 (verify177): kiểm payload BFF
 * GET /api/danh-muc/chan-doan phía client, fail-closed.
 *
 * Spec chứng minh trực tiếp trong web-base-hosp:
 * - route.ts trả `{ ok: true, ...paginateDiagnose(filtered, page, pageSize) }`
 *   (lỗi: `{ ok: false, error }`); QuerySchema page nguyên >=1,
 *   pageSize nguyên 1..100.
 * - paginateDiagnose (lib/manage-api.ts): `total = rows.length`,
 *   `data = rows.slice((page-1)*pageSize, start+pageSize)`,
 *   `count = data.length` — nên data.length bị xác định duy nhất bởi
 *   (total, page, pageSize); rỗng thật total=0/count=0/data=[] và trang
 *   vượt cuối data=[]/count=0/total>0 đều hợp lệ.
 * - Dòng qua HisDiagnoseSchema (object passthrough; ZDDM/ZDMC/ZDDM_ICD10
 *   qua optStr: chuỗi/số hữu hạn -> chuỗi, sai kiểu -> null, thiếu giữ
 *   undefined) nên mỗi dòng BFF trả là object, 3 field đó chỉ
 *   string | null | undefined. Upstream .NET LISController
 *   HisDiagnoseQuery trả BusResult<List<HisDiagnoseEntity>>.
 *
 * Trước đây DiagnoseLookup (dot-2107) lọc lặng dòng không phải object,
 * lùi total/count hỏng về số dòng còn lại, Math.max nâng total nhỏ hơn
 * số dòng và kẹp count — payload lệch spec thành tổng giả/rỗng giả.
 * Nay lệch bất kỳ invariant nào -> null để component báo lỗi tường
 * minh, không sửa số.
 */
export type DiagnoseRow = {
  ZDDM?: string | null;
  ZDMC?: string | null;
  ZDDM_ICD10?: string | null;
};
export type DiagnosePage = { data: DiagnoseRow[]; total: number; count: number };

const ROW_FIELDS = ['ZDDM', 'ZDMC', 'ZDDM_ICD10'] as const;

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

export function diagnosePageState(
  json: unknown,
  page: number,
  pageSize: number,
): DiagnosePage | null {
  if (!isCount(page) || page < 1) return null;
  if (!isCount(pageSize) || pageSize < 1 || pageSize > 100) return null;
  if (!isRecord(json) || json.ok !== true) return null;
  const { data, total, count } = json;
  if (!Array.isArray(data) || !isCount(total) || !isCount(count)) return null;
  if (count !== data.length) return null;
  // data.length duy nhất theo slice của paginateDiagnose.
  const start = (page - 1) * pageSize;
  const expected = total <= start ? 0 : Math.min(pageSize, total - start);
  if (data.length !== expected) return null;
  for (const row of data) {
    if (!isRecord(row)) return null;
    for (const f of ROW_FIELDS) {
      const v = row[f];
      if (v !== undefined && v !== null && typeof v !== 'string') return null;
    }
  }
  return { data: data as DiagnoseRow[], total, count };
}

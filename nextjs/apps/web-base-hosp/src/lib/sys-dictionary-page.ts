/**
 * dot-2186 partial-fix139 (verify179): kiểm payload BFF
 * GET /api/tu-dien phía client, fail-closed.
 *
 * Spec chứng minh trực tiếp trong web-base-hosp:
 * - route.ts trả `{ ok: true, data, total, count, page, pageSize,
 *   totalPages, typeCount, itemCount, source }` (lỗi:
 *   `{ ok: false, error }`); có `type` còn thêm `found` + `type` echo.
 *   DictionaryQuerySchema: page nguyên 1..100000, pageSize nguyên
 *   1..100, type/keyword tối đa 100 ký tự.
 * - paginateRows (lib/sys-dictionary.ts): `total = rows.length`,
 *   `data = rows.slice((page-1)*pageSize, start+pageSize)`,
 *   `count = data.length`, `totalPages = max(1, ceil(total/pageSize))`
 *   — data.length bị xác định duy nhất bởi (total, page, pageSize);
 *   rỗng thật total=0/count=0/data=[]/totalPages=1 và trang vượt cuối
 *   data=[]/count=0/total>0 đều hợp lệ.
 * - Không `type`: data = groupSummaries(filterGroups(...)) nên mỗi
 *   dòng là {type, itemCount}, type chuỗi trim khác rỗng
 *   (normalizeGroups), itemCount = items.length (safe-integer >=0);
 *   total là tập con của typeCount, tổng itemCount của trang không
 *   vượt itemCount toàn từ điển (summarizeGroups đếm trước khi lọc).
 * - Có `type`: data là mục của đúng loại đó (found:false → items=[]
 *   nên total=0); mỗi mục qua SysItemDetailSchema (catalog.ts):
 *   name optStr → string|null|undefined, code looseCode →
 *   string|số hữu hạn|null|undefined, zt looseStr →
 *   string|số hữu hạn|boolean|null|undefined (passthrough field lạ).
 *   Upstream .NET HIS.BaseAPI SystemController.GetItemDetailsListAsync
 *   trả BusResult<List<SysItemExtendVO>> {Type, Items:[{Name,Code,zt}]}.
 *
 * Trước đây SysDictionary (dot-2107) lọc lặng dòng rác/không phải
 * object, lùi total hỏng về số dòng còn lại, Math.max nâng total nhỏ
 * hơn số dòng, suy lại totalPages và ẩn typeCount/itemCount hỏng —
 * payload lệch spec thành tổng giả/rỗng giả. Nay lệch bất kỳ
 * invariant nào -> null để component báo lỗi tường minh, không sửa số.
 */
export interface SysDictionaryGroupSummary {
  type: string;
  itemCount: number;
}

export interface SysDictionaryItem {
  name?: string | null;
  code?: string | number | null;
  zt?: string | number | boolean | null;
}

export interface SysDictionaryPage {
  rows: Array<SysDictionaryGroupSummary | SysDictionaryItem>;
  total: number;
  count: number;
  totalPages: number;
  typeCount: number;
  itemCount: number;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function sysDictionaryPageState(
  json: unknown,
  page: number,
  pageSize: number,
  selectedType: string | null,
): SysDictionaryPage | null {
  if (!isCount(page) || page < 1 || page > 100000) return null;
  if (!isCount(pageSize) || pageSize < 1 || pageSize > 100) return null;
  if (selectedType !== null && (typeof selectedType !== 'string' || selectedType === '')) {
    return null;
  }
  if (!isRecord(json) || json.ok !== true) return null;
  const { data, total, count, totalPages, typeCount, itemCount } = json;
  if (!Array.isArray(data)) return null;
  if (!isCount(total) || !isCount(count) || !isCount(totalPages) || totalPages < 1) return null;
  if (!isCount(typeCount) || !isCount(itemCount)) return null;
  // BFF echo đúng page/pageSize của query đã validate.
  if (json.page !== page || json.pageSize !== pageSize) return null;
  if (count !== data.length) return null;
  if (totalPages !== Math.max(1, Math.ceil(total / pageSize))) return null;
  // data.length duy nhất theo slice của paginateRows.
  const start = (page - 1) * pageSize;
  const expected = total <= start ? 0 : Math.min(pageSize, total - start);
  if (data.length !== expected) return null;

  if (selectedType === null) {
    // Danh sách loại: tập con đã lọc của toàn bộ loại.
    if (total > typeCount) return null;
    let pageItemSum = 0;
    for (const row of data) {
      if (!isRecord(row)) return null;
      if (typeof row.type !== 'string' || row.type.trim() === '') return null;
      if (!isCount(row.itemCount)) return null;
      pageItemSum += row.itemCount;
      if (pageItemSum > itemCount) return null;
    }
  } else {
    // Mục của 1 loại: BFF echo type + found; không thấy loại -> rỗng thật.
    if (json.type !== selectedType || typeof json.found !== 'boolean') return null;
    if (json.found === false && total !== 0) return null;
    if (json.found === true && (typeCount < 1 || total > itemCount)) return null;
    for (const row of data) {
      if (!isRecord(row)) return null;
      const { name, code, zt } = row;
      if (name !== undefined && name !== null && typeof name !== 'string') return null;
      if (
        code !== undefined &&
        code !== null &&
        typeof code !== 'string' &&
        !isFiniteNumber(code)
      ) {
        return null;
      }
      if (
        zt !== undefined &&
        zt !== null &&
        typeof zt !== 'string' &&
        typeof zt !== 'boolean' &&
        !isFiniteNumber(zt)
      ) {
        return null;
      }
    }
  }

  return {
    rows: data as Array<SysDictionaryGroupSummary | SysDictionaryItem>,
    total,
    count,
    totalPages,
    typeCount,
    itemCount,
  };
}

/**
 * dot-2492 review vòng 65 slice 1 (Combination A021
 * CatalogComparison/A029 Index/A033 materialIndex/A034
 * projectIndex): 7 action đọc đối mã BHYT chỉ đọc. Đối chiếu
 * CombinationController gốc (Getypxxlist/GetMldzxxlist/
 * Getclxxlist/Getxmxxlist nhận pagination+keyword+type;
 * GetYpypxxlist/GetYbclxxlist/GetYbxmxxlist nhận
 * ypmc/py/gjybdm/pzwh/dataSource) + SysMedicineDmnService gốc
 * (lưới hệ thống chỉ xét type yd/wd, còn lại như qb; đối chiếu
 * danh mục switch type 101/102/201/301, ngoài ra sql=""; lưới
 * BHYT switch dataSource "1"/"2", ngoài ra sql="") + HOSP.API
 * BaseController.Sys2 (P(r,"type")/Keyword(r)/P(r,"dataSource")
 * ..., Page rows clamp 500). Builder UI combination-config luôn
 * ép type/dataSource hợp lệ nhưng gọi thẳng /api/base bỏ qua UI
 * thì type thiếu/lạ lặng lẽ thành qb hoặc SQL rỗng, dataSource
 * lạ thành lưới rỗng/lỗi giả, keyword/lọc object/mảng/bool bị
 * P() ép csv/true-false/JSON thành chuỗi tìm kiếm rác, page/rows
 * rác bị Page() ép thầm 1/15. Validator ép fail-closed phía
 * server (tiền lệ Gzyb dot-2456): type bắt buộc đúng enum từng
 * lưới (số nguyên hóa chuỗi như P gốc với 101..301), dataSource
 * bắt buộc 1/2, keyword/keyWord/key + gjybdm/pzwh/ypmc/py nếu
 * có phải chuỗi <=200 trim (py rỗng giữ nguyên như payload gốc),
 * page nguyên >=1, rows nguyên 1..500, khóa khác hoa/thường
 * lệch giá trị = mơ hồ chặn; chỉ giữ đúng tham số gốc lên
 * upstream, field lạ bỏ. Ghi đối chiếu BHYT (SaveYpYb/SaveYpcl/
 * SaveYpxm, A030-A032 BLOCKED) không đụng — vẫn chặn ở
 * allowlist + HOSP.API Blocked. Hàm sửa payload đã sanitize,
 * trả lỗi tiếng Việt hoặc null khi hợp lệ; lỗi không echo giá
 * trị client gửi.
 */
const MATCH_TYPES = new Set(['qb', 'yd', 'wd']);
const CATALOG_TYPES = new Set(['101', '102', '201', '301']);
const DATA_SOURCES = new Set(['1', '2']);
const MAX_TEXT_LENGTH = 200;
const MAX_PAGE = 1_000_000;
const MAX_ROWS = 500; // Page() HOSP.API clamp rows tối đa 500

const SYSTEM_ACTIONS = new Set([
  'Combination_GetYpxxList',
  'Combination_GetClxxList',
  'Combination_GetXmxxList',
]);
const YB_ACTIONS = new Set([
  'Combination_GetYpypxxList',
  'Combination_GetYbclxxList',
  'Combination_GetYbxmxxList',
]);

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/** Giá trị duy nhất theo tên không phân biệt hoa/thường; lệch = mơ hồ. */
function uniqueValue(
  payload: Record<string, unknown>,
  lowerNames: string[],
): { present: boolean; value: unknown; conflict: boolean } {
  let present = false;
  let value: unknown;
  let conflict = false;
  for (const lowerName of lowerNames) {
    for (const key of matchingKeys(payload, lowerName)) {
      if (!present) {
        present = true;
        value = payload[key];
      } else if (payload[key] !== value) {
        conflict = true;
      }
    }
  }
  return { present, value, conflict };
}

/** Enum chuỗi; số nguyên hóa chuỗi như P() gốc (101 -> "101"). */
function enumValue(
  payload: Record<string, unknown>,
  lowerName: string,
  allowed: Set<string>,
): string | null {
  const raw = uniqueValue(payload, [lowerName]);
  if (!raw.present || raw.conflict) return null;
  const text =
    typeof raw.value === 'string'
      ? raw.value.trim()
      : typeof raw.value === 'number' && Number.isInteger(raw.value)
        ? String(raw.value)
        : '';
  return allowed.has(text) ? text : null;
}

/** Text lọc tùy chọn: undefined = vắng, null = lệch dạng. */
function optionalText(
  payload: Record<string, unknown>,
  lowerNames: string[],
): string | null | undefined {
  const raw = uniqueValue(payload, lowerNames);
  if (!raw.present) return undefined;
  if (
    raw.conflict ||
    typeof raw.value !== 'string' ||
    raw.value.trim().length > MAX_TEXT_LENGTH
  ) {
    return null;
  }
  return raw.value.trim();
}

const LIKE_WILDCARD_LITERAL: Record<string, string> = {
  '%': '[%]',
  _: '[_]',
  '[': '[[]',
};

/**
 * dot-2595 review99 A021: keyword + gjybdm/pzwh/ypmc vào LIKE
 * '%'+@x+'%' không escape ở SysMedicineDmnService (lưới hệ thống/
 * danh mục + BHYT thuốc/vật tư/hạng mục) nên '%', '_' hay '[0-9]'
 * khớp mọi dòng, lách ô tìm chuỗi con. Escape wildcard T-SQL một
 * lượt thành literal [%]/[_]/[[] (mẫu A296 dot-2517): tên hợp lệ
 * chứa '%' (vd 'Glucose 5%') vẫn tìm được. py service gốc bỏ qua
 * (code comment) nên không escape, giữ nguyên payload.
 */
function escapeLikeLiteral(text: string): string {
  return text.replace(/[%_[]/g, (ch) => LIKE_WILDCARD_LITERAL[ch]);
}

function parsePositiveInt(value: unknown, max: number): number | null {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value >= 1 && value <= max
      ? value
      : null;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const n = Number(value.trim());
    return Number.isSafeInteger(n) && n >= 1 && n <= max ? n : null;
  }
  return null;
}

export function validateCombinationRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const isCatalog = action === 'Combination_GetMldzxxList';
  if (SYSTEM_ACTIONS.has(action) || isCatalog) {
    const type = enumValue(
      payload,
      'type',
      isCatalog ? CATALOG_TYPES : MATCH_TYPES,
    );
    if (type === null) return 'Vui lòng chọn loại đối mã';

    const keyword = optionalText(payload, ['keyword', 'key']);
    if (keyword === null) return 'Từ khóa tìm kiếm không hợp lệ';

    let page: number | undefined;
    const pageRaw = uniqueValue(payload, ['page']);
    if (pageRaw.present) {
      const parsed = pageRaw.conflict
        ? null
        : parsePositiveInt(pageRaw.value, MAX_PAGE);
      if (parsed === null) return 'Số trang không hợp lệ';
      page = parsed;
    }

    let rows: number | undefined;
    const rowsRaw = uniqueValue(payload, ['rows']);
    if (rowsRaw.present) {
      const parsed = rowsRaw.conflict
        ? null
        : parsePositiveInt(rowsRaw.value, MAX_ROWS);
      if (parsed === null) return 'Số dòng mỗi trang không hợp lệ';
      rows = parsed;
    }

    for (const k of Object.keys(payload)) delete payload[k];
    payload.type = type;
    if (keyword !== undefined) payload.keyword = escapeLikeLiteral(keyword);
    if (page !== undefined) payload.page = page;
    if (rows !== undefined) payload.rows = rows;
    return null;
  }

  if (YB_ACTIONS.has(action)) {
    const dataSource = enumValue(payload, 'datasource', DATA_SOURCES);
    if (dataSource === null) return 'Vui lòng chọn nguồn dữ liệu BHYT';

    const filters: Record<string, string> = {};
    for (const field of ['gjybdm', 'pzwh', 'ypmc', 'py'] as const) {
      const text = optionalText(payload, [field]);
      if (text === null) return 'Điều kiện tra cứu BHYT không hợp lệ';
      // gjybdm/pzwh/ypmc vào LIKE gốc -> escape; py bị bỏ qua, giữ nguyên.
      if (text !== undefined) {
        filters[field] = field === 'py' ? text : escapeLikeLiteral(text);
      }
    }

    for (const k of Object.keys(payload)) delete payload[k];
    for (const [k, v] of Object.entries(filters)) payload[k] = v;
    payload.dataSource = dataSource;
    return null;
  }

  return null;
}

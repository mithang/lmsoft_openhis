/**
 * dot-1686: cột fallback khi trang chưa khai columns/detailColumns
 * tường minh. Trước đây lưới chính + panel chi tiết cắt
 * slice(0, 8) theo thứ tự khóa JSON — cột nghiệp vụ thứ 9 trở đi
 * bị che lặng lẽ, panel chi tiết còn chỉ nhìn dòng đầu nên khóa
 * chỉ xuất hiện ở dòng sau cũng mất. Nay hiện MỌI khóa nghiệp vụ
 * thấy trong mọi dòng (bảng đã overflow-x-auto; dot-1701 bỏ bound
 * 20 dòng đầu của dot-1686 — lưới chính pageSize=20 nên không đổi,
 * nhưng panel chi tiết không phân trang, khóa chỉ xuất hiện từ
 * dòng 21 trở đi vẫn bị che), chỉ bỏ khóa
 * cấu trúc không phải dữ liệu nghiệp vụ: organizeId (identity tổ
 * chức, BFF tự truyền) và khóa cây TreeGrid/TreeView (entityJson
 * là JSON lồng của chính dòng, isLeaf/expanded/checkstate... là
 * trạng thái hiển thị cây). dot-1716 bổ sung ba khóa TreeGridJson
 * gốc (Herp Infrastructure TreeModels) tự chèn vào mọi dòng cây
 * mà danh sách cũ sót: parent (bản sao adjacency của parentId),
 * loaded (hằng true) và treeLevel (độ sâu cây tính khi dựng JSON)
 * — cả ba không phải trường entity/DTO nào của Herp. Giữ nguyên
 * parentId (khóa cha nghiệp vụ, dot-1686 khóa test) và level
 * (cấp kho nghiệp vụ 1-6, dot-238 trong TreeModels). Cột ưu tiên
 * quen thuộc đưa lên trước, còn lại giữ thứ tự xuất hiện đầu tiên
 * (sort ổn định).
 * dot-1721: entityJson mang khóa PascalCase của entity (Id) còn
 * TreeGridJson chèn thêm bản camelCase cùng giá trị (id =
 * item.Id, WarehouseList/TypeList) — seen cũ phân biệt hoa/thường
 * nên fallback hiện hai cột trùng hệt (cùng nhãn Mã), tương tự
 * ParentId/parentId ở dòng muộn. Nay dedupe không phân biệt
 * hoa/thường, giữ khóa xuất hiện đầu tiên.
 * dot-1731: cột giữ casing xuất hiện đầu tiên nhưng render cũ tra
 * r[key] exact — dòng muộn chỉ mang biến thể casing khác (ID/
 * Name/ParentId/ZT) bị trống ô dù có giá trị. herpFallbackCellValue
 * tra exact trước, thiếu mới lấy biến thể không phân biệt
 * hoa/thường; null tường minh ở khóa exact vẫn giữ nguyên.
 * Cùng vòng: biến thể casing của khóa ưu tiên (Name/GG/ZT) vẫn
 * được ưu tiên thứ tự + nhãn như bản thường (verify dot-1721
 * residual giữ-khóa-đầu mất ưu tiên/nhãn).
 */
const HERP_FALLBACK_STRUCTURAL_KEYS = new Set([
  'entityjson', 'isleaf', 'expanded', 'checkstate', 'showcheck',
  'complete', 'haschildren', 'isexpand',
  'parent', 'loaded', 'treelevel',
]);

const HERP_FALLBACK_PREFERRED_KEYS = [
  // So khớp lowercase ở sort dot-1731; khóa ưu tiên viết thường/camel đều khớp biến thể casing.
  'productCode', 'name', 'wzmc', 'djh', 'cgdh', 'kcmc', 'kfmc', 'py', 'gg', 'zt',
];
const HERP_FALLBACK_PREFERRED_LOWER =
  HERP_FALLBACK_PREFERRED_KEYS.map((k) => k.toLowerCase());

export function herpFallbackColumnKeys(
  rows: readonly Record<string, unknown>[],
): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    for (const k of Object.keys(r)) {
      const lower = k.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      if (/organizeid/i.test(k)) continue;
      if (HERP_FALLBACK_STRUCTURAL_KEYS.has(k.toLowerCase())) continue;
      keys.push(k);
    }
  }
  keys.sort((a, b) => {
    // dot-1731: ưu tiên không phân biệt hoa/thường (Name như name).
    const ia = HERP_FALLBACK_PREFERRED_LOWER.indexOf(a.toLowerCase());
    const ib = HERP_FALLBACK_PREFERRED_LOWER.indexOf(b.toLowerCase());
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  return keys;
}

/**
 * dot-1731: giá trị ô theo khóa cột. Khóa exact có giá trị (kể cả
 * null tường minh của backend) thì dùng đúng khóa đó; chỉ khi
 * exact vắng mặt (undefined) mới lấy khóa đầu tiên trùng không
 * phân biệt hoa/thường — cùng tiền đề dot-1721 hai biến thể là
 * một trường (Id/id cùng giá trị TreeGridJson). Không có biến thể
 * nào trả undefined như r[key] cũ. Chỉ hiển thị, row không đổi.
 */
export function herpFallbackCellValue(
  row: Record<string, unknown>,
  key: string,
): unknown {
  if (!row || typeof row !== 'object') return undefined;
  const exact = row[key];
  if (exact !== undefined) return exact;
  const lower = key.toLowerCase();
  for (const k of Object.keys(row)) {
    if (k.toLowerCase() === lower && row[k] !== undefined) return row[k];
  }
  return undefined;
}

/**
 * dot-1731: nhãn cột fallback theo khóa: exact trước, thiếu mới
 * lấy nhãn của biến thể casing khác trong cùng bảng nhãn (WZMC
 * như wzmc, Name như name); không có trả undefined để caller
 * fallback fieldLabel như cũ.
 */
export function herpFallbackLabel(
  labels: Record<string, string>,
  key: string,
): string | undefined {
  if (labels[key] !== undefined) return labels[key];
  const lower = key.toLowerCase();
  for (const k of Object.keys(labels)) {
    if (k.toLowerCase() === lower) return labels[k];
  }
  return undefined;
}

/**
 * dot-1741: câu ack trong result ghi. ackMessage cũ chỉ đọc
 * message/msg exact — backend trả biến thể casing (Message/Msg,
 * entity/DTO PascalCase như tiền đề dot-1721/1731) thì câu thật
 * không được nhận, lại lọt vào extra dạng "Message: …" nhãn thô;
 * message rỗng cũng che mất msg có giá trị vì `??` chỉ bỏ
 * null/undefined. Nay: message trước msg, trong mỗi khóa exact
 * trước biến thể casing, chỉ nhận chuỗi khác rỗng; không có trả
 * undefined để caller hiện câu thành công chung + extra như cũ.
 */
export function herpAckMessageText(
  row: Record<string, unknown>,
): string | undefined {
  if (!row || typeof row !== 'object') return undefined;
  for (const wanted of ['message', 'msg']) {
    const exact = row[wanted];
    if (typeof exact === 'string' && exact) return exact;
    for (const k of Object.keys(row)) {
      if (k !== wanted && k.toLowerCase() === wanted) {
        const v = row[k];
        if (typeof v === 'string' && v) return v;
      }
    }
  }
  return undefined;
}

/**
 * dot-1686: action nạp option đổi theo giá trị ô cha (slbm
 * cap-phat: applyType '1' nạp cây khoa, '2' nạp cây kho, '' Tất cả
 * không nạp gì như trigger change gốc). Fail-closed: chỉ khớp
 * đúng khóa khai tường minh với action chuỗi khác rỗng; giá trị
 * lạ/rỗng/undefined trả null (ô con chỉ còn option Tất cả, không
 * gọi BFF, không giữ option của loại phiếu trước).
 */
export function herpOptionsActionForParentValue(
  actionByParentValue: Record<string, string> | undefined,
  parentValue: string | undefined,
): string | null {
  if (!actionByParentValue || parentValue == null) return null;
  if (!Object.prototype.hasOwnProperty.call(actionByParentValue, parentValue)) {
    return null;
  }
  const action = actionByParentValue[parentValue];
  return typeof action === 'string' && action.trim() ? action : null;
}

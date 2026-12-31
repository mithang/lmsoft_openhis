/**
 * Vòng 50 S4 — typed schema fail-closed cho payload node cây lựa chọn
 * phẳng {id, text, value, parentId} dùng chung bởi cây loại từ điển
 * (ItemsType_GetTreeJson: Node(item.Id, item.Name, item.Code,
 * item.ParentId), xem items-type-tree.ts) và cây cấp cha
 * (Organize/Department/ChargeCategory/ItemsType GetTreeSelectJson:
 * Node(Id, Name, Id, ParentId), xem parent-tree.ts).
 *
 * Trước đây cả hai parser đều fail-soft im lặng: payload không phải
 * mảng -> [] (không phân biệt được với cây rỗng thật), dòng không
 * phải bản ghi / thiếu id bị bỏ qua, field id/text/value/parentId
 * sai kiểu (object/bool/NaN) bị clean() ép thành '' rồi lùi dự
 * phòng, trùng id khác tên/cha giữ dòng đầu. Payload lệch spec vì
 * vậy trông giống dữ liệu thật ít node hơn, người dùng có thể lưu
 * bản ghi thiếu cấp cha/loại từ điển mà không biết cây đã hỏng.
 *
 * Schema này chỉ kiểm tra + chuẩn hóa dòng, không dựng cây: thứ tự
 * gốc, parentId trỏ node lạ/tự trỏ/chu trình vẫn do tầng dựng cây
 * xử lý như hợp đồng cũ (coi như gốc, không mất node). Giá trị thật
 * giữ nguyên: [] -> [], id số 0 -> '0', parentId 0/'0'/null/thiếu
 * -> '' (gốc), field null/thiếu/undefined vẫn hợp lệ và lùi field
 * dự phòng (Id/Name/Code/ParentId) như parser cũ. Field lạ giữ
 * nguyên trong `raw` (passthrough phía máy chủ).
 *
 * LƯU Ý PHẠM VI VÒNG 50: file này chưa được nối vào
 * parseItemsTypeTree/parseParentTree vì caller nằm ngoài phạm vi
 * sửa được giao (chỉ src/lib/*schema* + tests + docs). Điểm nối và
 * yêu cầu catch hiển thị lỗi ghi ở docs/round50-s4-workflow.md;
 * parent/vòng sau nối dây, không tự sửa caller trong vòng này.
 */

export interface TreeNodeRow {
  /** Id thật từ DB (GUID hoặc dlId dạng chuỗi/số) — khóa node. */
  id: string;
  /** Tên hiển thị đã chuẩn hóa; '' khi payload không có tên thật. */
  name: string;
  /** Mã nghiệp vụ (Code) hoặc Id lặp lại; '' khi không có. */
  value: string;
  /** Id node cha; '' là gốc (0/'0'/null/thiếu đều chuẩn hóa về ''). */
  parentId: string;
  /** Bản ghi gốc nguyên vẹn, gồm field lạ passthrough. */
  raw: Record<string, unknown>;
}

const ERR = 'Dữ liệu cây lựa chọn không hợp lệ';

function invalid(): never {
  throw new Error(ERR);
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const proto: unknown = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

/**
 * Một field mã/tên: thiếu/null/undefined -> null (lùi dự phòng);
 * chuỗi -> trim; số hữu hạn -> String (0 -> '0' giữ nguyên);
 * kiểu khác (bool/object/mảng/NaN/Infinity) -> lỗi rõ, không ép ''.
 */
function cleanField(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return invalid();
}

/** Field đầu tiên có giá trị không rỗng trong chuỗi dự phòng. */
function pickField(rec: Record<string, unknown>, fields: readonly string[]): string {
  for (const f of fields) {
    if (!(f in rec)) continue;
    const s = cleanField(rec[f]);
    if (s) return s;
  }
  return '';
}

/**
 * Kiểm tra + chuẩn hóa payload node cây. Ném Error(ERR) khi payload
 * lệch spec; [] thật trả [] và dòng trùng id hoàn toàn giống nhau
 * (cùng tên/mã/cha) được gộp còn một như parser cũ giữ dòng đầu.
 */
export function parseTreeNodeRows(data: unknown): TreeNodeRow[] {
  if (!Array.isArray(data)) invalid();
  // Mảng thưa (lỗ) hoặc gắn thuộc tính riêng không phải payload JSON
  // thật từ máy chủ: báo lỗi thay vì bỏ qua phần tử ma.
  for (const key of Object.keys(data)) {
    const i = Number(key);
    if (!Number.isInteger(i) || i < 0 || i >= data.length || String(i) !== key) invalid();
  }
  const rows: TreeNodeRow[] = [];
  const byId = new Map<string, TreeNodeRow>();
  for (let i = 0; i < data.length; i++) {
    if (!(i in data)) invalid();
    const raw: unknown = data[i];
    if (!isPlainRecord(raw)) invalid();
    // Mọi field đã biết, kể cả field dự phòng không được chọn, phải
    // đúng kiểu khi có mặt: field sai kiểu là payload hỏng, không
    // được che bằng field dự phòng còn tốt.
    for (const f of ['id', 'Id', 'text', 'Name', 'name', 'value', 'Code', 'code', 'parentId', 'ParentId']) {
      if (f in raw) cleanField(raw[f]);
    }
    const id = pickField(raw, ['id', 'Id']);
    if (!id) invalid();
    const parentRaw = pickField(raw, ['parentId', 'ParentId']);
    const row: TreeNodeRow = {
      id,
      name: pickField(raw, ['text', 'Name', 'name']),
      value: pickField(raw, ['value', 'Code', 'code']),
      parentId: parentRaw === '0' ? '' : parentRaw,
      raw,
    };
    const prev = byId.get(id);
    if (prev) {
      // Trùng id nhưng khác tên/mã/cha là danh tính mơ hồ: lỗi rõ
      // thay vì giữ dòng đầu và giấu node còn lại.
      if (prev.name !== row.name || prev.value !== row.value || prev.parentId !== row.parentId) {
        invalid();
      }
      continue;
    }
    byId.set(id, row);
    rows.push(row);
  }
  return rows;
}

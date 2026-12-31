# Vòng 50 S4 — typed schema fail-closed node cây lựa chọn (web-base-web)

Nền: V2.2 `6c9583fc8`. Branch: `dot-r50-baseweb-s4-typed`, worktree riêng.
Phạm vi được giao: chỉ `src/lib/api/**` hoặc `src/lib/*schema*` +
`tests/unit/round50-s4*.test.ts` + `docs/round50-s4-workflow.md`.
Không merge/push, không build, không chạm Shell/globals.css/HO71.

## Planning

- `src/lib/api/` không tồn tại trong app này và chưa có file
  `src/lib/*schema*` nào; các guard typed vòng trước nằm phẳng trong
  `src/lib/*.ts` (vd `charge-category-rows.ts` vòng 49). Vòng này tuân
  đúng phạm vi chữ được giao nên tạo schema mới
  `src/lib/tree-node-schema.ts`, không sửa caller ngoài phạm vi.
- Họ payload còn fail-soft im lặng: node cây phẳng
  `{id, text, value, parentId}` của `ItemsType_GetTreeJson`
  (Node(Id, Name, Code, ParentId)) và các `GetTreeSelectJson` cấp cha
  Organize/Department/ChargeCategory/ItemsType (Node(Id, Name, Id,
  ParentId)) — hợp đồng gốc đã ghi trong `src/lib/items-type-tree.ts`
  và `src/lib/parent-tree.ts`.

## Review (trước khi sửa)

`parseItemsTypeTree` / `parseParentTree` hiện tại:

- Payload không phải mảng -> `[]`, không phân biệt được với cây rỗng
  thật; caller đặt trạng thái `ready` với cây trống thay vì `error`.
- Dòng không phải bản ghi hoặc thiếu id bị bỏ qua im lặng.
- Field id/text/value/parentId sai kiểu (object/bool/NaN/Infinity) bị
  `clean()` ép thành `''` rồi lùi dự phòng, che payload hỏng.
- Trùng id khác tên/cha giữ dòng đầu, giấu node còn lại.

Caller `BaseCrudClient.tsx` (`loadTree` ~dòng 852, `loadParentTree`
~dòng 873) đã có sẵn try/catch: lỗi -> options `[]` + trạng thái
`error` + nút tải lại, không rơi về nhập GUID tay. Vì vậy parser ném
lỗi khi payload lệch spec là an toàn về UX và đúng trạng thái lỗi đã
thiết kế, thay cho `ready` với cây trống giả.

## Development

`src/lib/tree-node-schema.ts` — `parseTreeNodeRows(data)`:

- Ném `Error('Dữ liệu cây lựa chọn không hợp lệ')` khi: data không
  phải mảng; mảng thưa có lỗ hoặc gắn thuộc tính riêng; dòng không
  phải bản ghi thuần (null/mảng/Date/class instance/prototype kế
  thừa); thiếu id hoặc id rỗng; bất kỳ field đã biết nào
  (id/Id/text/Name/name/value/Code/code/parentId/ParentId) có mặt mà
  sai kiểu (bool/object/mảng/NaN/Infinity) — kể cả field dự phòng
  không được chọn; trùng id nhưng khác tên/mã/cha.
- Giữ nguyên giá trị thật: `[]` -> `[]`; id số `0` -> `'0'`, dlId số
  -> chuỗi; parentId `0`/`'0'`/null/thiếu -> `''` (gốc); field
  null/thiếu/undefined hợp lệ và lùi field dự phòng Id/Name/Code/
  ParentId; chuỗi trim như parser cũ; field lạ giữ nguyên trong `raw`.
- Trùng id giống hệt (cùng tên/mã/cha sau chuẩn hóa) gộp còn một như
  parser cũ giữ dòng đầu.
- Chỉ kiểm tra + chuẩn hóa dòng, không dựng cây: parentId trỏ node
  lạ/tự trỏ/chu trình giữ nguyên cho tầng dựng cây xử lý như hợp đồng
  cũ (coi như gốc, không mất node).

Khác biệt chủ ý so với parser cũ: field chính rỗng/sai kiểu không còn
che field dự phòng — rỗng thì lùi dự phòng, sai kiểu thì báo lỗi.

## Testing

- `tests/unit/round50-s4-typed.test.ts`: 12 test, PASS
  (`vitest run tests/unit/round50-s4-typed.test.ts`, node_modules
  symlink tạm từ cây chính, đã gỡ sau khi chạy).
- `tsc --noEmit --strict` trên riêng `src/lib/tree-node-schema.ts`:
  PASS. Không build theo lệnh vòng này.

## Review (sau khi sửa) + việc còn lại cho parent/vòng sau

Schema **chưa được nối vào caller** vì `items-type-tree.ts`,
`parent-tree.ts` và `BaseCrudClient.tsx` nằm ngoài phạm vi sửa được
giao vòng này; nói rõ để không tính là đã fail-closed trên web thật.
Điểm nối đề xuất (một vòng sau, phạm vi mở tới hai parser):

1. `parseItemsTypeTree(data)` và `parseParentTree(data)` gọi
   `parseTreeNodeRows(data)` thay vòng lặp `clean()` hiện tại, dựng
   cây từ `{id, name, value, parentId}` đã chuẩn hóa (giữ fallback
   tên `code || id` / `'Chưa đặt tên'` ở tầng hiển thị như cũ).
2. Không cần sửa `BaseCrudClient.tsx`: catch sẵn có đưa về trạng thái
   `error` + nút tải lại.
3. Kiểm tra live sau khi nối: cây loại từ điển sys-items và cây cấp
   cha một form (vd Department) nạp bình thường; payload hỏng (nếu
   mô phỏng được) hiện trạng thái lỗi thay vì cây trống `ready`.

## Publishing

Commit trên branch `dot-r50-baseweb-s4-typed` để parent verify/merge;
worker không merge/push.

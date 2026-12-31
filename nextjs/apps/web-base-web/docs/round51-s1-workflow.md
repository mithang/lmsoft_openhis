# Vòng 51 S1 — nối parseTreeNodeRows vào hai caller cây (web-base-web)

Nền: V2.2 `1bef334f2`. Branch: `dot-r51-baseweb-s1-treecaller`,
worktree riêng `~/workspace/wt-r51-baseweb-s1` (node_modules symlink
từ cây chính khi chạy test, gỡ trước commit, không commit
symlink/.env). Phạm vi được giao: `src/lib/items-type-tree.ts` +
`src/lib/parent-tree.ts` + `tests/unit/round51-s1*.test.ts` +
`docs/round51-s1-workflow.md`. Không merge/push, không build, không
chạm Shell/globals.css/HO71.

## Planning

- Thực hiện đúng đề xuất điểm nối ở `docs/round50-s4-workflow.md`:
  `parseItemsTypeTree(data)` và `parseParentTree(data)` gọi
  `parseTreeNodeRows(data)` (vòng 50 S4, `src/lib/tree-node-schema.ts`)
  thay vòng lặp `clean()` fail-soft hiện tại, dựng cây từ dòng đã
  chuẩn hóa `{id, name, value, parentId}`.
- Giữ fallback hiển thị cũ ở tầng dựng cây: loại từ điển tên rỗng lùi
  mã rồi id; cấp cha tên rỗng hiện `Chưa đặt tên`.
- Kiểm tra caller trước khi sửa: chỉ `BaseCrudClient.tsx` gọi hai
  parser (`loadTree`, `loadParentTree`), cả hai đã có try/catch sẵn.

## Review (trước khi sửa)

- Hành vi cũ: payload không phải mảng -> `[]` (trạng thái `ready` với
  cây trống giả), dòng không phải bản ghi/thiếu id bị bỏ im lặng,
  field sai kiểu bị `clean()` ép `''` rồi lùi dự phòng, trùng id khác
  tên/cha giữ dòng đầu giấu node còn lại.
- `BaseCrudClient.loadTree`/`loadParentTree` đã có catch sẵn: lỗi ->
  options `[]` + trạng thái `error` + nút tải lại, không rơi về nhập
  GUID tay. Vì vậy parser ném lỗi khi payload lệch spec là đúng trạng
  thái lỗi đã thiết kế; **không cần sửa BaseCrudClient** và vòng này
  không sửa file đó.
- `clean()` trong hai file vẫn cần cho hàm tra cứu/hiển thị còn lại
  (`isKnownItemsType`, `itemsTypeDisplayLabel`, `isKnownParent`,
  `parentDisplayLabel`, `excludeSelfAndDescendants`, `isParentCleared`)
  nên giữ nguyên, chỉ cập nhật chú thích cho khỏi lệch hành vi mới.

## Development

- `src/lib/items-type-tree.ts`: `parseItemsTypeTree` dựng node từ
  `parseTreeNodeRows(data)` với `name = row.name || row.value ||
  row.id`, `code = row.value`; phần dựng cây (cha trước con, thứ tự
  gốc cùng cấp, mồ côi/tự trỏ/chu trình lên gốc) giữ nguyên.
- `src/lib/parent-tree.ts`: `parseParentTree` dựng node từ
  `parseTreeNodeRows(data)` với `name = row.name || 'Chưa đặt tên'`,
  `parentId = row.parentId` (schema đã chuẩn hóa `0`/`'0'`/null/thiếu
  về `''`); phần dựng cây giữ nguyên.
- Hệ quả chủ ý theo schema vòng 50: payload lệch spec ném
  `Error('Dữ liệu cây lựa chọn không hợp lệ')`; `[]` thật vẫn `[]`;
  trùng id giống hệt gộp còn một; field chính rỗng lùi field dự phòng
  (`Id`/`Name`/`Code`/`ParentId`) thay vì bị `''` che như `??` cũ;
  field sai kiểu báo lỗi kể cả khi field dự phòng còn tốt.

## Testing

- Targeted mới `tests/unit/round51-s1-treecaller.test.ts`: 9 test
  PASS — cây hợp lệ/thụt cấp/nhãn cả hai parser, fallback hiển thị cũ,
  field rỗng lùi dự phòng, mồ côi/tự trỏ/chu trình không mất node,
  trùng giống hệt gộp một, `[]` thật trả `[]`, payload lệch spec ném
  lỗi rõ ở cả hai parser, và kiểm tra điểm nối + catch `error` sẵn có
  của BaseCrudClient.
- Test cũ liên quan còn đúng hành vi: `round50-s4-typed.test.ts`
  (12 test) + `dot-r26-s1-lc019.test.ts` (11 test) PASS cùng lượt với
  test mới (32/32). `tsc --noEmit --strict` trên ba file lib cây:
  PASS. Không build theo lệnh vòng này.
- Test cũ khẳng định hành vi fail-soft đã bị thay thế — chạy thật cho
  kết quả 3 FAIL / 15 PASS, đúng 3 test kỳ vọng hành vi cũ:
  `dot1444-baseweb-itemstype-tree.test.ts` (trùng id khác tên + dòng
  rác + shape lạ -> `[]`), `dot1485-baseweb-parentid-tree.test.ts`
  (trùng id khác tên + dòng rác + shape lạ -> `[]`),
  `dot2052-partial-fix16.test.ts` (node id/tên/mã object bị bỏ/lùi dự
  phòng). Ba file này nằm **ngoài phạm vi sửa được giao** vòng này nên
  không tự sửa; parent cần cập nhật 3 kỳ vọng đó sang ném lỗi khi
  merge (hành vi mới đã được test vòng 51 bao phủ), nếu không bộ test
  đầy đủ sẽ đỏ ở đúng 3 test này.

## Review (sau khi sửa)

- Diff chỉ hai file lib trong phạm vi + test mới + tài liệu này;
  không sửa BaseCrudClient (catch sẵn có đủ, ghi rõ ở trên), không
  Shell/globals.css/HO71, không symlink/.env trong commit.
- Còn lại cho parent/vòng sau: (1) cập nhật 3 test cũ nêu trên;
  (2) chú thích đầu `src/lib/tree-node-schema.ts` còn ghi "chưa được
  nối vào caller" — file ngoài phạm vi vòng này, nên cập nhật khi
  merge; (3) kiểm tra live sau khi nối + rebuild: cây loại từ điển
  sys-items và cây cấp cha một form (vd Department) nạp bình thường,
  payload hỏng (nếu mô phỏng được) hiện trạng thái lỗi + nút tải lại
  thay cây trống `ready`.

## Publishing

Commit trên branch `dot-r51-baseweb-s1-treecaller` để parent
verify/merge; worker không merge/push, không build.

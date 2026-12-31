# Vòng 51 S4 — typed fail-closed họ selector mã nghiệp vụ (web-base-web)

Nền: V2.2 `1bef334f2`. Branch: `dot-r51-baseweb-s4-typed`, worktree riêng
`~/workspace/wt-r51-baseweb-s4`.
Phạm vi: `src/lib/code-selector.ts` + `tests/unit/round51-s4*.test.ts` +
`docs/round51-s4-workflow.md`, kèm cập nhật tối thiểu 6 test cũ khẳng định
hành vi fail-soft cũ của chính parser này (dot1515/dot1543/dot1552/
dot1604/dot1829/dot2050) để suite không mâu thuẫn. Không merge/push,
không build, không chạm Shell/globals.css/HO71, không chạm họ
tree-node/items-type-tree/parent-tree của S1.

## Planning

- Rà `src/lib`: các họ đã fail-closed ở vòng trước gồm vai trò đang giữ
  (r46), phân trang (r47), envelope (r48), nhóm thu phí (r49), node cây
  lựa chọn (r50, S1 vòng này nối caller), checkbox liên hệ cách dùng
  (`checkedCodeOptionsOrNull` dot-3372). Họ còn fail-soft im lặng rõ nhất:
  selector mã nghiệp vụ `parseCodeSelectorOptions` trong
  `src/lib/code-selector.ts` — jx, dlCode/sfdlCode/sfflCode, zxks, sqlx,
  zdlx, ybksbm, CategoryCode, gh trưởng khoa/y tá trưởng/KTV, mrpc/mryf/
  ypflCode/zbbz/yptssx/tsypbz, mzprint*/reportdlcode (hợp đồng gốc từng
  selector đã ghi ở đầu file từ dot-1515..1829).
- Caller duy nhất: `BaseCrudClient.loadCodeSelectors` (component, ngoài
  `src/lib`) nhưng đã có sẵn try/catch quanh chính lời gọi parser: lỗi ->
  options `[]` + trạng thái `error` + nút tải lại, giữ mã cũ, không rơi
  về nhập tay. Vì vậy sửa parser trong lib là **đã nối caller thật** mà
  không cần sửa component.

## Review (trước khi sửa)

`parseCodeSelectorOptions` cũ:

- Payload không phải mảng -> `[]`, caller đặt trạng thái `ready` với
  danh sách trống giả thay vì `error`.
- Dòng không phải object / thiếu mã / thiếu tên bị bỏ qua im lặng;
  danh sách thiếu trông như dữ liệu thật ít mục hơn.
- Field mã/tên/parentId sai kiểu (object/bool/NaN/Infinity) bị `clean()`
  ép `''` rồi lùi field dự phòng, che payload hỏng.
- Trùng mã khác tên bị loại cả mã, trùng mã khác cha giữ dòng đầu —
  đều giấu dòng còn lại; node `id != value` (hợp đồng gốc id=value=mã)
  vẫn nhận theo `id` lặng lẽ.

## Development

`src/lib/code-selector.ts` — `parseCodeSelectorOptions` typed fail-closed,
ném `Error('Dữ liệu danh sách chọn mã không hợp lệ')` khi:

- spec hỏng: thiếu `valueFields`/`labelFields`, field rỗng/trùng,
  `tree` không phải boolean;
- data không phải mảng, mảng thưa có lỗ hoặc gắn thuộc tính riêng;
- dòng không phải bản ghi thuần (null/mảng/Date/class instance/
  prototype kế thừa);
- thiếu/rỗng mã hoặc tên ở bất kỳ dòng nào;
- bất kỳ field mã/tên (và `parentId`/`ParentId` khi `tree`) có mặt mà
  sai kiểu — kể cả field dự phòng không được chọn;
- hai field dự phòng cùng có giá trị khác nhau (vd `id != value`,
  `parentId != ParentId`) — danh tính mơ hồ;
- trùng mã nhưng khác tên hoặc khác cha.

Giữ nguyên giá trị thật: `[]` -> `[]`; mã số `0` -> `'0'`;
`parentId` `0`/`'0'`/null/thiếu -> `''` (gốc); field
null/thiếu/undefined/rỗng vẫn lùi field dự phòng; chuỗi trim như cũ;
trùng mã giống hệt (cùng tên + cha) gộp một; parentId lạ/tự trỏ/chu
trình vẫn coi như gốc, không mất node; field lạ của entity (jxId, zc…)
bỏ qua như cũ; thứ tự cây cha-trước-con + thụt cấp giữ nguyên. Mã cũ
ngoài danh sách (zt='0') vẫn giữ qua lựa chọn hiện tại phía UI và
`isUnknownChangedCode` không đổi.

## Testing

- `tests/unit/round51-s4-typed.test.ts`: 14 test PASS — happy path
  entity/cây, `[]`/`0`/null thật, lùi dự phòng, trùng giống hệt,
  parent lạ/chu trình, và mọi nhánh ném lỗi ở trên + guard đã nối caller
  (component chứa lời gọi parser + trạng thái `error`).
- 9 file test cũ dùng parser này (dot1515/dot1525/dot1533/dot1543/
  dot1552/dot1604/dot1635/dot1829/dot2050): 6 file có khẳng định
  fail-soft cũ được cập nhật sang ném lỗi; chạy cùng guard mới:
  10 file, 63/63 PASS (`vitest run`, node_modules symlink tạm từ cây
  chính, đã gỡ sau khi chạy).
- `tsc --noEmit --strict` trên riêng `src/lib/code-selector.ts`: PASS.
  Không build theo lệnh vòng này.

## Review (sau khi sửa)

- **Đã nối caller**: có. Parser là điểm nối duy nhất trong lib; caller
  component đã bọc try/catch sẵn nên payload hỏng nay hiện trạng thái
  `error` + nút tải lại thay vì `ready` với danh sách trống/thiếu giả.
  Không sửa `BaseCrudClient.tsx`.
- Rủi ro còn lại để parent/live-checker xác nhận sau merge: dữ liệu thật
  của các selector trên có dòng nào thiếu tên/mã hoặc trùng mã khác tên
  hay không (nếu có, selector đó sẽ hiện lỗi tải thay vì danh sách
  thiếu — đúng chủ ý fail-closed, cần sửa dữ liệu gốc chứ không nới
  parser). Kiểm tra live gợi ý: mở form thuốc (jx/dlCode/ypflCode),
  hạng mục thu phí (sfdlCode/zxks/sqlx), khu bệnh (gh) nạp bình thường.
- Ngoài phạm vi, chưa đụng: `buildCodeNameMap` (lookup tên chỉ hiển thị,
  fail-soft giữ mã thô là chủ ý đã ghi) và `parseCheckedCodeOptions`
  nội bộ (đã có bản strict `checkedCodeOptionsOrNull` nối caller).

## Publishing

Commit trên branch `dot-r51-baseweb-s4-typed` để parent verify/merge;
worker không merge/push.

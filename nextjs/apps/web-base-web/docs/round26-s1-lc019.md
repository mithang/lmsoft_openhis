# Vòng 26 S1 — đóng residual LC-019 (tự-cha loại từ điển)

Nền `8ff05d67d` trên `V2.2`, branch `dot-r26-baseweb-s1-lc019`,
worktree riêng. Phạm vi: `web-base-web` (biểu mẫu dùng chung, BFF
`/api/base`, kiểm thử, tài liệu này). Không sửa backend .NET,
`Shell.tsx`, `globals.css`, middleware; không đụng cây HO71;
không tự hợp nhất, không tự đẩy mã.

## 1. Planning

Residual LC-019 (`ItemsType/GetTreeSelectJson`, danh sách chọn
"Loại cha" ở `/du-lieu-co-ban/sys-items`) là PASS\* vì thăm dò
tự-cha còn nợ: driver vòng 25 hết thời gian chờ khi mở biểu mẫu
Sửa mục từ điển cha/con ZZFAKE. Việc vòng này: tìm nguyên nhân
thật, sửa mã sản phẩm nếu lỗi thật (danh sách cha phải loại
chính nó và con cháu, chống tự-cha), thêm kiểm thử hồi quy.

## 2. Review (điều tra)

- Logic loại trừ đã có từ dot-1485: `excludeSelfAndDescendants`
  trong `src/lib/parent-tree.ts` loại chính bản ghi và toàn bộ
  cấp dưới khỏi lựa chọn cấp cha khi sửa, và `submitForm` chặn
  chọn chính mình/cấp dưới trước khi gửi. Vì vậy thăm dò kiểu
  "chọn chính nó trong danh sách" không bao giờ chọn được —
  driver chờ một lựa chọn cố ý không tồn tại sẽ hết thời gian
  chờ. Thăm dò đúng phải khẳng định lựa chọn tự-cha/con cháu
  **vắng mặt** trong danh sách, không phải cố chọn nó.
- Nhưng có lỗi thật làm thăm dò không xác định: cây cấp cha chỉ
  tải **một lần khi mở trang** (`useEffect` theo action), không
  làm mới sau khi thêm/sửa/xóa/đổi trạng thái và không làm mới
  khi mở biểu mẫu Thêm/Sửa. Hệ quả trong cùng phiên không tải
  lại trang: tạo loại cha ZZFAKE xong mở biểu mẫu tạo/sửa loại
  con thì danh sách "Loại cha" không có loại cha vừa tạo (biểu
  mẫu sửa loại con chỉ hiện lựa chọn dự phòng "Cấp cha hiện tại
  của bản ghi (không còn trong cây)"), driver chờ lựa chọn
  ZZFAKE sẽ hết thời gian chờ; việc loại trừ con cháu cũng dựa
  trên cây cũ. Đây là lỗi sản phẩm, không chỉ lỗi driver.
- Lỗ thứ hai: kiểm tra cấp dưới trong `submitForm` bỏ qua khi
  giá trị không đổi so với lúc mở biểu mẫu, nên chu trình cũ
  (cha là cấp dưới của chính mình) lưu lại nguyên trạng vẫn qua.
- Lỗ thứ ba: backend `ItemsType_SubmitForm` (và các
  `SubmitForm` có cây cha khác trừ Organize) không chặn tự-cha;
  gọi thẳng BFF với `ParentId` bằng chính mã bản ghi vẫn ghi
  được chu trình một nút. BFF là biên của ứng dụng này nên chốt
  tự-cha tại BFF; chặn con cháu khi gọi thẳng API vẫn cần
  backend (ghi residual ở mục Review sau sửa).

Quyết định tự duyệt: sửa cả ba điểm trong phạm vi ứng dụng —
làm mới cây cấp cha khi mở biểu mẫu và sau mỗi lần ghi thành
công, chặn cấp dưới kể cả khi không đổi, chốt tự-cha tại BFF
cho bốn action ghi có cây cha. Không đổi giao diện/màu ocean,
chữ tiếng Việt hiển thị giữ đủ dấu.

## 3. Development

- `src/components/BaseCrudClient.tsx`: làm mới cây cấp cha khi
  mở biểu mẫu Thêm (`openAdd`) và Sửa (`openEdit`), và sau khi
  lưu biểu mẫu, thao tác dòng, xóa thành công. Ô chọn khóa
  trong lúc tải rồi mở lại với cây tươi; lỗi tải giữ đường dự
  phòng và nút "Tải lại cây cấp cha" cũ. Kiểm tra cấp dưới khi
  lưu bỏ điều kiện "giá trị đã đổi": chu trình cũ không đổi
  cũng bị chặn với thông báo tiếng Việt có dấu, người dùng
  chọn cấp cha khác hoặc để trống.
- `src/lib/base-bff.ts`: `validateSelfParentSubmit` chốt
  tự-cha tại BFF cho `Organize_SubmitForm`,
  `Department_SubmitForm`, `ChargeCategory_SubmitForm`,
  `ItemsType_SubmitForm` — `ParentId` trùng mã bản ghi đang
  sửa (mọi hoa-thường, `Id`/`dlId` số so theo chuỗi) trả 400
  "… không thể chọn chính bản ghi làm cấp cha, vui lòng chọn
  lại" trước khi gọi upstream. Cha thật, gốc rỗng/`0`/null,
  tạo mới và action khác không đổi.
- Kiểm thử mới `tests/unit/dot-r26-s1-lc019.test.ts` (11 kiểm
  thử): loại trừ chính nó/con/cháu khi sửa loại cha và loại
  con, khóa số điểm làm mới cây, khóa chặn cấp dưới không
  đổi, validator tự-cha bốn màn hình và dispatch BFF giả lập
  upstream (tự-cha 400, 0 lần gọi upstream; cha thật qua đúng
  một lần).

## 4. Testing

- Targeted: kiểm thử mới vòng 26 S1 + dot-1485 + dot-1496 +
  dot-1945 + vòng 21 S2 + vòng 16 S2: 63/63 PASS. Thêm
  dot-2052, guard tài liệu vòng 25, dot-1450, dot-285,
  dot-517, dot-523: 53/53 PASS.
- `tsc --noEmit -p tsconfig.json`: PASS (mã thoát 0).
- Không đăng nhập, không POST thật, không dựng bản Next trong
  slice này (bộ nhớ khả dụng dưới cổng dựng lúc mở vòng);
  bằng chứng trực tiếp do web-checker chạy sau khi parent hợp
  nhất và dựng qua cổng bộ nhớ.

## 5. Review (sau sửa) và cách thăm dò đúng cho driver

- Đối chiếu lại: danh sách "Loại cha" khi sửa loại cha ZZFAKE
  không còn chính nó, con và cháu; khi sửa loại con ZZFAKE,
  loại cha hiện đúng tên và chọn được, chính nó và cháu vắng
  mặt. Cây tươi nhờ làm mới khi mở biểu mẫu nên không cần tải
  lại trang sau khi tạo cha/con trong cùng phiên.
- Driver không cố chọn lựa chọn tự-cha/con cháu (chúng cố ý
  vắng mặt, chờ chọn sẽ hết thời gian chờ như vòng 25); thăm
  dò đúng là: mở Sửa loại cha ZZFAKE, chờ ô "Loại cha" hết
  khóa, khẳng định không có lựa chọn mang mã/tên loại cha,
  loại con, loại cháu; mở Sửa loại con ZZFAKE, chờ ô hết
  khóa, khẳng định lựa chọn loại cha đang được chọn và không
  có lựa chọn chính loại con/loại cháu; hủy biểu mẫu, 0 POST
  ghi. Ghi duy nhất trên hàng ZZFAKE theo giao thức cũ, đăng
  nhập tối đa một lần với giá trị băm đã kiểm tra.
- Residual còn lại, nêu rõ: gọi thẳng API backend (bỏ qua
  BFF) đặt cha là cấp dưới vẫn chưa bị backend chặn — cần
  vòng backend riêng thêm kiểm tra chu trình trong
  `ItemsType_SubmitForm` (và Department/ChargeCategory);
  trong ứng dụng này giao diện loại/chặn cấp dưới bằng cây
  tươi và BFF chốt tự-cha. Slice này không tự nâng LC-019 từ
  PASS\* lên PASS trọn vẹn; parent quyết sau bằng chứng trực
  tiếp của web-checker trên bản đã hợp nhất/dựng.

## 6. Publishing

Chỉ commit trên branch `dot-r26-baseweb-s1-lc019`, không hợp
nhất, không đẩy mã. Parent kiểm chứng, hợp nhất, dựng qua
cổng bộ nhớ (heap1536, bộ nhớ khả dụng tối thiểu 1400MB, khóa
dựng dùng chung) và giao web-checker chạy thăm dò mục 5 để
quyết đóng LC-019.

# Vòng 54 slice S1 — cập nhật khóa kiểm thử cũ stale web-base-web

Nền V2.2 `2aba93792`, nhánh `dot-r54-baseweb-s1`, worktree
`~/workspace/wt-r54-s1`. Chỉ sửa `tests/unit/**` và tài liệu
này, không sửa mã nguồn, không tự hợp nhất, không tự đẩy mã,
không xóa Web MVC, không đụng cây HO71. Ma trận vẫn 112/112
mục, vòng review 54/100 đang thực hiện, cổng xóa Web MVC
chưa mở.

## Quy trình sáu bước

1. Planning: chạy toàn bộ kiểm thử đơn vị trên nền để đo thực
   tế thay vì đoán: 446 tệp, 3326 kiểm thử, 23 kiểm thử đỏ
   thuộc 14 tệp. Đối chiếu từng lỗi đỏ với mã hiện hành đã hợp
   nhất ở vòng 52/53 để phân loại khóa stale hay khuyết điểm
   thật. Senior tự duyệt phạm vi chỉ kiểm thử và tài liệu.
2. Review kế hoạch: không xóa khẳng định để che lỗi; mỗi khóa
   cũ được thay bằng khẳng định đúng hiện tại với độ chặt
   tương đương hoặc chặt hơn (số đúng, tập màu đúng, chuỗi kề
   nhau đúng), kèm lý do ghi ngay tại chỗ sửa.
3. Development: cập nhật các tệp liệt kê dưới đây và thêm tệp
   khóa tồn kho vòng 54.
4. Testing: chạy kiểm thử đích danh các tệp đã sửa cùng tệp
   khóa tồn kho mới; kết quả ghi trong báo cáo bàn giao.
5. Review kết quả: đối chiếu từng khẳng định mới với mã hiện
   hành, gồm tương phản chữ khóa `#425466` trên nền `#e5e9ec`
   đạt 6,39:1 và trên nền `#f0f4f5` đạt 7,05:1.
6. Publishing: parent kiểm chứng, hợp nhất và đẩy mã; worker
   chỉ commit trên nhánh riêng.

## Tệp đã sửa và lý do

- `round19-s4-diacritics2`: danh sách cho phép CJK thiếu hai
  tệp tài liệu vòng 52/53; đã đối chiếu từng dòng, chỉ khoảng
  ký tự trong biểu thức cấm.
- `round25-s4b-a11y`, `round28-s4-a11y`, `round39-s5-a11y`,
  `round40-s4-a11y`: vòng 53 S4 bỏ làm mờ độ mờ ở nút khóa,
  thay màu xám tường minh; khóa đúng số điểm còn lại và số
  điểm màu tường minh, cấm quay lại làm mờ ở nút đã chuyển.
- `round31-s1-logout-contrast`: nút đăng xuất nay khai chiều
  cao tối thiểu 44px tường minh trong cùng chuỗi lớp.
- `round32-s1-brand`: mốc cắt khối thương hiệu stale vì mốc
  cuối nay xuất hiện sớm hơn trong mã phím điều hướng, lát
  cắt rỗng; chặn đúng thẻ mở khối thương hiệu và thẻ điều
  hướng di động, giữ nguyên mọi khẳng định hiển thị.
- `round35-s2-mau3-login-home`, `round35-s4-components-mau3`,
  `round36-s4-home`, `round43-s4-chart`: bảng màu mẫu 3 thêm
  mực và xám kẻ dòng, xám khóa nút hiện hành; vẫn một xanh
  `#003087` trên trắng/xám, đỏ chỉ cho trạng thái lỗi.
- `round35-s3-mau3-bang`: hằng lớp nút nay mở đầu bằng đích
  chạm 44px tường minh; khóa đúng tiền tố hiện hành.
- `round45-s5-css`, `round46-s5-css`: lát cắt lớp CSS không
  chặn cuối nên màu của lớp vòng sau bị tính nhầm vào lớp
  cũ; chặn ở mốc vòng kế tiếp, tập màu lớp cũ vẫn đúng một
  xanh.
- `dot3354-baseweb-docs-guard`, `round52-s1-stale-inventory`:
  sàn số tệp đơn vị nâng lên 447 và sàn tài liệu lên 157 đúng
  thực tế nền cộng tệp/tài liệu vòng 54, để xóa bớt dưới mức
  nền vẫn đỏ.
- `round54-s1-stale-inventory` mới: khóa tồn kho nền
  `2aba93792` (447 tệp đơn vị, 38 trang, 35 tuyến API, 58
  tệp thư viện, 4 tệp đầu-cuối dạng spec, 3 tệp setup, 157
  tài liệu) và cấm các khóa cũ quay lại dạng stale.

## Còn lại

Không còn kiểm thử đỏ do khóa cũ trong phạm vi slice này sau
khi cập nhật; kết quả chạy đích danh ghi ở báo cáo bàn giao.
Chưa kiểm live và chưa kiểm bằng trình đọc màn hình thật
trong slice kiểm thử này, việc đó thuộc web-checker của vòng.

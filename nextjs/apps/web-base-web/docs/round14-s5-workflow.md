# Vòng 14 — Lát 5 (S5): chuẩn bị kiểm tra trực tiếp đợt L3 họ F2

- Nhánh: `dot-r14-baseweb-s5-l3-prep`, tách từ V2.2 `5eeac579f`,
  cây làm việc riêng `~/workspace/wt-r14-s5`.
- Phạm vi ghi duy nhất: tài liệu trong
  `nextjs/apps/web-base-web/docs/` (tệp này và
  `docs/round14-l3-f2-checklist.md`). Không sửa mã sản phẩm,
  không hợp nhất, không đẩy lên máy chủ, không đăng nhập trực
  tiếp, không đụng HO71.

## 1. Lập kế hoạch (Planning)

- Nhiệm vụ: chuẩn bị cho người kiểm tra trực tiếp đợt L3 họ F2,
  13 mục LC-011 đến LC-023 (từ điển dữ liệu `ItemsData` và loại
  dữ liệu `ItemsType`), gồm route, dữ liệu thật kỳ vọng, thăm dò
  không hợp lệ cho 0 POST ghi, giao thức hàng giả đảo ngược được
  khi ghi, ảnh máy tính và điện thoại từng mục.
- Đọc `docs/livecheck112-plan.md` (họ F2, đợt L3, tiêu chí nâng
  PASS live năm điều kiện, quy tắc khóa ghi) và
  `docs/review100-matrix.md` mục 14, 15, 17–22, 24–28; trạng thái
  hiện tại cả 13 mục là PASS-code — chưa live, lát này không đổi
  trạng thái mục nào.

## 2. Rà soát kế hoạch (Review)

- Senior tự duyệt phạm vi: chỉ tài liệu, vì nhiệm vụ là chuẩn bị
  kiểm tra; defect đọc từ mã được ghi lại cho parent và người
  kiểm tra xác nhận trực tiếp, không tự sửa mã sản phẩm ngoài
  phạm vi lát. Mọi kết luận trong danh sách kiểm tra đều phân
  biệt rõ "đọc từ mã" với bằng chứng trực tiếp còn thiếu.
- Rủi ro chính đã đưa vào danh sách kiểm tra: họ F2 không có chức
  năng xóa nên hàng giả không tự dọn sạch bằng giao diện được;
  sửa mục thật chạm dữ liệu dùng chung toàn hệ thống; hai mục có
  nơi gọi thật khác route ghi trong kế hoạch; phân trang lưới cây
  có nguy cơ hiện toàn bộ dòng ở mọi trang.

## 3. Phát triển (Development)

- Kiểm tra mã sẵn sàng tại nền `5eeac579f`: hai trang
  `/tu-dien` và `/du-lieu-co-ban/sys-items` đều có bảng quản trị
  thật dùng chung `BaseCrudClient`; danh sách cho phép BFF có đủ
  bảy hành động đọc và hai hành động ghi của họ F2 với kiểu kết
  quả typed; API `BaseController.Sys2` có đủ chín hành động tương
  ứng; controller gốc `ItemsData` và `ItemsType` đối chiếu khớp
  về tham số và ngữ nghĩa trạng thái.
- Trường biểu mẫu và kiểm tra phía máy khách: tên và mã bắt buộc
  ở cả hai biểu mẫu, thứ tự số nguyên không âm, loại từ điển bắt
  buộc thuộc cây thật khi thêm hoặc đổi loại, loại cha chọn từ
  cây thật và chặn chọn chính mình hoặc cấp dưới, trạng thái là
  hộp kiểm mặc định đang dùng. Các kiểm tra này chạy trước khi
  gửi nên thăm dò không hợp lệ cho 0 POST ghi nếu mã đúng.
- Lập `docs/round14-l3-f2-checklist.md`: điều kiện tiên quyết và
  thứ tự chạy trong một lượt đăng nhập, bảng 13 mục, kỳ vọng dữ
  liệu thật đọc từ mã, cách thăm dò không hợp lệ an toàn, giao
  thức hàng giả `ZZFAKE_R14_L3` hai lớp đảo ngược (vô hiệu ngay,
  xóa cứng do parent duyệt theo mã bản ghi), tám defect và rủi ro
  D1 đến D8, mẫu ghi kết quả từng mục.

## 4. Kiểm thử (Testing)

- Không chạy bản dựng và không đăng nhập trực tiếp theo đúng
  nhiệm vụ; cây làm việc không có `node_modules` nên không chạy
  kiểm thử đơn vị trong lát này.
- Kiểm tra tĩnh đã làm: đối chiếu từng hành động của 13 mục giữa
  kế hoạch, ma trận, cấu hình trang, danh sách cho phép BFF, API
  và controller gốc; quét tài liệu mới theo cùng logic guard tài
  liệu hiện có (tiếng Việt có dấu, không ký tự CJK) — chỉ còn âm
  tiết "ma" trong "ma trận" thuộc danh sách cho phép sẵn có.
- Việc còn thiếu và thuộc về người kiểm tra trực tiếp: bằng chứng
  trực tiếp 13 mục, xác nhận hoặc bác bỏ D4 và D8 trên dữ liệu
  thật, xác nhận của parent về lớp xóa cứng hàng giả trước khi
  ghi (D1).

## 5. Rà soát lại (Review)

- Danh sách kiểm tra không nâng PASS live, không tuyên bố đợt L3
  đạt, không mở cổng xóa Web MVC; kết luận từng mục chỉ là đề
  nghị sau khi có bằng chứng trực tiếp và parent kiểm chứng.
- Defect ghi trong danh sách kiểm tra là defect đọc từ mã tại nền
  `5eeac579f`, ghi rõ mức chắc chắn từng mục: D1, D2, D3, D5, D6
  xác định từ mã; D4 và D8 cần số liệu trực tiếp mới kết luận;
  D7 là nhận xét dùng được. Không defect nào được sửa trong lát
  này vì ngoài phạm vi tài liệu.

## 6. Công bố (Publishing)

- Chỉ commit trên nhánh `dot-r14-baseweb-s5-l3-prep` để parent
  kiểm chứng, hợp nhất và đẩy; lát này không tự hợp nhất, không
  tự đẩy.
- Tóm tắt 13 mục cho người kiểm tra: LC-011 trang từ điển, LC-012
  biểu mẫu mục, LC-013 danh sách chọn mục (bằng chứng ở trang
  chứa thật), LC-014 lưới mục theo loại, LC-015 nạp biểu mẫu mục,
  LC-016 ghi mục chỉ trên hàng giả, LC-017 trang loại từ điển,
  LC-018 biểu mẫu loại, LC-019 cây chọn loại cha, LC-020 cây loại
  ở trang từ điển, LC-021 lưới cây loại, LC-022 nạp biểu mẫu loại,
  LC-023 ghi loại chỉ trên hàng giả. Cả 13 mục sẵn sàng kiểm tra
  đọc và thăm dò không hợp lệ; phần ghi chỉ sẵn sàng khi parent
  duyệt lớp xóa cứng hàng giả theo D1.

# Quy trình vòng 13 slice 2 — trang chủ / đăng nhập / giới thiệu premium ocean (web-base-web)

- **Nhiệm vụ:** nhánh `r13-baseweb-s2-home-login`, cây làm việc
  `~/workspace/wt-r13-s2`, nền V2.2 `fcb9e9ebb`. Chỉ sửa
  `src/app/page.tsx`, `src/app/login/**`, `src/app/gioi-thieu/**`,
  `src/components/LoginForm.tsx`, `src/components/VisitNumChart.tsx`,
  kiểm thử riêng `tests/unit/round13-s2-home-login.test.ts` và tài
  liệu này. Không tự hợp nhất, không tự đẩy mã, không đụng cây
  HO71, không chạy `next build`. Parent kiểm chứng rồi mới hợp
  nhất và đẩy mã.
- **Màu sắc chốt:** xanh biển `#073B5C` / `#0A4D73` / `#0A5C8C` /
  `#1283C3` và trắng sạch, trang trọng, nghiêm túc cho hệ thống
  thông tin bệnh viện; bỏ teal/slate/amber; vòng focus đặc rõ;
  đích chạm tối thiểu 44px (đăng nhập 48px); mọi nội dung tiếng
  Việt hiển thị đủ dấu.

## 1. Planning (lập kế hoạch)

- Nghiên cứu ứng dụng tương tự: bảng điều khiển quản trị hệ thống
  thông tin bệnh viện và hồ sơ bệnh án điện tử (Epic/Oracle
  Health, OpenMRS) dùng thẻ chỉ số có phản hồi khi di chuột, tiêu
  đề mục có vạch nhấn phân cấp, biểu đồ đường có lưới ngang, nhãn
  trục và chú thích điểm dữ liệu, chú giải khớp kiểu nét vẽ;
  đăng nhập quản trị chuẩn Okta/Azure AD có hiện/ẩn mật khẩu tại
  chỗ và lỗi nối tới trường bằng thuộc tính trợ năng.
- Rà soát hiện trạng trên nền `fcb9e9ebb`: bề mặt đã premium ocean
  từ các vòng trước, kiểm thử liên quan (dot-3396, dot-3390,
  dot-3379, dot-3387, dot-3418, dot-3419, visit-num-dot161) xanh
  58/58 trước khi sửa, nên vòng 13 đóng khoảng trống thật đo được:
  1. Ô tìm kiếm trang chủ còn vòng focus trong suốt
     `focus:ring-[#1283C3]/40` dưới ngưỡng tương phản 3:1 của chỉ
     báo focus (vòng 12 đã sửa component nhưng sót trang chủ).
  2. Đang lọc cách dùng thuốc không có lối xóa từ khóa nhanh;
     phân trang chưa là vùng điều hướng có nhãn.
  3. Biểu mẫu đăng nhập thiếu hiện/ẩn mật khẩu, ô nhập thiếu
     `id`/`name`, lỗi chưa nối tới trường cho trình đọc màn hình.
  4. Biểu đồ người khám thiếu lưới/nhãn trục tung, điểm dữ liệu
     không có chú thích, chú giải nội trú vẽ nét liền trong khi
     đường vẽ nét đứt, nhãn tháng viết tắt không dấu.
  5. Trang giới thiệu thẻ chưa có phân cấp số thứ tự/vạch nhấn,
     chip thiếu chấm trạng thái như trang đăng nhập.
- Tiêu chí hoàn thành đo được: 0 ring trong suốt trong phạm vi,
  0 teal/slate/amber, nhãn tháng và mọi chữ mới đủ dấu, đích chạm
  giữ tối thiểu 44px, kiểm thử targeted xanh, 0 dấu xung đột hợp
  nhất, diff chỉ trong phạm vi được giao, không đổi lời gọi dữ
  liệu/API/điều kiện nghiệp vụ (nút hiện mật khẩu chỉ đổi kiểu ô
  nhập tại chỗ, không gửi thêm yêu cầu).

## 2. Review (rà soát kế hoạch)

- Vai senior tự rà soát và tự phê duyệt thiết kế: vạch nhấn trái
  4px cho tiêu đề mục và vạch đỉnh thẻ giới thiệu dùng đúng accent
  đã chốt, không thêm màu mới; thẻ chỉ số đổi viền và bóng khi di
  chuột; biểu đồ giữ nguyên hai màu
  đường và dữ liệu thật, chỉ thêm lưới tint, nhãn trục định dạng
  số tiếng Việt và chú thích điểm; hiện/ẩn mật khẩu là nút
  `type="button"` có `aria-pressed` và nhãn "Hiện/Ẩn mật khẩu",
  không chạm khóa gửi lặp, đích chuyển hướng an toàn hay phiên.
- Phạm vi không chồng slice khác: không chạm `Shell.tsx`, CSS
  toàn cục, thư viện dùng chung hay trang ngoài danh sách.

## 3. Development (phát triển)

- Trang chủ: bóng hero theo token, thẻ chỉ số đổi viền/bóng khi
  di chuột, 4 tiêu đề mục có vạch nhấn, ô tìm kiếm vòng focus đặc +
  viền điều khiển, nút "Xóa từ khóa" khi đang lọc, phân trang
  thành điều hướng có nhãn và `aria-current`. Neo kiểm thử cũ
  khóa chuỗi trình bày (dot-3390/dot-3375/dot-3396) được giữ
  nguyên bằng cách chỉnh trình bày tương đương, không sửa kiểm
  thử của slice khác.
- Đăng nhập: hiện/ẩn mật khẩu tại chỗ, `id`/`name` cho hai ô
  nhập, lỗi nối bằng `aria-describedby`/`aria-invalid`; chip điểm
  chính có bóng, ghi chú dưới thẻ thành thẻ trắng viền ocean.
- Giới thiệu: vạch nhấn dưới tiêu đề, chấm trạng thái ở 3 chip,
  thẻ có số thứ tự 01–04, vạch đỉnh accent, bóng khi di chuột,
  ghi chú cuối vạch trái xanh biển chính.
- Biểu đồ: lưới ngang 5 mức + nhãn trục tung, chú thích từng
  tháng khi di chuột, điểm viền trắng, đầu/nối đường bo tròn,
  chú giải nội trú nét đứt khớp đường, nhãn "Tháng n" đầy đủ,
  nhãn trợ năng tổng số định dạng theo tiếng Việt.
- Thêm kiểm thử riêng khóa các chuẩn trên kèm quét teal/slate/
  amber và dấu xung đột trong phạm vi.

## 4. Testing (kiểm thử)

- Kiểm thử targeted nhẹ (không `next build`): tệp mới
  `round13-s2-home-login` cùng các tệp liên quan trang chủ/đăng
  nhập/biểu đồ/tiếng Việt có dấu; kết quả ghi ở báo cáo bàn giao
  kèm hash commit. Nếu đỏ, sửa trong vòng và chạy lại, không báo
  hoàn thành trên kiểm chứng đỏ.
- Kiểm tra trực tiếp trên web thật (ảnh máy tính/điện thoại,
  phiên không hết hạn) thuộc web-checker của vòng 13 sau khi
  parent hợp nhất; slice này không tự tuyên bố PASS live.

## 5. Review (rà soát kết quả)

- Đối chiếu diff từng tệp: chỉ lớp trình bày, thuộc tính trợ năng
  và nút hiện mật khẩu tại chỗ; không đổi lời gọi API, điều kiện,
  gắn kết biểu mẫu, khóa gửi lặp hay nội dung dữ liệu; tiếng Việt
  giữ đủ dấu, không thêm chữ không dấu (trừ tên riêng Viet HIS,
  Base Web, Newtouch và mã kỹ thuật).
- Quét dấu xung đột hợp nhất và màu ngoài bảng chốt cho kết quả
  0 trong phạm vi trước khi commit.

## 6. Publishing (phát hành)

- Worker commit trên nhánh riêng và báo hash kèm bằng chứng cho
  parent; parent kiểm chứng, hợp nhất, đẩy mã và xác minh từ xa,
  xóa nhánh/cây đã hợp nhất. Worker không tự hợp nhất hay đẩy mã,
  không xóa Web MVC.

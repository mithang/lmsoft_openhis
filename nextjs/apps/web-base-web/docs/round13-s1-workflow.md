# Quy trình vòng 13, slice S1 — khung giao diện xanh biển web-base-web

- **Phạm vi:** nhánh `r13-baseweb-s1-shell-ocean`, cây làm việc
  `~/workspace/wt-r13-s1`, từ nền `fcb9e9ebb` của `V2.2`. Chỉ sửa
  `src/components/Shell.tsx`, `src/app/layout.tsx`,
  `src/app/globals.css`, kiểm tra riêng
  `tests/unit/round13-s1-shell-ocean.test.ts` và tài liệu này, đều
  trong `nextjs/apps/web-base-web`. Không hợp nhất, không đẩy mã,
  không đụng cây HO71, không dựng bản Next.js (cổng bộ nhớ dành cho
  agent kiểm tra web trực tiếp).
- **Quy trình bắt buộc:** Planning → Review → Development →
  Testing → Review → Publishing.

## 1. Planning (lập kế hoạch)

- Rà soát hiện trạng sau vòng 12: thanh bên xanh biển đậm
  `#073B5C` về `#0A4D73`, mục đang chọn `#0A5C8C` chữ trắng, thanh
  trên cùng trắng có đường dẫn phân cấp, điều hướng nhanh điện
  thoại cố định dưới cùng cao 56px, vùng bấm khung tối thiểu 44px,
  vòng tiêu điểm 3px, vùng an toàn thiết bị đã có tác dụng thật.
  Mẫu tham chiếu là khung quản trị cố định của hệ thống thông tin
  bệnh viện và hồ sơ bệnh án điện tử: một màu nhấn xanh biển,
  trắng sạch, nghiêm túc, nhãn chữ rõ, trạng thái kèm chữ không
  chỉ dựa vào màu, thanh trạng thái cuối trang neo ngữ cảnh.
- Khoảng trống đo được trong mã hiện tại:
  1. Khung chưa có thanh trạng thái cuối trang: cuối mỗi trang
     quản trị không có tên cổng, mục đang xem hay nhắc nghiệp vụ,
     khác thói quen khung quản trị hệ thống bệnh viện.
  2. Danh mục điều hướng điện thoại (mục mở/đóng) giữ nguyên
     trạng thái mở sau khi chuyển trang phía máy khách, đẩy nội
     dung chính xuống dưới toàn bộ mục điều hướng.
  3. Trình duyệt di động tự nhận diện chuỗi dạng số thành liên
     kết gọi điện/thư điện tử, nên mã khoa, mã thuốc, mã cơ sở
     hiển thị trong cổng quản trị có thể bị biến thành liên kết
     ngoài ý muốn.
  4. Chưa khai cách bàn phím ảo xử lý khung nhìn trên điện thoại,
     nên bàn phím có thể phủ lên thanh điều hướng nhanh cố định
     và nút lưu cuối biểu mẫu.
- Tiêu chí hoàn thành đo được: thanh trạng thái cuối trang hiện
  tên cổng, mục đang xem kèm nhóm, chấm trạng thái phiên kèm chữ
  và nhắc kiểm tra mã/tên trước khi lưu, toàn bộ tiếng Việt đủ
  dấu; danh mục điện thoại tự đóng khi đường dẫn đổi; đệm dưới
  tránh thanh điều hướng nhanh chuyển sang khối cuối trang nên
  không còn khoảng trống lớn và không che nội dung; tương phản
  chữ đạt AA; kiểm tra targeted xanh; CSS ngoặc cân bằng, chú
  thích đóng đúng, dấu xung đột bằng 0; không đổi menu, đường
  dẫn, logic phiên hay dữ liệu.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt: giữ nguyên bảng màu xanh biển
  `#073B5C`/`#0A4D73`/`#0A5C8C`/`#1283C3` trên trắng sạch nghiêm
  túc; `#1283C3` chỉ làm vạch trang trí trên đỉnh thanh trạng
  thái, chữ nhỏ dùng `#476274` và `#073B5C` đạt AA trên trắng và
  `#F4F9FC`. Không thêm mục điều hướng, không đổi đường dẫn, logic
  phiên hay dữ liệu thật; thanh trạng thái chỉ đọc mục hiện tại
  đã tính sẵn cho đường dẫn phân cấp.
- Quyết định tự quyết ghi tại đây: đệm dưới điện thoại chuyển từ
  nội dung chính sang thanh trạng thái (khối cuối khung) bằng lớp
  CSS vòng 13 đặt sau các lớp trước, giữ nguyên khai báo cũ cho
  các kiểm tra vòng trước; tắt tự nhận diện số điện thoại, thư
  điện tử và địa chỉ vì cổng quản trị hiển thị nhiều mã dạng số;
  bàn phím ảo thu hẹp khung nhìn (`resizes-content`) thay vì phủ
  nội dung. Lớp CSS mới chỉ nhắm selector họ khung giao diện và
  chỉ dùng màu đã duyệt để không làm đỏ kiểm tra các vòng trước
  quét phần CSS nối thêm.

## 3. Development (phát triển)

- `Shell.tsx`: thêm thanh trạng thái cuối trang
  (`his-footer`, nhãn đọc màn hình "Thông tin cổng quản trị") gồm
  tên cổng, mục đang xem kèm nhóm, chấm trạng thái phiên kèm chữ
  "Phiên đăng nhập đang hoạt động" và nhắc "Dữ liệu hiển thị lấy
  từ hệ thống gốc — kiểm tra mã và tên trước khi lưu thay đổi.";
  danh mục điều hướng điện thoại gắn tham chiếu và tự đóng trong
  hiệu ứng theo đường dẫn hiện tại.
- `layout.tsx`: `formatDetection` tắt tự nhận diện số điện thoại,
  thư điện tử, địa chỉ; `viewport.interactiveWidget` là
  `resizes-content`; giữ nguyên `viewportFit: 'cover'`, màu chủ
  đề `#073B5C`, không khóa phóng to.
- `globals.css`: lớp vòng 13 cho `.his-footer` (nền trắng chuyển
  `#F4F9FC`, vạch nhấn xanh biển, bóng mềm), đệm dưới điện thoại
  chuyển sang thanh trạng thái, gọn đệm ngang ở bề rộng hẹp, giảm
  chuyển động, tương phản cưỡng bức và ẩn khi in.
- Kiểm tra riêng `tests/unit/round13-s1-shell-ocean.test.ts` khóa
  các điểm trên kèm tương phản AA, ngoặc CSS cân bằng, chú thích
  đóng đúng và dấu xung đột bằng 0.

## 4. Testing (kiểm tra)

- Chạy kiểm tra targeted bằng Vitest cho kiểm tra riêng của slice
  cùng các kiểm tra khung giao diện vòng trước liên quan
  (dot-3357, dot-3379, dot-3390, dot-3396, dot-3410, dot-3422) để
  chắc lớp CSS nối thêm không làm đỏ vòng trước; không dựng bản
  Next.js theo phân công cổng bộ nhớ cho agent kiểm tra web.
- Kết quả ghi ở mục 6 sau khi chạy thật; không ghi đạt khi chưa
  chạy.

## 5. Review (rà soát sau phát triển)

- Rà soát lại phạm vi tệp đã sửa đúng danh sách được giao, không
  tệp ngoài phạm vi, không đụng HO71; quét dấu xung đột và cân
  bằng ngoặc/chú thích CSS; kiểm tra tiếng Việt hiển thị trong
  phạm vi đủ dấu; đối chiếu màu lớp mới với bảng màu xanh biển đã
  duyệt và các kiểm tra vòng trước quét phần CSS nối thêm.
- Rủi ro còn lại: chưa kiểm tra trực tiếp trên web thật và chưa
  chụp màn hình máy tính/điện thoại trong slice này (cổng bộ nhớ
  và kiểm tra trực tiếp thuộc agent kiểm tra web của vòng);
  thanh trạng thái và đệm dưới cần được xác nhận trực quan ở
  bước kiểm tra trực tiếp trước khi coi vòng hoàn thành.

## 6. Publishing (phát hành trong phạm vi slice)

- Cam kết mã trên nhánh `r13-baseweb-s1-shell-ocean` với thông
  điệp tiếng Việt đủ dấu; không hợp nhất vào `V2.2`, không đẩy
  mã — việc hợp nhất, đẩy và kiểm tra trực tiếp thuộc điều phối
  vòng. Mã băm cam kết và kết quả kiểm tra được báo trong báo cáo
  bàn giao của slice.

# Quy trình vòng 12, slice 6 — khung giao diện xanh biển và khả năng tiếp cận

- **Phạm vi:** `dot-3422-baseweb-ocean-shell-a11y`, cây làm việc
  `wt-baseweb-r12-s6`, từ nền `26670d244`. Chỉ sửa
  `src/app/globals.css`, `src/app/layout.tsx`,
  `src/components/Shell.tsx`, kiểm tra liên quan và tài liệu này,
  đều trong `nextjs/apps/web-base-web`. Không hợp nhất, không đẩy
  mã, không mở agent con, không đụng cây HO71.
- **Quy trình bắt buộc:** Planning → Review → Development →
  Testing → Review → Publishing.

## 1. Planning (lập kế hoạch)

- Rà soát hiện trạng sau các vòng trước: thanh bên xanh biển đậm
  `#073B5C` về `#0A4D73`, mục đang chọn `#0A5C8C` chữ trắng, thanh
  trên cùng trắng có đường dẫn phân cấp, điều hướng nhanh điện
  thoại cố định dưới cùng cao 56px, mục điều hướng thanh bên cao
  tối thiểu 44px. Mẫu tham chiếu là khung quản trị cố định của
  hệ thống thông tin bệnh viện và hồ sơ bệnh án điện tử: một màu
  nhấn xanh biển, trắng sạch, nghiêm túc, nhãn chữ rõ kèm biểu
  tượng, trạng thái không chỉ dựa vào màu.
- Khoảng trống đo được trong mã hiện tại:
  1. Liên kết bỏ qua điều hướng khi nhận tiêu điểm chỉ cao theo
     đệm dọc nhỏ, dưới 44px.
  2. Liên kết Trang chủ trong đường dẫn phân cấp chưa có chiều
     cao tối thiểu 44px, vùng bấm nhỏ trên điện thoại.
  3. Thương hiệu ở đầu thanh bên chưa bấm được về trang chủ, khác
     mẫu khung quản trị thường gặp.
  4. `viewport` chưa khai `viewportFit: 'cover'` nên các đệm vùng
     an toàn `env(safe-area-inset-*)` ở thanh điều hướng dưới
     không có tác dụng thật trên thiết bị có tai thỏ.
  5. Chưa có lớp bảo vệ tràn ngang ở cấp khung, vòng tiêu điểm
     trong khung còn 2px, thanh điều hướng dưới chưa đệm vùng an
     toàn hai bên, chuyển động của liên kết điều hướng chưa tắt
     theo `prefers-reduced-motion`.
- Tiêu chí hoàn thành đo được: mọi vùng bấm của khung cao tối
  thiểu 44px (điều hướng nhanh 56px), vòng tiêu điểm rõ trên nền
  sáng và nền xanh biển đậm, tương phản chữ đạt AA, không tràn
  ngang ở bề rộng 390px theo cấu trúc linh hoạt theo bề rộng và
  lớp bảo vệ tràn,
  tiếng Việt hiển thị đủ dấu, kiểm tra targeted xanh, CSS ngoặc
  cân bằng, chú thích đóng đúng, dấu xung đột bằng 0.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt: giữ nguyên bảng màu xanh biển và
  trắng sạch nghiêm túc, không đổi menu, đường dẫn, logic phiên
  hay dữ liệu; `#1283C3` chỉ làm vạch trang trí và vòng tiêu điểm
  thành phần giao diện, chữ nhỏ luôn dùng màu đạt AA. Thương
  hiệu thành liên kết về trang chủ kèm nhãn đọc màn hình rõ
  nghĩa, không thêm mục điều hướng mới. Lớp CSS mới chỉ nhắm
  selector họ khung giao diện để không chồng slice bảng và biểu
  mẫu.
- Quyết định tự quyết ghi tại đây: dùng `overflow-x: clip` thay
  vì `hidden` để không tạo vùng cuộn mới làm hỏng thanh trên
  cùng dính; vòng tiêu điểm khung nâng lên 3px, trong thanh điều
  hướng dưới đặt lệch âm để không tràn ra ngoài khung.

## 3. Development (phát triển)

- `Shell.tsx`: liên kết bỏ qua điều hướng và liên kết đường dẫn
  phân cấp đạt 44px, thương hiệu bấm về trang chủ, nhãn điều
  hướng nhanh tăng lên 12px, mục hiện tại của đường dẫn phân cấp
  có thuộc tính tiêu đề khi bị cắt ngắn.
- `layout.tsx`: thêm `viewportFit: 'cover'` để vùng an toàn có
  tác dụng thật, vẫn không khóa phóng to.
- `globals.css`: lớp `dot-3422` cuối tệp gồm bảo vệ tràn ngang,
  chiều cao tối thiểu vùng bấm của khung, vòng tiêu điểm 3px,
  đệm vùng an toàn, thanh trên cùng chuyển sắc trắng về xanh
  nhạt, tắt chuyển động theo yêu cầu giảm chuyển động, màu hệ
  thống khi tương phản cưỡng bức và in ấn trả nền trắng.

## 4. Testing (kiểm thử)

- Kiểm tra targeted mới khóa các tiêu chí trên, gồm quét chú
  thích và ngoặc CSS, phân tích PostCSS, tương phản AA tính bằng
  công thức WCAG cho các cặp chữ của khung.
- Chạy thêm các kiểm tra khung, CSS xanh biển và biểu tượng liên
  quan để chắc chắn không hồi quy. Bản dựng đầy đủ do controller
  chạy theo cổng bộ nhớ dùng chung; slice này không tự dựng khi
  chưa qua cổng và không lấy ảnh cũ thay bằng chứng.

## 5. Review (rà soát sau kiểm thử)

- Đối chiếu diff đúng phạm vi đã chốt, kiểm tra dấu xung đột,
  ngoặc CSS và chú thích đóng đúng trước khi báo cáo. Phần chưa
  chứng minh trực tiếp trên web thật phải ghi rõ là chưa chứng
  minh, không suy diễn thành đạt.

## 6. Publishing (phát hành)

- Chỉ commit trên nhánh slice kèm báo cáo mã băm và bằng chứng
  cho parent. Parent kiểm chứng, hợp nhất và đẩy mã; worker
  không tự hợp nhất, không tự đẩy mã, không xóa Web MVC.

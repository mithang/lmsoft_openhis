# Tích hợp mẫu 3 — web-base-hosp

## Quyết định chuẩn

- Mẫu 3 do người dùng chọn: thanh trên xanh đậm, menu ngang không
  sidebar, trắng nghiêm túc, một màu xanh, nội dung trải hết chiều
  ngang (bỏ giới hạn chiều rộng gom giữa).
- Màu xanh duy nhất là `#003087` (mẫu gốc NHS + TrakCare: thanh trên
  `#003087`, liên kết `#005EB8`, nền `#F0F4F5`, viền `#D8DDE0`,
  chữ `#212B32`, chữ phụ `#4C6272`). `#00215C` chỉ là sắc đậm hơn
  khi di chuột qua nút chính, không phải màu nhấn thứ hai.
- Bằng chứng mẫu gốc: `mau-3.html` và `nghien-cuu-va-5-mau.md` trong
  thư mục nghiên cứu mẫu giao diện (thanh trên `#003087`, liên kết
  `#005eb8`, nền `#f0f4f5`, viền `#d8dde0`, chữ `#212b32`).

## Xung đột ngữ nghĩa đã giải khi tích hợp 6 lát

1. Hai hệ xanh: lát S1/S2 dùng `#003087`, lát S4/S5/S6 còn xanh biển
   cũ (`#073B5C` và họ màu đi kèm), S3 dùng `#0A4D73`. Đã quét toàn
   bộ họ xanh cũ về `#003087`/`#00215C` trong mã nguồn, tài liệu quyết
   định, manifest, biểu tượng SVG và sinh lại biểu tượng PNG/ICO
   (thập trắng trên nền `#003087`).
2. Di chuột nút chính trùng màu nền sau khi quét màu: đổi sang sắc
   đậm hơn `#00215C`.
3. Bề mặt còn sót mẫu cũ: trang lỗi/không tìm thấy/không có quyền,
   khung chờ tải trang và lỗi toàn cục bỏ nền chuyển màu, thẻ gom
   giữa và họa tiết trang trí; chuyển sang thẻ trắng hết chiều ngang,
   vạch trên xanh đậm (đỏ sẫm cho lỗi), nút chính phẳng.
4. Lớp CSS toàn cục còn bộ chọn chuyển màu của các đợt cũ chưa được
   lát S1 phủ: thêm khối cuối tệp làm phẳng các bộ chọn đó (đầu trang,
   trạng thái rỗng, nút phụ/nguy hiểm, đầu/chân hộp thoại, thẻ chi
   tiết, thẻ kính, ô nhập, bảng đổi mật khẩu, đường phân cách) và bổ
   sung quy tắc in đen trên trắng, không bóng.
5. Kính mờ còn sót: bỏ `backdrop-blur` trong TSX và thanh hành động
   phân quyền chuyển sang trắng đặc, không mờ, không bóng lớn.
6. Nút dùng chung `AppButton` (gói ui-web): vòng tập trung và chữ nút
   mờ đổi từ `#0a5c8c` về `#003087` để khớp một màu xanh.
7. Chữ phụ/placeholder/icon màu slate-400 (tương phản thấp) nâng lên
   slate-500; bảng nhân viên bổ sung vùng cuộn ngang có tên tiếng
   Việt cho bàn phím và trình đọc màn hình.
8. Chú thích CSS tổ chức chứa chuỗi đóng chú thích sớm (`.tc5-*/`)
   làm phần còn lại thành CSS rác: đã sửa cách viết, ngoặc và chú
   thích cân bằng.

## Kiểm thử

- Kiểm thử mẫu 3 của 6 lát: 51/51 đạt.
- Kiểm thử premium/ocean cũ (38 tệp): 349/349 đạt sau khi cập nhật
  khẳng định từ chuyển màu/sidebar/thẻ nhiều màu sang chuẩn mẫu 3
  (không xóa kiểm thử, giữ số lượng bài kiểm tra).
- Kiểm thử liên quan ngoài nhóm premium/ocean (shell, biểu tượng,
  thông báo, giường bệnh, bảng/form, biểu ngữ, khung cuộn, token):
  11 tệp, 73/73 đạt.
- Kiểm tra kiểu TypeScript toàn ứng dụng: còn lỗi cũ trong các tệp
  kiểm thử dot-2633/2688/2707/2787/2792/2801/2833/2869/3031/3045,
  không nằm trong tệp đã sửa ở đợt tích hợp này; heap 1024 MB bị hết
  bộ nhớ, heap 1536 MB chạy xong và báo các lỗi cũ trên.
- Không còn dấu vết xung đột hợp nhất; ngoặc và chú thích CSS cân
  bằng ở mọi tệp CSS đã chạm.

## Còn tồn đọng

- Một số sắc xanh nhạt pha loãng (nền/viền tint) còn lại ở vài màn;
  màu hổ phách/đỏ/xanh lá giữ cho cảnh báo, lỗi và thành công.
- Một số CSS phạm vi hẹp còn đầu bảng xanh đậm nhưng lớp toàn cục
  phủ đầu bảng xám nhạt; hiển thị cuối cùng theo lớp toàn cục.
- Chưa chạy toàn bộ 1014 tệp kiểm thử đơn vị và chưa dựng bản sản
  xuất/chụp màn hình trực tiếp trong đợt tích hợp này (giới hạn bộ
  nhớ máy ảo); cần vòng kiểm tra trực tiếp trên web thật trước khi
  trình diễn.

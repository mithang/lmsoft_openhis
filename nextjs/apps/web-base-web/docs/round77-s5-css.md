# Vòng 77 S5 — CSS mẫu 3 web-base-web

Nền: `30a2c33b1`. Phạm vi đúng ba tệp: `src/app/globals.css`,
`tests/unit/round77-s5-css.test.ts`, tài liệu này. Mẫu 3 giữ nguyên:
thanh trên xanh đậm `#003087`, menu ngang trắng, không thanh bên, nội
dung trải hết màn hình, trắng trong nghiêm túc, một màu xanh, không
chuyển màu. Lớp vòng 77 đặt cuối `globals.css`, không thêm mã màu mới
(chỉ token mẫu 3, màu hệ thống và thuộc tính ngắt trang, chuyển động,
cỡ chữ; mã màu trong lớp mới chỉ nằm ở bộ chọn khớp lớp tiện ích tại
chỗ).

Quy trình sáu bước: Planning (rà năm chế độ hiển thị đối chiếu lớp
vòng 62–76 và đếm nơi dùng thật trong `src`), Review (senior tự phê
duyệt năm khiếm khuyết còn sót dưới đây, loại các ứng viên đã đúng như
vùng chọn chữ, con trỏ nhập liệu, vùng cuộn dọc khi in), Development
(lớp CSS cuối tệp), Testing (test đỏ trước, targeted sau sửa), Review
(ngoặc, chú thích, CJK, một xanh), Publishing thuộc parent (worker
không merge, không push, không build).

## Khiếm khuyết thật đã sửa

1. **Tương phản cưỡng bức (`forced-colors`)**: vòng 64 mới trả màu
   nhấn xám hệ thống cho ô tích và ô chọn tròn đang tắt; ô đang bật
   vẫn mang màu nhấn một xanh khai tại chỗ (5 nơi `accent-[#003087]`)
   và lớp nền trong nội dung chính, dấu tích xanh cố định khó thấy
   trên nền hệ thống tối, thanh trượt đang tắt chưa có màu nhấn xám.
   Nay ô tích, ô chọn tròn và thanh trượt đang bật nhận màu nhấn
   `Highlight` như vùng chọn chữ và vòng tiêu điểm, thanh trượt tắt
   nhận `GrayText` như ô tắt khác; ô tắt theo `aria-disabled` giữ màu
   nhấn xám vòng 64.
2. **Tăng tương phản (`prefers-contrast: more`)**: vòng 76 đã đậm chữ
   và viền tắt theo `aria-disabled`, nhưng nền tắt khai kèm tiền tố
   `aria-disabled` (19 nơi, gồm 5 nơi cưỡng bức mức cao nhất), nền di
   chuột trên điều khiển tắt (13 nơi) và nền chỉ đọc (2 nơi) vẫn xám
   rất nhạt lệch nhẹ khỏi trắng. Nay đậm về xám tiêu đề mẫu 3
   (`--his-mau3-header-grey`, chữ chính trên nền đó 12,21:1, chữ một
   xanh 10,03:1 như vòng 76 đã đo); di chuột trên điều khiển tắt giữ
   nguyên nền tắt đã đậm, không sáng lên như đang bật.
3. **In ấn**: bảng đã bỏ bề rộng tối thiểu và mở vùng cuộn khi in từ
   trước, nhưng ô dữ liệu giới hạn bề rộng tối đa 240px (1 nơi) và
   nhãn lỗi giới hạn 10rem (1 nơi) trong nội dung chính vẫn bó cột
   hẹp trên giấy. Nay cả hai mở hết khổ giấy khi in.
4. **Giảm chuyển động (`prefers-reduced-motion`)**: vòng 74–76 đã rút
   phần tử giả trong trang, lớp nền hộp thoại và chuyển cảnh xem,
   chưa chạm cặp ảnh chứa ảnh cũ và ảnh mới của chuyển cảnh xem cùng
   phụ đề video. Nay rút cả thời lượng, độ trễ và số vòng lặp của
   hai nhóm đó, tách nhóm theo mức hỗ trợ để trình duyệt không hiểu
   một phần tử giả không bỏ cả khối.
5. **Chống phóng to di động (iOS-zoom)**: lớp vòng 73 ghim mọi ô nhập
   về đúng 16px trên thiết bị có con trỏ thô, vòng 76 mới khôi phục
   chữ lớn 18px khai tại chỗ, nên ô nhập khai chữ rất lớn 20px vẫn bị
   thu nhỏ dù đã trên ngưỡng phóng to. Nay khôi phục đúng 20px cho ô
   nhập, ô chọn, vùng chữ, vùng sửa trực tiếp và vùng nhập khai bằng
   vai trò truy cập, cả cỡ khai theo khổ `sm` từ 640px; máy tính chỉ
   có chuột giữ nguyên mọi cỡ chữ.

## Kiểm chứng

- Test viết trước, chạy đỏ trên nền chưa sửa: 6 fail / 3 pass.
- Sau sửa, targeted vòng 75–77 S5 CSS: 27/27 pass (9 test mỗi vòng).
  Không build theo phân công.
- Ngoặc nhọn cân bằng 680/680 (cả thô và sau khi bỏ chú thích), chú
  thích đóng đúng 231/231, không sót `*/` ngoài chú thích: khóa trong
  test và đếm trực tiếp.
- Audit toàn `src` (166 tệp ts, tsx, css): 0 CJK, 0 ký tự thay thế;
  `globals.css` chuẩn NFC, mọi chuỗi `content` rỗng: khóa trong test.
- Không merge, không push, không đăng nhập, không ghi dữ liệu, không
  chạm `Shell.tsx`, không HO71. Kiểm tra trực quan trên web thật
  thuộc web-checker của controller.

## Residual

- Cỡ chữ rất lớn 20px hiện chỉ khai cho tiêu đề trong `src` (7 nơi
  `text-xl`, 0 nơi `sm:text-xl`), chưa có ô nhập dùng thật; hàng rào
  mục 5 là phòng ngừa cùng tiền lệ vòng 76 với chữ lớn 18px, chưa
  được chứng minh trên ô nhập thật.
- Phụ đề video và thanh trượt chưa có nơi dùng thật trong `src`; quy
  tắc mục 1 (phần thanh trượt) và mục 4 (phần phụ đề) là lớp nền
  phòng ngừa, chưa kiểm chứng trực quan.
- Chưa kiểm chứng trực quan trên web thật (forced-colors,
  prefers-contrast, in ấn, reduced-motion, cảm ứng) — thuộc
  web-checker; targeted test chỉ khóa văn bản CSS và số nơi dùng.

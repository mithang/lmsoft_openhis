# Vòng 70 S5 — CSS mẫu 3 web-base-web

Nền: `f38561ccd`. Phạm vi đúng ba tệp: `src/app/globals.css`,
`tests/unit/round70-s5-css.test.ts`, tài liệu này. Mẫu 3 giữ nguyên:
thanh trên xanh đậm `#003087`, menu ngang trắng, không thanh bên, nội
dung trải hết màn hình, trắng trong nghiêm túc, một màu xanh, không
chuyển màu. Lớp vòng 70 đặt cuối `globals.css`, không thêm mã màu mới
(chỉ token mẫu 3 và đen in ấn).

## Khiếm khuyết thật đã sửa

1. **Tương phản cưỡng bức (`forced-colors`)**: nhóm đang xem trên menu
   ngang chỉ phân biệt bằng vạch bóng đổ lồng trong 4px và độ đậm chữ;
   hệ thống loại bỏ bóng đổ nên vạch mất hẳn, nhóm đang xem trông như
   nhóm thường (mục đang xem và điều hướng nhanh đã có gạch chân từ
   vòng 61, nhưng tiêu đề nhóm thì chưa). Nay gạch chân dày 3px theo
   màu chữ hệ thống thay vạch bóng đổ; chữ chỉ dành cho trình đọc màn
   hình giữ nguyên.
2. **Tăng tương phản (`prefers-contrast: more`)**: đóng phần còn sót
   vòng 69 — 8 phần tử khung chủ đích bỏ viền để dựa vào vòng ring
   2px. Tiện ích bỏ viền chỉ đặt viền trong suốt, nên lớp này dựng lại
   viền thật 3px đúng màu và phía lệch của vòng ring tại chỗ: vàng
   tiêu điểm trên thanh xanh đậm (1 nơi), trắng vẽ vào trong trên
   thanh xanh đậm (1 nơi), một xanh mẫu 3 vẽ vào trong ở menu và điều
   hướng nhanh (4 nơi), một xanh mẫu 3 lệch ra ngoài ở đường dẫn phân
   cấp và chân trang (2 nơi). Ngoài ra viền ô bảng khai bằng tiện ích
   tùy biến mức cao nhất tại chỗ (ô thân bảng 8 nơi, ô đầu bảng 7 nơi)
   không khớp tên lớp viền nhạt vòng 66 và cũng thắng mọi quy tắc
   thường, nên vẫn nhạt khi tăng tương phản; nay khai cùng mức cao
   nhất với bộ chọn nặng hơn, đậm về viền điều khiển mẫu 3.
3. **In ấn**: viền ô bảng nhạt đó gần như mất trên giấy trắng nên hàng
   và cột mất ranh giới, trong khi viền dưới đầu bảng đã trả về đen từ
   trước. Nay viền ô đầu và thân bảng trả về đen cùng mức cao nhất;
   nền xám đầu bảng và hàng vẫn không in như trước.

Đã rà và không sửa vì đã đúng: chữ ô nhập 16px chống phóng to di động
(vòng 61, 62, 68, gồm `any-pointer: coarse`; đăng nhập chỉ có ô nhập
thường, không ô chọn hay vùng chữ ngoài phạm vi), giảm chuyển động gồm
cả độ trễ (vòng 44, 68; không cuộn mượt bằng mã trong `src`), tiêu
điểm hệ thống khi tương phản cưỡng bức (vòng 56), chấm trạng thái và
vòng quay tải (vòng 69), tự điền, chữ gợi ý, vùng chọn chữ, ô lỗi, ô
chỉ đọc, điều khiển tắt (vòng 56, 62–67).

## Kiểm chứng

- Test viết trước, chạy đỏ: 4 fail / 3 pass trên nền chưa sửa.
- Sau sửa, targeted `round70-s5-css`: 7/7 pass. Chạy kèm test CSS vòng
  61–69: 71 pass, 1 fail duy nhất là khẳng định đỏ sẵn của vòng 68
  (đếm `border border-red-200` trong `src`, nay 0; đã ghi residual từ
  vòng 69, lớp vòng 70 không chạm `src`).
- Ngoặc nhọn cân bằng 566/566, chú thích đóng đúng 193/193, không sót
  `*/` ngoài chú thích: khóa trong test và đếm trực tiếp.
- `globals.css` không CJK, không ký tự thay thế, chuẩn NFC, mọi chuỗi
  `content` rỗng: khóa trong test. Audit toàn `src`: 0 CJK.
- Không merge, không push, không đăng nhập, không ghi dữ liệu. Việc
  kiểm tra trực quan trên web thật thuộc web-checker của controller.

## Residual

- Vòng quay họ CRUD trong bảng có tiện ích cưỡng bức mức cao nhất tại
  chỗ (`!border-color`) nên quy tắc tăng tương phản ở lớp nền không
  thắng được ở đúng vị trí đó (residual vòng 69, giữ nguyên).
- Test CSS vòng 68 đỏ sẵn ở một khẳng định đếm nơi dùng
  `border border-red-200` trong `src` (nay 0); sửa test vòng cũ nằm
  ngoài phạm vi ba tệp của S5.
- Viền ô bảng khi in trả về đen thay vì giữ xám nhạt để tôn trọng lựa
  chọn in nền của người dùng; không dùng `print-color-adjust: exact`.

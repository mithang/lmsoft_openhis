# Vòng 69 S5 — CSS mẫu 3 web-base-web

Nền: V2.2 `b069a0668`. Phạm vi đúng ba tệp: `src/app/globals.css`,
`tests/unit/round69-s5-css.test.ts`, tài liệu này. Mẫu 3 giữ nguyên:
thanh trên xanh đậm `#003087`, menu ngang trắng, không thanh bên, nội
dung trải hết màn hình, trắng trong nghiêm túc, một màu xanh, không
chuyển màu. Lớp vòng 69 đặt cuối `globals.css`, không thêm mã màu mới
(chỉ token mẫu 3, màu hệ thống, đen và trắng in ấn).

## Khiếm khuyết thật đã sửa

1. **Tương phản cưỡng bức (`forced-colors`)**: vòng 61 mới trả màu hệ
   thống cho chấm trạng thái họ `his-` ở chân trang. Chấm khai thẳng
   lớp tiện ích tại chỗ — chấm tròn xanh (27 nơi) và đỏ (3 nơi) trang
   chủ, chấm xám trang đăng nhập (3 nơi), chấm vuông tài khoản khóa
   (1 nơi) — bị hệ thống cưỡng bức nền về màu nền nên biến mất. Nay
   chấm thường đặc `CanvasText`, chấm nguy hiểm rỗng ruột `Canvas`
   viền `CanvasText` dày 2px, phân biệt bằng đặc và rỗng chứ không dựa
   vào màu; luôn kèm chữ trạng thái kề bên. Huy hiệu chữ trắng không
   mang lớp tròn/vuông nhỏ này nên không bị chạm tới. Vòng quay tải hai
   họ (`.his-crud-spinner`, `animate-spin`) bị cưỡng bức mọi phía viền
   về cùng một màu nên cung quay mất dấu; nay vòng nền `GrayText`, cung
   trên `CanvasText`.
2. **Tăng tương phản (`prefers-contrast: more`)**: chữ, viền, vùng
   chọn và viền cảnh báo đã đậm lên ở vòng 62, 66, 67, 68, nhưng viền
   tiêu điểm bàn phím của 154 điều khiển vẫn chỉ dày 2px theo tiện ích
   tại chỗ, mỏng hơn viền nền 3px của mẫu 3. Nay chỉ nâng
   `outline-width` lên 3px, giữ nguyên kiểu và màu viền tại chỗ (kể cả
   viền vàng trên thanh xanh đậm, viền đỏ ô lỗi); 8 phần tử chủ đích
   bỏ viền để dựa vào vòng ring được loại ra. Vòng quay tải đậm vòng
   nền về viền điều khiển mẫu 3, cung trên giữ một xanh qua token.
3. **In ấn**: vòng quay họ CRUD đã ẩn khi in từ trước, nhưng vòng quay
   của trạng thái tải chung (`animate-spin`, 1 nơi) không mang lớp họ
   đó nên còn in thành vòng tròn trống cạnh chữ đang tải; nay ẩn như
   họ CRUD, chữ đang tải vẫn in làm ngữ cảnh. Chấm trạng thái tại chỗ
   mất hẳn khi trình duyệt không in nền; nay chấm thường nền đen viền
   đen 1px, chấm nguy hiểm rỗng ruột viền đen 2px, nên viền vẫn giữ
   dấu chấm trên giấy và độ dày viền phân biệt hai trạng thái.

Đã rà và không sửa vì đã đúng: chữ ô nhập 16px chống phóng to di động
(vòng 61, 62, 68, gồm `any-pointer: coarse`), giảm chuyển động gồm cả
độ trễ (vòng 44, 68), tiêu điểm hệ thống khi tương phản cưỡng bức
(vòng 56), biểu đồ đường theo màu hệ thống (vòng 68), tự điền, chữ gợi
ý, vùng chọn chữ, ô lỗi, ô chỉ đọc, điều khiển tắt (vòng 56, 62–65).

## Kiểm chứng

- Test viết trước, chạy đỏ: 4 fail / 3 pass trên nền chưa sửa.
- Sau sửa, targeted `round69-s5-css`: 7/7 pass. Chạy kèm test CSS các
  vòng trước để chắc lớp mới không phá khóa cũ (kết quả ở báo cáo
  commit).
- Ngoặc nhọn cân bằng, chú thích đóng đúng, không sót `*/` ngoài chú
  thích: khóa trong test, số đếm ở báo cáo commit.
- `globals.css` không CJK, không ký tự thay thế, chuẩn NFC, mọi chuỗi
  `content` rỗng: khóa trong test. Audit toàn `src` 0 CJK ở báo cáo
  commit.
- Không merge, không push, không đăng nhập, không ghi dữ liệu. Việc
  kiểm tra trực quan trên web thật thuộc web-checker của controller.

## Residual

- 8 phần tử bỏ viền tiêu điểm để dựa vào vòng ring 2px (khung Shell)
  giữ nguyên khi tăng tương phản; muốn dày vòng ring phải sửa tại chỗ
  ngoài phạm vi tệp này.
- Vòng quay họ CRUD trong bảng có tiện ích cưỡng bức mức cao nhất tại
  chỗ (`!border-color`) nên quy tắc tăng tương phản ở lớp nền không
  thắng được ở đúng vị trí đó; tương phản cưỡng bức vẫn do hệ thống
  cưỡng bức màu. Sửa triệt để cần chạm component, ngoài phạm vi S5.
- Test CSS vòng 68 đỏ sẵn trên nền `b069a0668` ở một khẳng định đếm
  nơi dùng `border border-red-200` trong `src` (nay 0, hộp cảnh báo
  đăng xuất đã đổi kiểu ở lát khác); lớp vòng 69 không chạm `src` nên
  không gây ra, và sửa test vòng cũ nằm ngoài phạm vi ba tệp của S5.
- Chấm trạng thái khi in không dùng `print-color-adjust: exact` để
  tôn trọng lựa chọn in nền của người dùng; viền đen là dấu bảo đảm
  trên giấy.

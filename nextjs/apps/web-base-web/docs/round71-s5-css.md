# Vòng 71 S5 — CSS mẫu 3 web-base-web

Nền: `01b95e5d2`. Phạm vi đúng ba tệp: `src/app/globals.css`,
`tests/unit/round71-s5-css.test.ts`, tài liệu này. Mẫu 3 giữ nguyên:
thanh trên xanh đậm `#003087`, menu ngang trắng, không thanh bên, nội
dung trải hết màn hình, trắng trong nghiêm túc, một màu xanh, không
chuyển màu. Lớp vòng 71 đặt cuối `globals.css`, không thêm mã màu mới
(chỉ token mẫu 3, màu hệ thống và đen in ấn).

## Khiếm khuyết thật đã sửa

Cả ba đều quanh biểu đồ lượt khám (`VisitNumChart`), phần còn sót của
vòng 68 (đường biểu đồ khi tương phản cưỡng bức) và vòng 69 (chấm
trạng thái):

1. **Tương phản cưỡng bức (`forced-colors`)**: vạch chú giải nét liền
   là nền xanh của `span` không bo góc (2 nơi: thẻ tổng ngoại trú và
   chip chú giải) nên quy tắc chấm tròn/vuông vòng 69 không chạm tới;
   hệ thống cưỡng bức nền về màu nền nên vạch biến mất, chỉ còn vạch
   nét đứt kề bên để đối chiếu hai chuỗi dữ liệu. Nay vạch nét liền
   đặc màu chữ hệ thống, vạch nét đứt xám hệ thống, khớp cặp màu hai
   đường biểu đồ vòng 68 đã trả về; chữ chú giải giữ nguyên.
2. **Tăng tương phản (`prefers-contrast: more`)**: nhãn tháng/trục
   (thuộc tính trình bày `fill` xám phụ, 3 nơi khai) và lưới biểu đồ
   (`stroke` viền nhạt) không khớp quy tắc chữ phụ/viền nhạt vòng 66
   vốn chỉ khớp tên lớp tiện ích, nên vẫn nhạt khi người dùng yêu cầu
   tăng tương phản. Nay nhãn đậm về màu chữ chính, lưới đậm về viền
   điều khiển mẫu 3, đúng mức vòng 66; đường nội trú nét đứt đã ở mức
   viền điều khiển nên giữ nguyên để hai chuỗi vẫn phân biệt bằng nét
   kèm chữ chú giải.
3. **In ấn**: nền xanh của vạch chú giải nét liền không in khi trình
   duyệt tắt in nền, vạch nét đứt xám điều khiển in nhạt trên giấy
   trắng. Nay cả hai trả về đen như chấm trạng thái vòng 69, không
   dùng `print-color-adjust: exact`; nét liền/đứt vẫn phân biệt hai
   chuỗi trên giấy.

Đã rà và không sửa vì đã đúng: chữ ô nhập 16px chống phóng to di động
(vòng 61, 62, 68 gồm `any-pointer: coarse`; mọi ô nhập/chọn/vùng chữ
trong `src` đều nằm trong `main`, khung đăng nhập hoặc hộp thoại đã
phủ, khung Shell không có ô nhập), giảm chuyển động gồm cả độ trễ
(vòng 44, 68), tiêu điểm hệ thống khi tương phản cưỡng bức (vòng 56,
69, 70), vùng cuộn danh sách chọn khi in (nhãn chứa ô tích đã ẩn theo
khối in đầu tệp, vùng cuộn họ CRUD đã mở trần từ vòng 46), hộp thoại
và thanh hành động khi in (đã ẩn vòng 55), dải phân cách đăng nhập chỉ
trang trí kèm chữ nên không cần dấu riêng.

## Kiểm chứng

- Test viết trước, chạy đỏ: 4 fail / 3 pass trên nền chưa sửa.
- Sau sửa, targeted `round71-s5-css` nằm trong lượt chạy kèm test CSS
  vòng 61–70: 78 pass, 1 fail duy nhất là khẳng định đỏ sẵn của vòng
  68 (đếm `border border-red-200` trong `src`, nay 0; residual từ
  vòng 69, lớp vòng 71 không chạm `src`).
- Ngoặc nhọn cân bằng 575/575, chú thích đóng đúng 197/197, không sót
  `*/` ngoài chú thích: khóa trong test và đếm trực tiếp.
- `globals.css` không CJK, không ký tự thay thế, chuẩn NFC, mọi chuỗi
  `content` rỗng: khóa trong test. Audit toàn `src` (167 tệp): 0 CJK.
- Không merge, không push, không đăng nhập, không ghi dữ liệu. Việc
  kiểm tra trực quan trên web thật thuộc web-checker của controller.

## Residual

- Vòng quay họ CRUD trong bảng có tiện ích cưỡng bức mức cao nhất tại
  chỗ (`!border-color`) nên quy tắc tăng tương phản ở lớp nền không
  thắng được ở đúng vị trí đó (residual vòng 69, giữ nguyên).
- Test CSS vòng 68 đỏ sẵn ở một khẳng định đếm nơi dùng
  `border border-red-200` trong `src` (nay 0); sửa test vòng cũ nằm
  ngoài phạm vi ba tệp của S5.
- Vạch chú giải khi in trả về đen thay vì giữ xanh/xám để tôn trọng
  lựa chọn in nền của người dùng; không dùng
  `print-color-adjust: exact`.

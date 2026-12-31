# Vòng 63 S5 web-base-web — điều khiển tắt không mờ chồng khi tăng tương phản

Nền: V2.2 `72e228fbf`. Nhánh: `dot-r63-baseweb-s5-css`. Phạm vi duy nhất:
`src/app/globals.css`, `tests/unit/round63-s5-css.test.ts`,
`docs/round63-s5-css.md`. Không hợp nhất, không đẩy, không chạm HO71.
Số mục ma trận (112/112 PASS live từ vòng 24) và số vòng review (63/100)
là hai con số khác nhau, không gộp làm một.

## Planning — kế hoạch

Rà lớp nền CSS mẫu 3 (thanh trên xanh đậm `#003087`, menu ngang trắng,
không thanh bên, nội dung trải hết màn hình, trắng/xám chủ đạo, một màu
xanh, không chuyển màu) trong bốn hướng tương phản cưỡng bức, in ấn,
tăng tương phản, tiêu điểm/phóng to; chọn đúng một cải thiện thật chưa
trùng vòng 54–62. Ý tưởng khóa `color-scheme` khi tương phản cưỡng bức
bị loại vì trình duyệt đã tự cưỡng bức thuộc tính này thành sáng/tối,
khai thêm là thừa.

## Review — rà soát trước khi sửa

Khiếm khuyết thật còn lại: điều khiển tắt theo `disabled` gốc hoặc
`aria-disabled` còn mang độ mờ 0,7 của tiện ích tại chỗ — hai ô tích
lưới CRUD trong `BaseCrudClient.tsx` và ô mật khẩu trong
`ChangePasswordClient.tsx`. Tương phản cưỡng bức chỉ cưỡng bức màu,
bóng đổ và nền, không cưỡng bức độ mờ, nên chữ hệ thống GrayText của
vòng 62 vẫn bị pha loãng thêm vào nền Canvas. Người dùng yêu cầu tăng
tương phản (`prefers-contrast: more`, vòng 62 mới đậm token chữ phụ và
viền) cũng nhận chữ điều khiển tắt mờ chồng lên chữ xám sẵn có. Nơi
khác trong portal (`BaseDot160Tools.tsx`) đã tự trả độ mờ về 1 tại chỗ
khi tương phản cưỡng bức, chứng tỏ đây là chủ đích đúng còn thiếu ở
lớp nền chung.

Kiểm tra nhanh trước khi sửa: `globals.css` có 0 ký tự CJK, 0 ký tự
thay thế U+FFFD, chuẩn NFC, mọi chuỗi `content` hiển thị đều rỗng nên
không có chữ thiếu dấu sinh ra từ CSS; chú thích mở/đóng 171/171.

## Development — phát triển

Thêm một lớp cuối `globals.css`: khi tương phản cưỡng bức hoặc người
dùng yêu cầu tăng tương phản, điều khiển `disabled`/`aria-disabled`
trả độ mờ về 1. Bộ chọn kèm thuộc tính lớp đạt cùng độ ưu tiên với
tiện ích độ mờ tại chỗ và đứng cuối tệp nên thắng khi hòa, không cần
mức cưỡng bức cao nhất, không thêm mã màu mới. Trạng thái tắt vẫn phân
biệt bằng chữ/viền GrayText khi cưỡng bức, chữ xám và con trỏ cấm khi
tăng tương phản, không dựa vào độ mờ đơn độc. Chế độ thường không đổi.

## Testing — kiểm thử

Test `tests/unit/round63-s5-css.test.ts` viết trước và chạy đỏ trên nền
chưa sửa (2 fail, 4 pass: thiếu lớp vòng 63 và thiếu quy tắc độ mờ),
sau khi sửa chạy lại targeted test cùng tệp. Test khóa: ngoặc nhọn cân
bằng, chú thích đóng đúng không sót, một xanh `#003087` không chuyển
màu, lớp mới không khai mã màu, tiêu điểm và giảm chuyển động giữ
nguyên, 0 CJK/chuẩn NFC, nơi dùng thật còn độ mờ 0,7, và quy tắc chung
cho cả hai truy vấn tương phản.

## Review — rà soát sau khi sửa

Đọc lại diff toàn bộ: chỉ ba tệp trong phạm vi, chú thích tiếng Việt
có dấu đầy đủ, không chuỗi đóng chú thích sớm trong nội dung chú
thích, không màu lạ, không đổi bố cục hay nghiệp vụ.

## Publishing — phát hành

Một commit duy nhất trên nhánh `dot-r63-baseweb-s5-css` để controller
cha kiểm tra, hợp nhất và đẩy; worker không tự hợp nhất hay đẩy.

## Residual — tồn dư

- Chưa kiểm chứng trực tiếp trên Windows Contrast themes hay trình
  duyệt bật tăng tương phản thật; bằng chứng hiện tại là test tĩnh
  khóa CSS và tiền lệ tại chỗ trong portal.
- Độ mờ 0,7 ở chế độ thường giữ nguyên theo chủ đích component; chỉ
  hai chế độ tương phản cao mới trả về 1.
- Cổng xóa Web MVC chưa mở: mới vòng 63/100, cần đủ 100 vòng review
  thật và cha kiểm chứng.

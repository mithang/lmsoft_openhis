# Vòng 82 S5 — CSS mẫu 3 web-base-web

Nền: `6c4ab5a5d`. Phạm vi đúng ba tệp: `src/app/globals.css`,
`tests/unit/round82-s5-css.test.ts`, tài liệu này. Mẫu 3 giữ nguyên:
thanh trên xanh đậm `#003087`, menu ngang trắng, không thanh bên, nội
dung trải hết màn hình, trắng trong nghiêm túc, một màu xanh, không
chuyển màu. Lớp vòng 82 đặt cuối `globals.css`, không thêm mã màu mới
(giá trị duy nhất là màu nút hệ thống `ButtonFace`; mã màu trong lớp
mới chỉ nằm ở bộ chọn khớp lớp tiện ích tại chỗ).

Quy trình: Planning (rà các chế độ hiển thị đối chiếu lớp vòng 62–81
và đếm nơi dùng thật trong `src`), Review (senior tự phê duyệt một cụm
còn sót dưới đây, loại các ứng viên đã đúng như nút chính, nút phụ
đang bật, bảng, hộp trạng thái rỗng đã trả màu hệ thống ở vòng 79–81),
Development (lớp CSS cuối tệp), Testing (test đỏ trước, targeted sau
sửa), Review (ngoặc, chú thích, CJK, một xanh), Publishing thuộc
parent (worker không merge, không push, không build).

## Khiếm khuyết thật đã sửa

**Tương phản cưỡng bức (`forced-colors`) — nền tắt `aria-disabled`**:
vòng 77 mới đậm nền tắt khi người dùng yêu cầu tăng tương phản, vòng
79 mới trả nút phụ đang bật về màu nút hệ thống, nhưng nền tắt khai
kèm tiền tố `aria-disabled` vẫn xám cố định trên nền hệ thống: 19 nơi
nền tắt thường (`#f0f4f5` 10, `#F0F4F5` 4, `#e5e9ec` 4, `#d8dde0` 1),
8 nơi nền di chuột trên điều khiển tắt, và 5 nút phân trang khai nền
tắt cùng nền di chuột ở mức cưỡng bức cao nhất tại chỗ. Tiện ích tại
chỗ mang thêm thuộc tính trạng thái nên nặng hơn bộ chọn nút phụ vòng
79, quy tắc `aria-disabled` chung chỉ chạm chữ và viền, lớp tại chỗ
cũng chỉ khai viền, chữ xám hệ thống cho trạng thái tắt mà không khai
nền hệ thống. Nay nền tắt và nền di chuột trên điều khiển tắt nhận
màu nút hệ thống `ButtonFace` như nút phụ vòng 79, bản cưỡng bức mức
cao nhất tại chỗ được thắng bằng cùng mức cưỡng bức; chữ, viền xám
hệ thống giữ nguyên để trạng thái tắt còn phân biệt, di chuột không
sáng lên như nút đang bật vòng 80.

## Kiểm chứng

- Test viết trước, chạy đỏ trên nền chưa sửa: 3 fail / 3 pass (đếm
  nơi dùng thật khớp, lớp vòng 82 chưa có).
- Sau sửa, targeted vòng 81–82 S5 CSS: xem báo cáo worker (heap768).
- Ngoặc nhọn cân bằng, chú thích mở/đóng bằng nhau, không sót dấu
  đóng chú thích trong mã; audit CJK trong `src` nằm trong test.
- Residual: chưa kiểm trực quan trên trình duyệt thật ở chế độ tương
  phản cưỡng bức (worker không mở web sống); parent/web-checker xác
  nhận khi kiểm vòng. Không sửa test cũ nào.

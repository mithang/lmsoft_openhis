# Vòng 63 S2 — Giao diện mẫu 3 web-base-web

Quy trình: Planning → Review → Development → Testing → Review →
Publishing (chỉ commit branch `dot-r63-baseweb-s2-ui`, không
merge/push; parent hợp nhất và kiểm trực tiếp trên web).

## Chuẩn mẫu 3

Thanh trên xanh đậm `#003087`, menu ngang, không thanh bên,
trắng chủ đạo một xanh, nội dung trải hết màn hình, không
gradient/thẻ nhiều màu/bóng nặng/bo lớn, đỏ chỉ lỗi thật.

## Rà soát (Planning/Review)

Rà toàn bộ `src/components/` trừ `Shell.tsx` và `globals.css`
(ngoài phạm vi). Không còn gradient, bóng nặng, bo lớn hay màu
lạ. Nền xám tĩnh còn lại phần lớn là tiêu đề bảng, trạng thái
vô hiệu, di chuột, hoặc bị test vòng cũ khóa trực tiếp (khối
lọc `BaseDot160Tools`, khung chi tiết `OrgsClient`/
`SystemAppsClient`, dòng không tìm thấy cơ sở
`AppOrgAuthClient`, ô đang tải `BaseCrudClient`) — ghi residual,
không sửa ngoài phạm vi test được phép.

## Thay đổi (Development, senior tự duyệt)

1. `ClientsDataPanel.tsx` — thanh mở loại từ điển (`summary`)
   nền xám `#f0f4f5` tĩnh phủ toàn thanh, lệch trắng chủ đạo.
   Nay nền trắng trải hết chiều ngang, vạch trái 4px một xanh
   `#003087`, chữ căn trái, xám chỉ khi di chuột, không bóng.
   Giữ nguyên tiền tố ẩn "Loại từ điển:", số mục, đích chạm
   44px và viền tiêu điểm vẽ vào trong (vòng 49).
2. `BaseCrudClient.tsx` — ô rỗng của bảng chữ căn giữa và ba
   nút hành động (Tải lại danh sách/Xóa điều kiện lọc/Thêm
   mới) căn giữa, lệch hộp rỗng căn trái các vòng 55–62. Nay
   ô rỗng nền trắng căn trái, nút căn trái. Giữ nguyên câu
   chữ, điều kiện hiện, nhãn truy cập và logic tải/lọc/thêm.

## Kiểm tra (Testing/Review)

- Test mới `tests/unit/round63-s2-ui.test.ts` (4 kiểm tra):
  đỏ 3/4 trước khi sửa, xanh 4/4 sau khi sửa.
- Test liên quan chạy kèm: `round48-s2-a11y`,
  `dot3355-baseweb-clientsdata`, `round49-s3-a11y` xanh;
  `dot3380-baseweb-premium-tables-forms` đỏ 1 kiểm tra có sẵn
  từ nền (chuỗi ô tích `cursor-pointer` không còn ở HEAD
  `72e228fbf`, không do vòng này).
- `tsc --noEmit`: không lỗi.

## Residual trung thực

- Chưa kiểm trực tiếp trên trình duyệt trong slice này —
  web-checker xác nhận máy tính và điện thoại sau hợp nhất.
- Ô đang tải `BaseCrudClient` vẫn căn giữa và các nền xám bị
  test vòng cũ khóa (nêu trên) chờ parent quyết định cập nhật
  test cũ nếu muốn đồng bộ nốt.

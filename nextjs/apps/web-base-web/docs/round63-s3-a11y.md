# Vòng 63 S3 — a11y forced-colors cho residual vòng 62 (web-base-web)

Nền: V2.2 `72e228fbf`. Phạm vi: `LogoutButton`, `ClientsDataPanel`,
`DiagnoseLookup` trong `src/components`, test
`tests/unit/round63-s3-a11y.test.ts`. Không đổi màu/layout ở giao
diện thường, không đổi nghiệp vụ, điều kiện khóa, guard, tên truy
cập hay `data-testid`.

## Khuyết

Ba nơi trên khóa điều khiển bằng `aria-disabled` và chỉ phân biệt
trạng thái khóa bằng màu tác giả (chữ/viền xám `#425466`/`#d0d7de`,
nền `#f0f4f5`/`#e5e9ec`). Ở forced-colors (Windows High Contrast),
trình duyệt không tự xám `aria-disabled` như `disabled` gốc: màu
tác giả bị ép về màu hệ thống của điều khiển đang dùng được
(ButtonText), còn quy tắc chung `[aria-disabled='true']` trong
`globals.css` thua độ đặc hiệu của lớp Tailwind
`aria-disabled:text-[...]`. Nút đang khóa vì thế trông như đang
dùng được; chỉ trình đọc màn hình nghe trạng thái. Đây là họ
residual vòng 62 ghi lại, nối tiếp vòng 58 (src/app), vòng 61
(BaseCrudClient/phân trang) và vòng 62 (ba biểu mẫu).

## Sửa

- `LogoutButton`: nút Đăng xuất khi `busy` lấy
  `aria-disabled:forced-colors:border-[GrayText]` và
  `aria-disabled:forced-colors:text-[GrayText]`.
- `ClientsDataPanel`: nút Tải lại khi `loading` (nút chính không
  viền) lấy `aria-disabled:forced-colors:text-[GrayText]`.
- `DiagnoseLookup`: lớp khóa phân trang dùng chung
  `mau3PaginationDisabledCls` lấy
  `aria-disabled:forced-colors:!border-[GrayText]` và
  `aria-disabled:forced-colors:!text-[GrayText]` — mang dấu `!`
  vì lớp khóa thường dùng `!text`/`!border`, cùng mẫu
  ServerPagedBrowse/ChargeFeeBrowse vòng 61; thiếu dấu `!` thì
  màu tác giả `!important` vẫn thắng GrayText.

## Kiểm chứng

- Test đỏ trước: `round63-s3-a11y.test.ts` 4/4 FAIL trên nền.
- Sau sửa: targeted vòng 58/60/61/62/63 S3 + ClientsData/auth-menu
  PASS (vòng 63: 4/4); `tsc --noEmit` PASS.
- Hai FAIL có sẵn từ nền trong `dot-r22-s4-a11y.test.ts` (nhãn
  Tải lại đã thành động từ vòng 60; nút xóa điều kiện
  ServerPagedBrowse — tệp không đụng trong vòng này), không phải
  hồi quy của vòng 63.
- Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình thật
  (BLOCKED trong VM) hay web-checker live của controller.

## Residual

- `BaseCrudClient` còn hai ô tích (dòng ~2170, ~2273) khóa bằng
  `aria-disabled` + `aria-disabled:opacity-70`, chưa có
  `aria-disabled:forced-colors:accent-[GrayText]` và
  `aria-disabled:forced-colors:opacity-100` như ô tích
  BaseDot160Tools vòng 62 — để vòng a11y sau, tránh đụng tệp
  slice khác trong vòng này.

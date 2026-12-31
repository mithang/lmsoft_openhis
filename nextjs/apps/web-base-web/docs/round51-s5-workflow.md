# Vòng 51 — S5: tiếng Việt có dấu + 0 CJK (src/app ngoài page.tsx và thông điệp lỗi)

Nền: V2.2 `1bef334f2`. Nhánh: `dot-r51-baseweb-s5-diacritics`.
Phạm vi: chuỗi hiển thị trong `src/app/**` ngoài `page.tsx` và
thông điệp lỗi; chỉ sửa chuỗi hiển thị nếu có lỗi, không đổi mã
định danh/khóa/route. Không đụng `Shell.tsx`, `globals.css`,
`src/lib/**` (S1/S4), `src/components/**` (S3), HO71; không hợp
nhất, không đẩy mã, không `next build`.

## 1. Planning

- Bề mặt quét 51 tệp: 35 `route.ts` trong `src/app/api/**`, 14
  tệp `.tsx` ngoài `page.tsx` (client component trong
  `src/app/**`, `error.tsx`, `not-found.tsx`, `layout.tsx`),
  `manifest.ts` và `src/middleware.ts`. Đây là bề mặt vòng
  47–50 chưa khóa riêng (vòng 50 khóa `page.tsx` và thông điệp
  `src/lib`).
- Trích xuất: thông điệp lỗi route/middleware qua trường
  `error/message/detail/reason` và câu dự phòng
  `friendlyErrorMessage(...)` (32 dạng phân biệt, 62 lượt, từ
  24 tệp); chữ hiển thị `.tsx` qua khóa nhãn/thuộc tính
  (`label/title/placeholder/aria-label/header/caption/
  emptyTitle/...`), chữ JSX, `setError/throw`, `return '...'`
  của hàm nhãn trạng thái, câu dự phòng `errorText(...)` và
  mẫu câu nội suy có dấu (134 dạng phân biệt, 162 lượt); siêu
  dữ liệu `layout.tsx`/`manifest.ts` qua
  `title/description/short_name/name` (4 dạng phân biệt).
- Đối chiếu: âm tiết tiếng Việt gần như luôn mang dấu khi viết
  đúng, cụm hành chính/y tế rõ nghĩa khi thiếu dấu (bổ sung
  `may chu`, `ket noi`, `tong quan`, `chi tiet`, `danh sach`
  so với vòng 50), từ mượn giao diện tiếng Anh, đặt dấu thanh
  kiểu cũ trên `oa/oe`, tồn kho ASCII đúng hiện trạng, CJK mở
  rộng (gồm Hangul, kana, toàn chiều rộng, mặt phẳng bổ sung),
  ký tự ẩn/điều khiển hai chiều, U+FFFD và chuẩn NFC. Nội suy
  `${...}` bị loại trước khi đối chiếu để mã định danh trong
  mẫu câu (ví dụ `${account}`) không bị báo nhầm là từ mượn.

## 2. Review (senior tự approve)

Audit thật cho **0 chuỗi thiếu dấu, 0 CJK, 0 ký tự ẩn, toàn bề
mặt đã NFC** nên **không sửa chuỗi hiển thị nào** ở vòng này
(0 chuỗi sửa). Phần ASCII còn lại đều có lý do và được khóa
theo tồn kho, không sửa bừa tên riêng:

- Thông điệp lỗi: 0 câu ASCII; mọi thông điệp từ 2 từ đều có
  dấu tiếng Việt (ví dụ `Phiên đăng nhập không hợp lệ`,
  `Không tải được dữ liệu`, `Yêu cầu bị chặn vì nguồn gửi
  không cùng cổng. Tải lại trang và thử lại.` ở middleware).
  Phần ASCII trong câu chỉ là thuật ngữ `API`/`HTTP` và nội
  suy mã, được loại khỏi đối chiếu.
- Chữ hiển thị `.tsx` ASCII (6 dạng): `Base Web` (tên riêng
  cổng trong siêu dữ liệu layout), `Khoa`, `Trang`,
  `Trang sau`, `Xem` (âm tiết hợp lệ không dấu), `VH` (huy
  hiệu thương hiệu, `aria-hidden`). Câu dài không dấu duy
  nhất được phép là dòng thương hiệu `Viet HIS — Base Web`
  trên trang lỗi/không tìm thấy — hai tên riêng, không phải
  câu tiếng Việt; guard khóa đúng câu này và báo stale nếu
  nó biến mất.
- Siêu dữ liệu ASCII (1 dạng): `Base Web`
  (`short_name`/title). Tên/mô tả đầy đủ đều có dấu:
  `Base Web — Quản trị dữ liệu cơ sở | Viet HIS`.

## 3. Development

Chỉ thêm hai tệp của S5, không đổi mã chạy:

- `tests/unit/round51-s5-diacritics.test.ts` — guard 7 kiểm
  tra: đủ bề mặt quét (51 tệp, 35 route, 14 `.tsx`, ngưỡng số
  lượng thông điệp/chữ hiển thị/siêu dữ liệu và số tệp phát
  thông điệp), 0 thiếu dấu/từ mượn trên toàn bề mặt, mọi
  thông điệp lỗi từ 2 từ và câu hiển thị từ 3 từ đều có dấu,
  tồn kho ASCII đúng allowlist có lý do và không stale (thông
  điệp lỗi bắt buộc 0 ASCII), 0 CJK/0 ký tự ẩn/NFC, không dấu
  thanh kiểu cũ, bộ quét tự chứng minh bằng mẫu sai/mẫu
  đúng/mẫu kỹ thuật.
- `docs/round51-s5-workflow.md` — tài liệu này.

## 4. Testing

Chạy targeted vitest tệp vòng 51 bằng `node_modules` của cây
chính qua symlink tạm, không đưa symlink vào commit: **7/7
PASS**. Chạy kèm guard vòng 50 để đối chiếu: 6/7 PASS, 1 FAIL
có từ trước trên nền `1bef334f2` và ngoài phạm vi S5 vòng này
— guard vòng 50 khóa cứng 57 tệp `src/lib` nhưng nền hiện có
58 tệp (tệp lib của S1/S4 thêm sau vòng 50); S5 không sửa tệp
của vòng khác, parent cân nhắc cập nhật số đếm khi hợp nhất.
Không `next build`, không đăng nhập thật, không ghi dữ liệu.

## 5. Review

Quét lại bằng guard mới: 0 vi phạm; tồn kho ASCII khớp đúng
hiện trạng (không stale, không mục lạ); diff chỉ hai tệp của
S5. Rủi ro còn lại: dữ liệu thật từ API/cơ sở dữ liệu (tên cơ
sở, danh mục) không nằm trong `src` nên guard không bao phủ;
chuỗi trong `src/components/**` và `src/lib/**` vẫn do guard
vòng 47–50 bao phủ, vòng này không quét chồng để tránh xung
đột tệp với S1–S4.

## 6. Publishing

Commit local trên nhánh `dot-r51-baseweb-s5-diacritics` cho
parent kiểm tra và hợp nhất; S5 không hợp nhất, không đẩy mã,
không đụng HO71.

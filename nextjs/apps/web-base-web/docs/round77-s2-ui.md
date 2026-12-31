# Vòng 77 S2 — giao diện mẫu 3 trong `src/app` (web-base-web)

Quy trình: Planning → Review → Development → Testing → Review → Publishing
(Publishing thuộc parent; worker chỉ commit trên branch `dot-r77-baseweb-s2`,
nền `30a2c33b1`, không merge/push).

## Planning / Review

Phạm vi duy nhất: `nextjs/apps/web-base-web/src/app/` (trang, không
`globals.css` của slice CSS), `tests/unit/round77-s2-ui.test.ts`, tài liệu này;
test cũ stale khóa style cũ được cập nhật tại chỗ. Không chạm
`src/components` (S3), không `Shell.tsx`, không HO71.

Quét 52 tệp `.tsx` trong `src/app` trên nền: đa sắc Tailwind, nền xám
Tailwind, bóng nặng, bo lớn, viền đứt, `text-center`, `mx-auto` đều 0; đỏ chỉ
ở khóa tài khoản/lỗi/chưa kết nối kèm chữ; mọi nút/liên kết/ô nhập đã
`min-h` 44–48px. Lệch còn sót so với mẫu 3 (trắng full màn hình căn trái, một
xanh `#003087`, đỏ chỉ lỗi thật, đích chạm 44px):

1. Chip co cụm: nhãn "Lỗi hệ thống"/"404" hộp nhỏ `ml-auto` góc phải
   (error/not-found); chip đếm "{n} mục" hộp nhỏ đẩy phải và chip trạng thái
   kết nối `inline-flex px-2.5 py-1 text-xs` trong ô bảng (trang chủ); ba chip
   hộp viền trong ô bảng người dùng (mã khoa, tổ chức, trạng thái).
2. `max-w-full` ×12 ở section/banner/bọc bảng, lệch chuẩn
   `w-full min-w-0 max-w-none` toàn cổng.
3. Bo góc `rounded-[2px]` ×70 ở 4 tệp quan-tri, lệch `rounded-sm`
   (preset 0.25rem) của phần còn lại.
4. Chấm trang trí `h-1.5` trùng vạch trái ×8 (đăng nhập ×3, giới thiệu ×4,
   đổi mật khẩu ×1), cùng họ eyebrow đăng nhập đã bỏ ở vòng 76.
5. Huy hiệu chữ/số `h-6`/`h-7`/`h-9` lệch chuẩn `h-11` toàn cổng (mũi tên
   quay lại, biểu tượng ghi chú, số bước hướng dẫn, dấu › thẻ chỉ số, VH đăng
   nhập, số 01/02).
6. Đoạn lưu ý dưới biểu mẫu đăng nhập `text-xs`, nhỏ hơn chữ thường `text-sm`.

## Quyết định senior tự duyệt

- Chip/hộp co cụm thành chữ/hàng hết ngang căn trái: nhãn lỗi/404 thành dòng
  chữ trong cụm thương hiệu; đếm mục thành chữ thường sau tên nhóm; trạng
  thái kết nối và tổ chức/trạng thái người dùng thành hàng `min-h-[44px]`
  hết ô, không hộp; mã khoa thành chữ mono xanh thường. Bảng chữ trước,
  không hộp trong ô. Đỏ giữ nguyên đúng chỗ thật: chưa kết nối, tài khoản
  khóa — luôn kèm chữ; chấm trạng thái người dùng về tròn `h-2` như trang
  chủ để vẫn khớp selector forced-colors/in hiện có của `globals.css`.
- `max-w-full` về `w-full min-w-0 max-w-none`; `rounded-[2px]` về
  `rounded-sm`; bỏ chấm trang trí trùng vạch trái; huy hiệu về `h-11 w-11`;
  lưu ý đăng nhập lên `text-sm`.
- Giữ nguyên: sắc hover `#00215C` đã duyệt các vòng trước (còn ở
  `src/components`, thuộc S3), eyebrow `text-xs` in hoa trên tiêu đề, chấm
  trạng thái kèm chữ, vạch nhấn `h-1 w-16`, `border-t-4` đầu trang,
  `justify-center` trong nút/huy hiệu, căn giữa dọc hộp hết ngang ở trang
  lỗi/đổi mật khẩu, mã inline trong câu, nền `#F0F4F5` khi hover/ô chỉ đọc,
  biểu tượng SVG trong huy hiệu.
- Giữ nguyên câu chữ, nhãn aria, route, logic, dữ liệu — chỉ trình bày.
  Tiếng Việt hiển thị đủ dấu, không thêm chữ mới.

## Development / Testing

- Test mới `tests/unit/round77-s2-ui.test.ts` (5 test): viết trước, đỏ 5/5
  trên nền; sau sửa PASS 5/5.
- Sửa 14 tệp trong `src/app`; cập nhật test cũ stale khóa style cũ ở 17 tệp
  (bo góc, `max-w-full`, chip ô bảng, chấm trang trí, huy hiệu, nền chip
  trạng thái) — chỉ đổi chuỗi kỳ vọng sang style mới, không nới lỏng ý kiểm.
- Đối chiếu nền: tập 34 tệp test liên quan đỏ sẵn 23 test/15 tệp trên nền
  `30a2c33b1` (lệch giữa các slice vòng trước, ngoài phạm vi S2); sau vòng 77
  không thêm failure mới trong tập đó ngoài phần đã cập nhật stale.

## Residual

- Chưa kiểm trực tiếp trên trình duyệt trong slice này; web-checker xác nhận
  sau hợp nhất (desktop + mobile, phiên đăng nhập).
- `#00215C` (hover) và `rounded-[2px]` còn ở `src/components` (S3) và
  selector `rounded-[2px]` còn trong `globals.css` (S5) — không chạm theo
  phân slice; S3/S5 thống nhất nốt khi tới lượt.
- 23 test đỏ sẵn trên nền trong tập liên quan vẫn còn, thuộc các slice/vòng
  trước; parent xử lý khi hợp nhất.

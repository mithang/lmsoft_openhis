# Vòng 82 S2 — giao diện mẫu 3 trong `src/app` (web-base-web)

Quy trình: Planning → Review → Development → Testing → Review → Publishing
(Publishing thuộc parent; worker chỉ commit trên branch `dot-r82-baseweb-s2`,
nền `6c4ab5a5d`, không merge/push).

## Planning / Review

Phạm vi duy nhất: `nextjs/apps/web-base-web/src/app/**` trừ `globals.css`
và `src/app/api/**`, `tests/unit/round82-s2-ui.test.ts`, tài liệu này; test
cũ stale khóa style trang app đã sửa được cập nhật tại chỗ. Không chạm
`src/components`, `src/lib`, `globals.css`, HO71.

Quét toàn bộ `.tsx` trong `src/app` (ngoài `api`) trên nền: `mx-auto`,
`text-center`, `justify-between`, `justify-end`, `ml-auto`, `w-fit`,
`border-dashed`, gradient, bóng nặng, bo lớn, nền xám Tailwind, đa sắc đều
0; `max-w` chỉ còn `max-w-none`; `shrink-0` chỉ chấm trạng thái `h-2`, huy
hiệu `h-11`/`h-12`/`h-14` và mũi tên `›`; mọi nút/liên kết/ô nhập đã
`min-h` 44–48px. Lệch còn sót thành một cụm thật: chữ hiển thị dưới 14px —
`text-xs` ×26 ở 8 tệp (eyebrow đầu trang, hàng phạm vi/điểm chính, dòng
trạng thái kết nối trang chủ, nhãn/trạng thái/ghi chú thẻ chỉ số, đếm mục,
phụ đề thương hiệu đăng nhập/lỗi/404) và `text-[13px]` ×3 ở 2 tệp (mã mono
trong ô bảng danh mục và người dùng). Cùng loại phần tử ở trang khác đã
`text-sm` (eyebrow `text-sm` ×32 so với `text-xs` ×11; hàng phạm vi từ điển
`text-sm`), nên đây là không thống nhất cỡ chữ: chữ chính/meta 12–13px nhỏ
hơn chuẩn chữ thường `text-sm` của cổng trắng nghiêm túc mẫu 3.

## Quyết định senior tự duyệt

- Mọi `text-xs` và `text-[13px]` trong `src/app` lên `text-sm`; giữ nguyên
  uppercase/tracking/màu/bố cục/câu chữ/aria/data-testid/logic/API. Đỏ vẫn
  chỉ lỗi thật (chưa kết nối, tài khoản khóa) kèm chữ. Không thêm chữ mới,
  tiếng Việt hiển thị đủ dấu giữ nguyên.
- Sửa 10 tệp trong `src/app`, diff chỉ đổi token cỡ chữ (kiểm chứng từng
  cặp dòng trừ/cộng giống hệt nhau sau khi thay token).

## Development / Testing

- Test mới `tests/unit/round82-s2-ui.test.ts` (6 test): viết trước, đỏ 5/6
  trên nền (test bất biến còn lại xanh); sau sửa PASS 6/6. Guard quét toàn
  bộ `src/app` ngoài `api` không còn `text-xs`/`text-[13px]`, khóa chuỗi
  `text-sm` tại từng cụm và bất biến không gradient/đa sắc/nền xám hộp/
  căn giữa ngang.
- Cập nhật test cũ stale khóa cỡ chữ cũ ở 10 tệp (eyebrow, hàng phạm vi,
  trạng thái kết nối, thẻ chỉ số, nhãn lỗi/404, mã mono; hai test đếm số
  lượng của S5 `round80-s5-css`/`round81-s5-css` cập nhật số đếm toàn
  `src` kèm ghi chú vòng 82) — chỉ đổi kỳ vọng sang cỡ chữ mới, không nới
  lỏng ý kiểm. Lưu ý khi hợp nhất: hai số đếm toàn `src` có thể lệch nếu
  slice song song vòng 82 đổi `text-xs`/`text-sm`/`text-[13px]` trong
  `src/components`.
- Đối chiếu nền bằng stash: tập 32 tệp test chứa `text-xs`/`text-[13px]`
  đỏ sẵn 25 test/15 tệp trên nền `6c4ab5a5d`; sau vòng 82 tập đó cộng guard
  đỏ 24 test, không thêm failure mới và sửa được 1 đỏ sẵn
  (`round80-s5-css` đếm lệch từ trước). Chạy bằng vitest heap768.
- Tập mở rộng 93 tệp test nhắc tới 10 tệp đã sửa: đỏ 20 test/12 tệp; đối
  chiếu stash trên nền cho 19 test đỏ sẵn trong 11 tệp đó, 1 test
  (`round56-s3-a11y` quét toàn `src`) đỏ khi chạy song song nhưng PASS
  6/6 khi chạy riêng — coi là flaky dưới tải, không phải stale của vòng.
- TypeScript: `tsc --noEmit` OOM ở heap768, PASS (exit 0) ở heap1536 khi
  RAM trống khoảng 4GB.

## Residual

- Chưa kiểm trực tiếp trên trình duyệt trong slice này; web-checker xác
  nhận sau hợp nhất (desktop + mobile, phiên đăng nhập).
- Vạch trang trí `h-1 w-16` còn ×4 trong `src/app` (trang chủ, lỗi, 404,
  giới thiệu) — cùng họ vạch vòng 81 đã bỏ ở `PremiumCatalogHero`; để vòng
  sau xử lý thành cụm riêng, không gộp vào vòng này.
- Hover `#00215C` ×4 trong `src/app` là sắc hover đã duyệt các vòng trước,
  giữ nguyên; `text-xs` ×27 và `text-[13px]` ×9 còn trong `src/components`
  thuộc slice component, không chạm theo phân slice.
- 24 test đỏ sẵn trên nền trong tập liên quan vẫn còn, thuộc các
  slice/vòng trước; parent xử lý khi hợp nhất.

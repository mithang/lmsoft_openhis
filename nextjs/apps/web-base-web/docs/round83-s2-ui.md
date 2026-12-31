# Vòng 83 S2 — giao diện mẫu 3 trong `src/components` (web-base-web)

Quy trình: Planning → Review → Development → Testing → Review → Publishing
(Publishing thuộc parent; worker chỉ commit trên branch `dot-r83-baseweb-s2`,
nền `199cbc496`, không merge/push, không login, không chạm HO71).

## Planning / Review

Phạm vi: `nextjs/apps/web-base-web/src/components/**`, residual vòng 82
(vạch trang trí `h-1 w-16` ×4 ở `src/app`), test mới
`tests/unit/round83-s2-ui.test.ts`, test cũ stale và tài liệu này.

Quét trên nền: `text-xs` ×27 ở 10 tệp components (eyebrow, gợi ý ô nhập,
nhãn `dt`, phụ đề thương hiệu/đếm mục/nhãn nhóm/thanh điều hướng dưới của
Shell, nhãn biểu đồ) và `text-[13px]` ×9 ở 5 tệp (mã mono) — chữ hiển thị
12–13px dưới chuẩn `text-sm` (14px) vòng 82 đã áp cho `src/app`. Vạch
`h-1 w-16` ×4 (`src/app/error.tsx`, `gioi-thieu/page.tsx`, `not-found.tsx`,
`page.tsx`) là trang trí thuần `aria-hidden`, lệch trắng nghiêm túc không
trang trí của mẫu 3; khung đã có `border-t-4` `#003087`/tiêu đề.

## Quyết định senior tự duyệt

- Mọi `text-xs` và `text-[13px]` trong `src/components` lên `text-sm`
  (12 tệp, 36 dòng); bỏ 4 vạch `h-1 w-16`. Giữ nguyên
  uppercase/tracking/màu một xanh `#003087`/bố cục full ngang căn trái/câu
  chữ/aria/data-testid/logic/API; đích chạm `min-h-[44px]` (thanh dưới
  Shell `min-h-[56px]`) giữ nguyên. Không thêm chữ mới.

## Development / Testing

- Test mới `round83-s2-ui.test.ts` (6 test): đỏ 5/6 trên nền, PASS 6/6
  sau sửa. Guard quét toàn bộ `src/components` hết `text-xs`/`text-[13px]`
  và toàn bộ `src/app` ngoài `api` hết `h-1 w-16`.
- Tập 29 tệp test chứa `text-xs`/`text-[13px]`/`h-1 w-16`: nền đỏ sẵn
  21 test (stash đối chiếu); sau sửa + cập nhật 13 test stale khóa cỡ
  chữ/vạch cũ (gồm hai số đếm toàn `src` của S5 vòng 80/81: `text-xs`
  27→0, `text-sm` 424→460, `text-[13px]` 9→0) trở về đúng 21 đỏ sẵn,
  189 PASS — không failure mới.
- TypeScript `tsc --noEmit` heap1536: PASS (exit 0).

## Residual

- 21 test đỏ sẵn trên nền trong tập trên (ngoài phạm vi slice, không phải
  stale của vòng này) — parent/web-checker đối chiếu khi hợp nhất; số đếm
  toàn `src` của S5 có thể lệch nếu slice song song vòng 83 đổi cỡ chữ.
- Chưa kiểm trực tiếp trên trình duyệt trong slice này (không login theo
  phân công) — web-checker xác nhận sau hợp nhất, nhất là thanh điều hướng
  dưới Shell chữ 14px trên màn hẹp.

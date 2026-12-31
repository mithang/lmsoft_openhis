# Vòng 83 S3 — a11y web-base-web: viền tiêu điểm của đích chương trình trong src/app

Quy trình: Planning → Review → Development → Testing → Review → Publishing
(1 commit trên branch slice, không merge/push).

## Planning — rà soát

Rà mọi `.focus()`/`tabIndex={-1}` ngoài Shell theo các lớp khuyết còn khả
thi sau vòng 82: forced-colors Highlight/GrayText, trả tiêu điểm, aria.

- Vòng 82 chỉ rà `src/components/**` và kết luận các đích nhận tiêu điểm
  chương trình ở đó đã đủ bộ bốn lớp forced-colors. Cụm tương đương trong
  `src/app/**` chưa từng được rà: còn 13 đích trong 7 tệp chỉ có tắt viền ở
  nhánh tiêu điểm thường kèm viền bàn phím, không vòng nhấn, không lớp
  forced-colors nào:
  - `ChangePasswordClient.tsx`: hộp lỗi + hộp thông báo thành công (2).
  - `CatalogClient.tsx`: vùng lỗi thử lại + dòng trạng thái trang (2).
  - `DutyDoctors.tsx`: tiêu đề panel bác sĩ theo chức vụ (1).
  - `FormulationUsageLink.tsx`: vùng lỗi + hai nhánh rỗng (3).
  - `error.tsx`: tiêu đề trang lỗi (1).
  - `UsersClient.tsx`: vùng lỗi thử lại + dòng tổng số (2).
  - `UserDetailClient.tsx`: vùng lỗi thử lại + khối định danh (2).
- GrayText cho điều khiển khóa đã phủ toàn cục (globals.css vòng 62–65) và
  tại chỗ; không còn cụm aria-disabled thiếu GrayText trong phạm vi rà.
- Khối panel đổi mật khẩu (`tabIndex={-1}`, chỉ có `aria-controls` trỏ tới,
  không mã nào đưa tiêu điểm vào) không sửa: thêm vòng nhấn sẽ hiện quanh
  cả panel khi bấm vào chữ trống trong panel.

## Review — vì sao là khuyết thật

Các đích trên nhận tiêu điểm bằng mã sau thao tác chuột (bấm Thử lại/Gửi/
phân trang tới biên/chọn chức vụ) hoặc khi trang lỗi thay toàn bộ nội
dung. Tiêu điểm chương trình sau bấm chuột không phải `focus-visible`, nên
chỉ nhánh tiêu điểm thường áp dụng: viền bị tắt và không có vòng nhấn nào
thay thế — phần tử đang giữ tiêu điểm vô hình ở giao diện thường lẫn
forced-colors (ở đó bóng hộp của vòng nhấn cũng bị loại bỏ, cần viền
Highlight thật). Khối globals.css chỉ phủ `:focus-visible` nên không cứu
được. Người dùng bàn phím bấm Tab tiếp từ một vị trí không nhìn thấy.

Quyết định senior tự duyệt: bổ sung vòng nhấn khi nhận tiêu điểm và đủ bộ
bốn lớp viền Highlight ở forced-colors đúng mẫu
LoginForm/LogoutButton/AppOrgAuthClient/OceanConfirmDialog vòng 67–82 cho
cả 13 đích, giữ nguyên giao diện mẫu 3, đích chạm, vai trò live và mọi
nghiệp vụ/trả tiêu điểm.

## Development

- Test đỏ trước: `tests/unit/round83-s3-a11y.test.ts` (8 đỏ/1 xanh trước
  khi sửa, 9/9 xanh sau).
- Sửa 7 tệp `src/app/**` nêu trên (chỉ chuỗi lớp của 13 đích + ghi chú đầu
  tệp); cập nhật 3 chuỗi ghim trong guard `round72-s2-ui.test.ts` theo
  chuỗi lớp mới, không nới nội dung guard.
- Không đụng Shell/globals.css/src/components/src/lib, không login, HO71
  không đụng.

## Testing

- Targeted vitest (heap 768) test vòng 83: đỏ trước, xanh sau.
- Hồi quy 84 tệp test nhắc tới 7 tệp đã sửa: 69 xanh, 15 đỏ/28 test.
  Đối chiếu nền sạch 199cbc496 (stash toàn bộ thay đổi): 13/15 tệp đó đã
  đỏ sẵn trên nền (25 test, gồm các guard dấu tiếng Việt trỏ src/lib và
  pin cũ) — không phải do vòng này. Hai tệp đỏ thêm do chuỗi lớp mới
  (round72-s2-ui 2 test, round42-s4-a11y 1 test do ghi chú chứa literal
  lớp bị guard quét) đã xử lý: cập nhật pin round72, viết lại ghi chú
  không chứa literal; chạy lại cùng round80/81/82 S3: 6 tệp, 40/40 xanh.
- `tsc --noEmit`: OOM ở heap 768, xanh (exit 0) ở heap 1024 khi RAM trống ~1,7GB.
- Screen-reader thật: BLOCKED trong VM (không có NVDA/VoiceOver/Orca) —
  không tuyên bố đã test SR; guard tĩnh không thay kiểm chứng SR hay
  web-checker live.

## Residual

- Kiểm chứng forced-colors thật trên Windows High Contrast và
  screen-reader thật vẫn cần môi trường ngoài VM.
- 13 tệp guard đỏ sẵn trên nền 199cbc496 (25 test) nằm ngoài phạm vi S3
  vòng này, cần slice sở hữu xử lý; không sửa hộ để tránh chồng phạm vi.

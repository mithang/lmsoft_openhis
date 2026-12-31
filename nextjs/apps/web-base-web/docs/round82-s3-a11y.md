# Vòng 82 S3 — a11y web-base-web: viền tiêu điểm forced-colors của hộp thoại xác nhận

Quy trình: Planning → Review → Development → Testing → Review → Publishing
(1 commit trên branch slice, không merge/push).

## Planning — rà soát

Rà toàn bộ `src/components/**` theo các lớp khuyết còn khả thi sau vòng
81: forced-colors Highlight/GrayText, trả tiêu điểm khi nút tự gỡ,
aria-label khớp chữ nhìn thấy (WCAG 2.5.3), đích chạm < 44px,
role alert/status lồng sai.

- Shell.tsx không có `forced-colors:` tại chỗ, nhưng globals.css (ngoài
  phạm vi slice) đã có khối `@media (forced-colors: active)` với
  `[class]:focus-visible { outline: 3px solid Highlight }` phủ mọi
  phần tử focus-visible của khung — không sửa trùng.
- Mọi đích nhận tiêu điểm chương trình có `focus:outline-none` kèm ring
  (hộp lỗi LoginForm/LogoutButton/AppOrgAuthClient…) đều đã có đủ bộ bốn
  lớp `focus:forced-colors:!outline !outline-2 !outline-offset-2
  !outline-[Highlight]` từ các vòng trước.
- Còn sót đúng một cụm: ba nút của `OceanConfirmDialog.tsx` (Hủy bỏ,
  xác nhận thường, xác nhận phá hủy) chỉ có
  `focus:forced-colors:!outline-[Highlight]` — tức chỉ đặt **màu**
  viền, không đặt kiểu/độ dày/lệch viền.

## Review — vì sao là khuyết thật

Hộp thoại mở thì mã đưa tiêu điểm chương trình vào nút Hủy bỏ
(`cancelRef.current?.focus()`). Nếu người dùng mở hộp thoại bằng chuột,
tiêu điểm đó không phải `focus-visible`, nên chỉ nhánh `focus:` áp dụng:
`focus:outline-none` tắt viền, `focus:ring-2` là box-shadow — bị hệ
thống loại bỏ ở forced-colors (Windows High Contrast) — và lớp
forced-colors hiện tại chỉ đổi màu của một viền đang `none`. Kết quả:
nút Hủy bỏ đang giữ tiêu điểm mà không nhìn thấy ở forced-colors,
đúng tình huống vòng 67 S3 tuyên bố đã sửa nhưng sửa thiếu ba lớp
kiểu/độ dày/lệch. Khối globals.css chỉ phủ `:focus-visible` nên không
cứu được tiêu điểm chương trình sau bấm chuột này.

Quyết định senior tự duyệt: bổ sung đủ bộ bốn lớp như mẫu đã dùng ở
LoginForm/LogoutButton/AppOrgAuthClient cho cả ba nút, giữ nguyên
giao diện thường (mẫu 3 trắng, một xanh #003087, đỏ chỉ thao tác phá
hủy), đích chạm 44px, Esc/Tab/trả tiêu điểm và mọi nghiệp vụ.

## Development

- Test đỏ trước: `tests/unit/round82-s3-a11y.test.ts`.
- Sửa duy nhất `src/components/OceanConfirmDialog.tsx`: ba chuỗi lớp
  nút thêm `focus:forced-colors:!outline
  focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2`
  trước lớp màu Highlight sẵn có; ghi chú vòng 82 trong đầu tệp.

## Testing

- Targeted vitest (heap 768) cho test vòng 82: đỏ trước, xanh sau.
- Hồi quy các test a11y liên quan hộp thoại/forced-colors.
- `tsc --noEmit` nếu RAM cho phép; báo thật kết quả.
- Screen-reader thật: BLOCKED trong VM (không có NVDA/VoiceOver/Orca)
  — không tuyên bố đã test SR; guard tĩnh không thay kiểm chứng SR
  hay web-checker live.

## Residual

- Kiểm chứng forced-colors thật trên Windows High Contrast và
  screen-reader thật vẫn cần môi trường ngoài VM.

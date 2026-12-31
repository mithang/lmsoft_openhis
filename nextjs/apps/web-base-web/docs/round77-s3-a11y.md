# Vòng 77 S3 web-base-web — a11y BaseCrudClient + vệt sót

Quy trình 6 bước: Planning → Review → Development → Testing →
Review → Publishing (parent merge/push). Phạm vi duy nhất:
`src/components/` + `tests/unit/round77-s3-a11y.test.ts` + tài
liệu này. Không chạm `Shell.tsx`, `globals.css`, `src/app`.

## Planning / Review

Rà toàn bộ `src/components/` (trừ Shell) sau vòng 73–76:
BaseCrudClient là component lớn còn sót — `inputCls` dùng
chung là placeholder duy nhất chưa có GrayText ở
forced-colors, 15 vạch trái chưa có Highlight, trả tiêu điểm
gọi `focus()` vô điều kiện. Vệt sót nhỏ: hộp lỗi
LogoutButton, hộp rỗng/chip VisitNumChart, liên kết SSO
LoginForm. Đích chạm: rà mọi điều khiển tương tác trong
components không còn đích nào dưới 44px (bốn lớp dùng chung
BaseCrudClient đều min-h/min-w 44px) — thêm guard chống hồi
quy thay vì sửa.

Đối chiếu guard chuỗi chính xác của test cũ quanh từng điểm
sửa trước khi sửa; dòng focus bị ghim giữ nguyên, tiền kiểm
đứng trước dạng guard.

## Development (test đỏ trước: 8 đỏ / 2 xanh)

- `BaseCrudClient.tsx`: `inputCls` thêm
  `forced-colors:placeholder:text-[GrayText]` (phủ ô từ khóa,
  ô lọc, mọi ô biểu mẫu/textarea); 10/15 vạch trái thêm
  `forced-colors:border-l-[Highlight]`; thêm
  `isFocusableTarget`/`mainTarget`/`focusFirst` (tiền kiểm
  `isConnected` + `getComputedStyle` visibility/display +
  `closest('[inert],[aria-hidden="true"]')`, xác nhận
  `document.activeElement`, lùi dần rồi về
  `main[tabindex="-1"]`) áp cho 5 đường trả tiêu điểm: hủy
  biểu mẫu (`focusAddOrTable`), xóa điều kiện lọc, lưu panel
  liên hệ, hủy panel về nút mở, tải lại danh sách chính.
- `LogoutButton.tsx`: vạch đỏ hộp lỗi thêm Highlight.
- `VisitNumChart.tsx`: vạch trái hộp rỗng thêm Highlight.
- `LoginForm.tsx`: vạch trái liên kết SSO thêm Highlight.

## Testing

- Targeted `round77-s3-a11y.test.ts`: PASS 10/10.
- Liên quan 30 file quanh 4 component đã sửa: nền
  `30a2c33b1` đã đỏ sẵn 11 file / 20 test; sau sửa không phát
  sinh đỏ mới (3 đỏ tạm phát sinh ở round59/60/74-s2 do guard
  chuỗi chính xác đã hoàn thành residual như dưới).
- `tsc --noEmit` heap 512MB OOM (RAM trống ~849MB lúc chạy)
  — chưa chứng minh được bằng tsc vòng này, không ép build.

## Residual

- Guard chuỗi chính xác ngoài phạm vi slice chặn thêm lớp
  Highlight: 5 vạch BaseCrudClient (hộp lỗi round59-s2, bốn
  hộp alert round60-s2), huy hiệu phạm vi + hai chip chú
  giải VisitNumChart (round74-s2), vạch trái hộp lỗi
  Mau3States (round71-s2, residual từ vòng 72), dòng chữ SSO
  LoginForm (round74/76-s2). Cần slice sở hữu test cập nhật
  guard rồi mới thêm lớp được.
- Điểm focus BaseCrudClient còn lại (cây loại/cấp cha/mã,
  panel liên hệ, lưu biểu mẫu, `failField`, `requireType`)
  bị ghim ngữ cảnh chính xác (round26/34/52/64/68) nên chưa
  tiền kiểm visibility/inert/aria-hidden được.
- Trình đọc màn hình thật BLOCKED trong VM (không có
  NVDA/VoiceOver/Orca); guard quét tĩnh không thay kiểm
  chứng live/web-checker.

# Vòng 71 S3 — a11y DetailGroups / VisitNumChart / form-a11y (web-base-web)

Nền: `01b95e5d2`, nhánh `dot-r71-baseweb-s3-a11y`, worktree
`~/workspace/wt-r71-s3-a11y`. Phạm vi: `src/components/DetailGroups.tsx`,
`src/components/VisitNumChart.tsx`, `src/lib/form-a11y.ts`,
`tests/unit/round71-s3-a11y.test.ts`, tài liệu này, và cập nhật test cũ
khóa đúng các file trên (dot-r27, dot-r28, r13-s6, round18, round61,
round67). Không merge/push (Publishing thuộc parent), không HO71,
không Shell.tsx, không đăng nhập, không build.

## Planning → Review

Rà ba tệp theo các họ được giao (forced-colors Highlight/GrayText,
tiêu điểm thấy được, aria khớp chữ hiện, đích chạm 44px, trả tiêu
điểm khi nút tự gỡ, không cướp tiêu điểm), đối chiếu các vòng
22/27/28/40/43/44/51/61/62/67/70 đã sửa trước trên chính các tệp:

- Đích chạm: liên kết thử lại/trạng thái 44×44px, chip chú giải và
  thẻ tổng ≥44px, DetailGroups chỉ đọc không phần tử tương tác —
  không còn lỗi, giữ guard quét `min-h-[<44px]`.
- Aria khớp chữ hiện: hai liên kết không aria-label đè chữ hiện,
  vùng biểu đồ/bảng có nhãn khớp caption — giữ guard.
- Không cướp tiêu điểm: hai component chỉ đọc, không `focus()`/
  `autoFocus` — giữ guard.
- Còn sót ba lỗi thật dưới đây.

## Development — lỗi thật và sửa tối thiểu

1. **VisitNumChart chưa từng có Highlight (forced-colors):** 6 viền
   `focus-visible` (4 liên kết thử lại/trạng thái ở hai nhánh lỗi,
   2 vùng cuộn biểu đồ/bảng) chỉ màu tác giả `#003087`, ring là
   box-shadow bị forced-colors gỡ. Chuỗi SVG ngoại trú `#003087`
   nét liền / nội trú `#768692` nét đứt, lưới ngang và chữ trục đều
   bị ép về cùng CanvasText; ô mẫu chú giải nét liền là nền màu bị
   ép về Canvas nên biến mất, hai chuỗi chỉ còn phân biệt bằng nét
   đứt. Nay: viền tiêu điểm ép `Highlight`; ngoại trú `Highlight`,
   nội trú + lưới `GrayText`, trục/chữ `CanvasText`, viền điểm dữ
   liệu `Canvas` (đường, điểm, ô mẫu chú giải, vạch thẻ tổng, chấm
   huy hiệu, vạch trên khung biểu đồ/bảng, vạch đầu mục). Giao diện
   thường giữ nguyên mẫu 3 trắng/xám một xanh.
2. **DetailGroups trùng id + giá trị trống lặng:** id tiêu đề
   `detail-group-title-${gi}` chỉ theo chỉ số nhóm — hai khối
   DetailGroups trên cùng trang trùng id, `aria-labelledby` của khối
   sau trỏ về tiêu đề khối đầu. Nay tiền tố `useId()` duy nhất theo
   instance. Giá trị trống hiện "—" (fmtDetail đã đổi null thành
   "—" nên nhánh rỗng cũ gần như không chạy) không có chữ cho trình
   đọc màn hình, dấu gạch bị bỏ qua nghe như nhãn không giá trị.
   Nay cả rỗng lẫn "—" hiện gạch `aria-hidden` kèm sr-only "Chưa
   có dữ liệu" như ClientsDataPanel. Vạch trái một xanh ép
   `Highlight` ở forced-colors (hộp rỗng, đầu nhóm, hộp nhóm rỗng).
3. **form-a11y `focusRestoreTarget` thiếu trạng thái không nhận
   được tiêu điểm:** nút mở còn trong DOM, không disabled nhưng
   `visibility:hidden` (vẫn có rect nên kiểm tra display:none vòng
   70 lọt), nằm trong cây inert/aria-hidden, hoặc là phần tử gốc
   html thì `focus()` lặng lẽ thất bại, tiêu điểm rơi về đầu trang.
   Thêm cờ tùy chọn `unfocusable`: có cờ thì lùi về main/none như
   nút đã gỡ/khóa; không truyền cờ giữ nguyên hành vi vòng 27/44.

## Testing

- Test đỏ trước: `round71-s3-a11y.test.ts` 7 fail / 3 pass (guard)
  trên nền, gồm render thật hai khối DetailGroups trùng id và giá
  trị "—" thiếu chữ sr-only.
- Sau sửa: test vòng 71 xanh 10/10. Targeted toàn bộ test nhắc
  DetailGroups/VisitNumChart/form-a11y trừ 6 file fail sẵn ở nền:
  30 file / 228 test xanh. `tsc --noEmit` exit 0.
- 6 file fail sẵn ở nền `01b95e5d2` (chứng minh bằng stash chạy lại:
  7 test fail, không liên quan vòng này): dot3380, round13-s2,
  round35-s2, round40 (1 test LogoutButton), round53, round58.
  Không sửa các file đó vì ngoài phạm vi được giao.

## Review → Publishing

Chỉ trình bày/ngữ nghĩa truy cập: không đổi dữ liệu, API, route,
data-testid, câu chữ nhìn thấy; class forced-colors đặt cuối
className để giữ chuỗi khóa cũ ở test vòng trước. Worker commit 1
commit trên nhánh, parent merge/push/rebuild/live-check.

## Residual trung thực

- Trình đọc màn hình thật BLOCKED trong VM (không có
  NVDA/VoiceOver/Orca) và forced-colors thật chưa kiểm bằng mắt;
  guard tĩnh + render server không thay web-checker live của
  controller (Tab qua 2 vùng cuộn + 4 liên kết, bật Windows High
  Contrast xem hai chuỗi biểu đồ).
- `OceanConfirmDialog` ngoài phạm vi vòng này chưa truyền cờ
  `unfocusable` (tính từ `getComputedStyle(opener).visibility`,
  `opener.closest('[inert],[aria-hidden="true"]')`,
  `opener === document.documentElement`) — vòng a11y sau nối dây
  để đóng hẳn lỗi 3 ở nơi gọi.
- `role="status"` trên hộp rỗng tĩnh của DetailGroups giữ theo
  quy ước dot-3412/vòng 61, chưa đổi trong vòng này.

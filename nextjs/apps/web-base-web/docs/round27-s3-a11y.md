# Vòng 27 S3 web-base-web — accessibility/form

Nền: V2.2 `88bd8c97c`, nhánh `dot-r27-baseweb-s3-a11y`, worktree
`~/workspace/wt-r27-s3`. Worker chỉ commit, không merge/push,
không đụng HO71.

## 1. Planning

Rà soát WCAG 2.2 AA (2.4.3 thứ tự tiêu điểm, 2.4.7 tiêu điểm
nhìn thấy, 2.5.8 đích chạm, 1.4.3 tương phản) trên component
dùng chung còn khoảng trống sau vòng 26 S4 (BaseCrudClient).
Defect thật còn lại, xác nhận bằng đọc mã:

- `OceanConfirmDialog` (dùng chung BaseCrudClient +
  AppOrgAuthClient): Esc/Tab chỉ nghe trên nền hộp thoại — bấm
  vào chữ trong thẻ làm tiêu điểm rơi về `body`, Esc chết và Tab
  đi ra nền sau lưng `aria-modal`. Đóng khi nút mở đã bị vô hiệu
  (thao tác đang ghi) hoặc đã gỡ khỏi DOM (dòng bị xóa, biểu mẫu
  đã đóng) thì `focus()` lặng lẽ không tác dụng, tiêu điểm rơi
  về đầu trang. `request` là đối tượng inline ở nơi gọi nên đổi
  danh tính mỗi lần cha render, effect cũ kéo tiêu điểm về nút
  Hủy mỗi lần render lại.
- `AppOrgAuthClient`: Lưu/Ủy quyền tất cả/Hủy tất cả đặt `busy`
  làm nút đang giữ tiêu điểm (hoặc nút mở hộp thoại) bị vô hiệu,
  ghi xong không đưa tiêu điểm tới thông báo/lỗi. Ba nút thử tải
  lại (danh sách ứng dụng, danh sách cơ sở, trạng thái cũ) tự gỡ
  khỏi DOM khi bắt đầu tải/tải xong nên tiêu điểm rơi về đầu
  trang cả khi thành công lẫn khi lỗi lại.

Senior tự duyệt: chỉ sửa quản lý tiêu điểm ở hai component trên
+ helper thuần `focusRestoreTarget` trong `src/lib/form-a11y.ts`,
không đổi nghiệp vụ/API/route/data-testid, không `tabIndex`
dương, tránh file premium S2 (Shell/globals/trang chủ — chỉ đọc
`main[tabindex="-1"]` sẵn có của Shell làm đích lùi). DOD: test
đỏ trước, targeted xanh, tsc phạm vi xanh, đích chạm 44px và
tương phản AA khóa bằng test.

## 2. Review (kế hoạch)

Phạm vi 3 file mã + 1 test + tài liệu này, không chồng premium
S2, không Shell.tsx/globals.css/BaseCrudClient (chỉ hưởng lợi
qua hộp thoại dùng chung).

## 3. Development

- Hộp thoại: nghe Esc/Tab toàn cục (capture) khi mở; chỉ chuyển
  đóng→mở mới ghi nút mở và vào nút Hủy an toàn; đóng thì trả
  tiêu điểm theo `focusRestoreTarget` — nút mở còn dùng được thì
  về nút mở, bị vô hiệu/đã gỡ/là body thì lùi về `main`.
- Ủy quyền cơ sở: `pendingFocusRef` chỉ đặt khi người dùng chủ
  động bấm ghi/thử tải lại; ghi xong về thông báo hoặc hộp lỗi,
  tải lại cơ sở xong về dòng đếm hoặc hộp lỗi, tải lại ứng dụng
  xong về ô chọn ứng dụng (rỗng thật thì lùi về `main`) hoặc hộp
  lỗi. Tải đầu, đổi ứng dụng và tải lại do thay đổi bên ngoài
  không cướp tiêu điểm. Vùng nhận tiêu điểm `tabIndex={-1}` +
  viền `focus-visible` ocean; ba nút ghi thêm `aria-busy`.

## 4. Testing

- Test đỏ trước: `round27-s3-a11y.test.ts` 11 đỏ / 3 xanh trên
  nền chưa sửa.
- Sau sửa: test vòng 27 (14) + dot-r22-s4, round25-s4b,
  round26-s4, dot3359, round14-s3, round16-s1 — 7 file, 82
  test xanh; chạy lại cặp vòng 27 + dot3359 sau sửa
  `wasOpenRef`: 24 xanh.
- `tsc --noEmit -p tsconfig.json` phạm vi app: xanh.
- Không next build, không login, không POST ghi trong slice này.

## 5. Review (kết quả)

Đối chiếu: nhãn theo dòng của ô tích/nút ủy quyền giữ nguyên
(vòng 22), đích chạm nút/ô nhập/dòng ô tích ≥44px, chữ thông
báo/đếm/lỗi ≥4.5:1 và viền tiêu điểm ≥3:1 khóa bằng test tương
phản, không `tabIndex` dương trong hai file sửa.

Residual trung thực: **chưa kiểm bằng trình đọc màn hình thật**
(NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live trên
web thật trong slice này — chỉ khóa logic tiêu điểm/nhãn bằng
test đơn vị và đọc mã; web-checker live của vòng cần xác nhận
bằng bàn phím thật (Esc sau khi bấm vào thẻ hộp thoại, Tab vòng
trong hộp thoại, tiêu điểm sau ghi/tải lại ủy quyền).

## 6. Publishing

Parent verify, merge, push và xóa nhánh/worktree đã merge.
Worker dừng ở commit trên `dot-r27-baseweb-s3-a11y`.

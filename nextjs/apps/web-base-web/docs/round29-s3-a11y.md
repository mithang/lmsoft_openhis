# Vòng 29 S3 web-base-web — a11y/form: biểu mẫu đổi mật khẩu mất tiêu điểm

Nền V2.2 `3886acac5`, nhánh `dot-r29-baseweb-s3-a11y`, worktree
`~/workspace/wt-r29-baseweb-s3-a11y`. Không merge/push, không
đụng HO71, tránh Shell.

## 1. Planning

Họ disjoint vòng này: biểu mẫu đổi mật khẩu cá nhân
`ChangePasswordClient` (mới ở vòng 28 S2 MustChangePassword,
chưa qua rà a11y; vòng 22–28 đã xử lưới CRUD, phân trang, tab,
hộp thoại xác nhận, panel chọn/cây chọn, nút tải lại/đăng
xuất/đăng nhập — không chạm file này). Rà WCAG 2.2 AA (2.4.3
thứ tự tiêu điểm, 3.3.1 nhận diện lỗi, 3.3.2 nhãn/gợi ý,
1.3.5 xác định mục đích nhập, 4.1.3 thông báo trạng thái) tìm
được lỗi thật:

- Nút gửi và hai ô mật khẩu tự vô hiệu bằng `disabled={busy}`
  gốc khi đang gửi: bấm nút hoặc Enter trong ô xác nhận thì
  phần tử đang giữ tiêu điểm bị vô hiệu, tiêu điểm rơi về đầu
  trang; lỗi máy chủ/thông báo thành công hiện ra không nhận
  tiêu điểm nên người dùng bàn phím không biết kết quả.
- Không có thẻ `form`: Enter ở ô mật khẩu mới không gửi được,
  chỉ ô xác nhận có handler Enter riêng.
- Lỗi validate hiện hai lần (banner `role="alert"` + dòng lỗi
  dưới ô) và banner không xóa khi sửa ô — đọc trùng rồi đọc
  lỗi cũ.
- Gợi ý quy tắc mật khẩu không gắn `aria-describedby` vào ô
  nào; ô tài khoản không `id`/`htmlFor`/`name`/`autocomplete`;
  dấu `*` bắt buộc nằm trong nhãn đọc thành tiếng.

Senior tự duyệt: sửa đúng một file theo mẫu đã chốt vòng 25
S4b/28 S4 — `aria-disabled` + guard `busyRef` sẵn có, ô mật
khẩu `readOnly` khi đang gửi (giữ tiêu điểm, không sửa giữa
chừng), lỗi máy chủ/thông báo nhận tiêu điểm qua vùng
`tabIndex={-1}` sau khi hết bận, thẻ `form` thật, lỗi validate
chỉ ở đúng ô, gợi ý gắn `aria-describedby`, nhãn `htmlFor`
tường minh, dấu `*` `aria-hidden`. Không đổi nghiệp vụ/API/
route/`window.confirm`/thứ tự validate, không `tabIndex`
dương. DOD: test đỏ trước, targeted xanh, `tsc` phạm vi xanh,
đích chạm ≥44px giữ nguyên, tiếng Việt có dấu.

## 2. Review (kế hoạch)

Phạm vi 1 file mã (`src/app/doi-mat-khau/ChangePasswordClient.tsx`)
+ test mới `round29-s3-a11y.test.ts` + tài liệu này. Không
chồng slice khác vòng 29, không Shell/globals/gói dùng chung.

## 3. Development

- Thẻ `form` `noValidate` có nhãn "Biểu mẫu đổi mật khẩu cá
  nhân", `onSubmit` chặn mặc định rồi gọi `submit()`; nút
  `type="submit"`; bỏ handler Enter riêng của ô xác nhận.
- Nút gửi `aria-disabled={busy}` + `aria-busy`, guard
  `busyRef` đứng đầu `submit()` chặn gửi lặp đúng như cũ (kể
  cả Enter/click khi đang bận qua form).
- Hai ô mật khẩu `readOnly={busy}` + `aria-readonly` thay
  `disabled={busy}`.
- Lỗi máy chủ/thông báo thành công: `ref` + `tabIndex={-1}`,
  cờ `pendingResultFocusRef` đưa tiêu điểm tới kết quả khi
  `busy` về false; phiên hạn chế đổi xong vẫn chuyển trang chủ
  như cũ, không nhận tiêu điểm thừa.
- `failField` không còn `setError` banner trùng; lỗi validate
  chỉ ở dòng dưới ô sai + `aria-invalid` + tiêu điểm về ô sai.
- Gợi ý `id="change-password-hint"` gắn `aria-describedby` cả
  hai ô (kèm id lỗi khi có); nhãn `htmlFor` tường minh; ô tài
  khoản `name`/`autoComplete="username"`; dấu `*` bọc
  `aria-hidden`, `aria-required` giữ nguyên.

## 4. Testing

- Test đỏ trước: `round29-s3-a11y.test.ts` 7 đỏ / 2 xanh trên
  nền chưa sửa.
- Sau sửa: targeted xanh (ghi số thật ở báo cáo commit), kèm
  `dot-r28-s2-mustchange` + a11y vòng 27/28, `tsc` phạm vi app.
- Không build, không login, không POST thật trong slice này.

## 5. Review (kết quả)

Đối chiếu: guard gửi lặp giữ nguyên điều kiện cũ; nghiệp vụ
validate/confirm/BFF/xóa ô/chuyển trang phiên hạn chế không
đổi (khóa bằng test); không `tabIndex` dương; đích chạm 48px
giữ nguyên; tiếng Việt có dấu.

## 6. Publishing

Worker chỉ commit trên nhánh `dot-r29-baseweb-s3-a11y`, không
merge/push — parent merge/push sau review.

Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
(NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live
trong slice này. Web-checker live của vòng cần xác nhận bằng
bàn phím thật trên trang đổi mật khẩu: Enter ở ô mật khẩu mới
gửi được, tiêu điểm không rơi về đầu trang khi đang gửi, lỗi
máy chủ/thông báo thành công nhận tiêu điểm.

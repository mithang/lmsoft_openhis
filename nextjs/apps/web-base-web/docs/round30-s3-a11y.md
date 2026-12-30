# Vòng 30 S3 web-base-web — a11y: trang hệ thống lỗi/không tìm thấy mất mốc main và tiêu điểm

Nền V2.2 `1983409d3`, nhánh `dot-r30-baseweb-s3-a11y`, worktree
`~/workspace/wt-r30-s3`. Không merge/push, không đụng HO71,
tránh Shell.tsx, middleware/CSRF, catalog typed, session,
premium S2, docs matrix.

## 1. Planning

Họ disjoint vòng này: trang hệ thống `src/app/error.tsx` +
`src/app/not-found.tsx` (lần chạm cuối vòng 15 S5 premium
ocean, chưa qua rà a11y riêng; vòng 21–29 đã xử lưới CRUD,
phân trang, tab, hộp thoại xác nhận, panel chọn/cây chọn, nút
tải lại/đăng xuất/đăng nhập, biểu mẫu đổi mật khẩu — không chạm
hai file này). Rà WCAG 2.2 AA (1.3.1 mốc landmark, 2.4.3 thứ
tự tiêu điểm, 2.4.6 tiêu đề/nhãn, 4.1.3 thông báo trạng thái,
1.4.3 tương phản, 2.5.8 đích chạm) tìm được lỗi thật:

- Trang lỗi gắn `role="alert"` lên thẻ `main`: vai trò alert
  ghi đè mốc main ngầm, người dùng trình đọc màn hình mất mốc
  nội dung chính và cả hai nút hành động nằm trong vùng alert.
- Error boundary thay toàn bộ nội dung khi lỗi nhưng tiêu đề
  không nhận tiêu điểm (không ref/tabIndex/useEffect): tiêu
  điểm rơi về đầu trang, người dùng bàn phím không biết trang
  vừa đổi thành trang lỗi; đoạn hướng dẫn và mã lỗi không gắn
  `aria-describedby` vào tiêu đề.
- Trang không tìm thấy: mốc main không có tên (thiếu
  `aria-labelledby` tới h1), đoạn hướng dẫn không gắn với
  tiêu đề.

Senior tự duyệt: bỏ `role="alert"` khỏi main để trả mốc main,
h1 trang lỗi `tabIndex={-1}` + ref + useEffect đưa tiêu điểm
tới tiêu đề mỗi khi `error` đổi (kể cả thử lại vẫn lỗi), gắn
`aria-describedby` tới đoạn hướng dẫn và đoạn mã lỗi khi có;
cả hai trang main `aria-labelledby` tới h1 có id tường minh.
Không đổi logic reset/đường về trang tổng quan/giao diện,
không tabIndex dương, đích chạm 48px và tương phản AA giữ
nguyên. DOD: test đỏ trước, targeted xanh, tsc phạm vi xanh,
tiếng Việt có dấu.

## 2. Review (kế hoạch)

Phạm vi 2 file mã (`src/app/error.tsx`,
`src/app/not-found.tsx`) + test mới `round30-s3-a11y.test.ts`
+ tài liệu này. Không chồng slice khác vòng 30, không
Shell/globals/gói dùng chung.

## 3. Development

- `error.tsx`: import `useEffect`/`useRef`; bỏ
  `role="alert"`, main `aria-labelledby="trang-loi-tieu-de"`;
  h1 id + ref + `tabIndex={-1}` + `aria-describedby` (kèm id
  đoạn mã lỗi khi có digest) + viền focus-visible theo mẫu
  các vòng trước; useEffect `[error]` đưa tiêu điểm tới tiêu
  đề; đoạn hướng dẫn id `trang-loi-mo-ta`, đoạn mã lỗi id
  `trang-loi-ma`.
- `not-found.tsx`: main
  `aria-labelledby="khong-tim-thay-tieu-de"`, h1 id +
  `aria-describedby="khong-tim-thay-mo-ta"`, đoạn hướng dẫn
  mang id đó.

## 4. Testing

- Test đỏ trước: `round30-s3-a11y.test.ts` 4 đỏ / 3 xanh trên
  nền chưa sửa.
- Sau sửa: targeted xanh (ghi số thật ở báo cáo commit), kèm
  `dot-r15-s5-premium-ocean` (khóa cũ trang hệ thống), tsc
  phạm vi app. Không build, không login, không POST thật.

## 5. Review (kết quả)

Đối chiếu: mốc main trả lại và có tên ở cả hai trang; tiêu
điểm tới tiêu đề lỗi, Tab tiếp tới nút Thử lại; mô tả/mã lỗi
gắn đúng tiêu đề; logic reset/đường về, đích chạm 48px,
tương phản AA không đổi (khóa bằng test); không tabIndex
dương; tiếng Việt có dấu.

## 6. Publishing

Worker chỉ commit trên nhánh `dot-r30-baseweb-s3-a11y`, không
merge/push — parent merge/push sau review.

Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
(NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live
trong slice này. Web-checker live của vòng cần xác nhận bằng
bàn phím thật: gây lỗi trang rồi kiểm tiêu điểm tới tiêu đề
"Đã xảy ra lỗi", Tab tiếp tới nút Thử lại, mốc main còn
nguyên; mở địa chỉ không tồn tại kiểm mốc main có tên "Không
tìm thấy trang".

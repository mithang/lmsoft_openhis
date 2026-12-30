# Vòng 28 S4 web-base-web — a11y/form: nút hành động tự vô hiệu mất tiêu điểm

Nền V2.2 `900269683`, nhánh `dot-r28-baseweb-s4-a11y`, worktree
`~/workspace/wt-r28-s4`. Không merge/push, không đụng HO71.

## 1. Planning

Rà soát WCAG 2.2 AA (2.4.3 thứ tự tiêu điểm, 2.4.7 tiêu điểm
nhìn thấy, 3.3.1 nhận diện lỗi, 4.1.3 thông báo trạng thái,
2.5.8 đích chạm, 1.4.3 tương phản) trên các họ a11y đã sửa ở
vòng 18–27 (lưới CRUD, phân trang, panel chọn/cây chọn, tab/
liên hệ dạng bào chế, hộp thoại xác nhận + ủy quyền cơ sở,
công cụ dot160). Họ còn lỗi thật: **nút hành động tự vô hiệu
bằng thuộc tính `disabled` gốc ngay khi đang giữ tiêu điểm** —
trình duyệt gỡ tiêu điểm khỏi nút bị vô hiệu, tiêu điểm rơi về
đầu trang suốt lúc chờ, và lỗi kết quả hiện ra dạng
`role="alert"` không nhận tiêu điểm được nên người dùng bàn
phím không tới được lỗi:

- `ClientsDataPanel`: nút Tải lại `disabled={loading}`; tải lại
  lỗi thì hộp lỗi không nhận tiêu điểm (vòng 22 chỉ trả tiêu
  điểm về nút sau khi tải xong).
- `LogoutButton`: nút Đăng xuất `disabled={busy}
  loading={busy}` qua `AppButton`; đăng xuất lỗi thì tiêu điểm
  ở đầu trang, nút bật lại mà không được nhận tiêu điểm.
- `LoginForm`: nút gửi `loading={loading}` qua `AppButton`
  (thành `disabled` gốc); lỗi máy chủ/mạng hiện ra mà tiêu
  điểm ở đầu trang, đồng thời `aria-describedby` gắn hộp lỗi
  vào cả hai trường dù không trường nào `aria-invalid` — trình
  đọc màn hình đọc lỗi như mô tả của cả tên đăng nhập lẫn mật
  khẩu. Thêm nữa kiểm trống chạy trước khóa gửi lặp nên Enter
  với ô đã xóa trắng trong lúc yêu cầu đang bay ghi đè lỗi và
  cướp tiêu điểm giữa chừng.

Mẫu sửa đã chốt ở vòng 25 S4b (`BaseDot160Tools`, cùng chuẩn
nút bận của HIS/EMR quản trị): `aria-disabled` + handler tự
chặn đúng điều kiện cũ, tiêu điểm ở yên trên nút, nhãn nút đổi
sang trạng thái đang xử lý kèm `aria-busy`; lỗi kết quả nhận
tiêu điểm qua vùng `tabIndex={-1}` viền ocean.

Senior tự duyệt: chỉ sửa quản lý tiêu điểm/nhãn ở ba component
trên, không đổi nghiệp vụ/API/route/`data-testid`, không sửa
gói dùng chung `ui-web`, không `tabIndex` dương, tránh
Shell/globals/trang chủ của slice premium. DOD đo được: test đỏ
trước, targeted xanh, `tsc` phạm vi app xanh, đích chạm
≥44px, tương phản AA khóa bằng test, tiếng Việt có dấu, khóa
gửi lặp đăng nhập/đăng xuất giữ nguyên đúng điều kiện cũ.

## 2. Review (kế hoạch)

Phạm vi 3 file mã (`ClientsDataPanel.tsx`, `LogoutButton.tsx`,
`LoginForm.tsx`) + 1 test mới + 2 test cũ khóa đúng chuỗi bị
thay (vòng 17 mô tả lỗi đăng nhập, dot1966 nút đăng xuất —
cập nhật kỳ vọng sang mẫu mới, không nới lỏng) + tài liệu này.
Không chồng slice premium/session/typed, không Shell.tsx/
globals.css/gói dùng chung.

## 3. Development

- Tải lại dữ liệu khởi tạo: `aria-disabled={loading}` + guard
  `if (loading) return;`, nhãn "Đang tải…" và `aria-busy` giữ
  nguyên; tải lại do người dùng bấm xong thì lỗi nhận tiêu
  điểm, thành công trả về nút Tải lại; tải đầu không cướp tiêu
  điểm.
- Đăng xuất: bỏ `disabled`/`loading` gốc, `aria-disabled` +
  `aria-busy`, guard `busyRef` giữ nguyên, nhãn "Đang đăng
  xuất…"; lỗi đăng xuất nhận tiêu điểm qua vùng `tabIndex -1`.
- Đăng nhập: khóa gửi lặp `submittingRef` chặn ngay đầu
  `onSubmit` trước kiểm trống; nút gửi `aria-disabled` +
  `aria-busy`, nhãn "Đang đăng nhập…", mật khẩu gửi nguyên
  không trim; lỗi máy chủ/mạng đặt cờ chờ rồi hộp lỗi nhận
  tiêu điểm khi hết bận, lỗi trường trống vẫn về đúng trường;
  `aria-describedby` chỉ gắn hộp lỗi vào trường đang
  `aria-invalid`, trường còn lại chỉ còn gợi ý của nó.
- Đích chạm: nút tải lại/đăng xuất ≥44×44px, nút gửi đăng nhập
  cao 48px, ô nhập 48px, nút Hiện/Ẩn mật khẩu 44×44px; viền
  `focus-visible` ocean trên mọi vùng nhận tiêu điểm mới.

## 4. Testing

- Test đỏ trước: `round28-s4-a11y.test.ts` 10 đỏ / 2 xanh trên
  nền chưa sửa.
- Sau sửa: test vòng 28 (12) + dot-r22-s4, round25-s4b,
  round27-s3, dot1945, dot1966, vòng 17 premium-ocean,
  dot3355 clients-data — 8 file, 79 test xanh.
- `tsc --noEmit -p tsconfig.json` phạm vi app: xanh.
- Rà thêm 9 file test cũ chạm ba component (round18-s2,
  round13-s2, dot3374, dot3380, dot3412, dot3418, dot-r26-s3,
  dot3352, dot3395): 7 test đỏ ở 5 file, chạy lại trên nền
  sạch `900269683` cho kết quả y hệt 7 đỏ / 77 xanh — đỏ có
  sẵn ngoài phạm vi slice này, không sửa lan.
- Không next build, không login, không POST ghi trong slice
  này (RAM/gate thuộc parent/web-checker).

## 5. Review (kết quả)

Đối chiếu: điều kiện chặn bấm lặp giữ đúng như cũ ở cả ba nút
(guard đồng bộ trước khi đổi trạng thái), nhãn tiếng Việt có
dấu đầy đủ, không ký tự CJK trong phạm vi sửa, chữ trắng trên
gradient ocean `#0a5c8c → #0a4d73` và chữ lỗi đỏ `#991b1b`
trên `#fef2f2` đạt ≥4.5:1, viền tiêu điểm `#0a5c8c` trên
trắng ≥3:1, khóa bằng test tương phản tính trực tiếp.

Residual trung thực: **chưa kiểm bằng trình đọc màn hình thật**
(NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live trên
web thật trong slice này — chỉ khóa logic tiêu điểm/nhãn bằng
test đơn vị và đọc mã; web-checker live của vòng cần xác nhận
bằng bàn phím thật (tiêu điểm ở yên trên nút khi tải lại/đăng
xuất/đăng nhập đang bận, lỗi kết quả nhận tiêu điểm, Enter lặp
không gửi hai lần).

## 6. Publishing

Parent verify, merge, push và xóa nhánh/worktree đã merge.
Worker dừng ở commit trên `dot-r28-baseweb-s4-a11y`, không
merge/push.

# Vòng 44 — a11y hộp thoại xác nhận + đăng nhập web-base-web (slice 3)

- Nền: `46e4dcb29` trên `V2.2`, branch `dot-r44-baseweb-s3-a11y`,
  worktree riêng `~/workspace/wt-r44-s3-a11y`.
- Phạm vi duy nhất của slice 3: `src/components/OceanConfirmDialog.tsx`,
  `src/components/LoginForm.tsx`, `src/lib/form-a11y.ts` (chỉ khi
  không trùng slice khác), test mới
  `tests/unit/round44-s3-a11y.test.ts` và tài liệu này.
  Không sửa Shell/globals/BaseCrudClient, không merge/push,
  không đăng nhập, không build, không đụng HO71,
  không commit `node_modules`/`.env.local`.
  `form-a11y.ts` còn được BaseCrudClient/BaseDot160Tools dùng
  nên slice này không sửa tệp đó; `LoginForm.tsx` không cần sửa
  (xem mục Review), chỉ sửa `OceanConfirmDialog.tsx`.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing.
- Tách bạch hai con số: ma trận **112/112 mục** PASS live là số
  mục chức năng; vòng review **44/100** là số vòng. Slice này
  không tự nâng mục nào và không tự tính vòng.

## 1. Planning (kế hoạch)

Rà a11y theo WCAG 2.2 AA trên hai bề mặt: hộp thoại xác nhận
dùng chung (giữ tiêu điểm/Tab, trả tiêu điểm, Escape,
aria-modal/labelledby/describedby, nhãn nút đóng/hủy tiếng
Việt, đích chạm ≥44px) và biểu mẫu đăng nhập (autocomplete
username/current-password, nhãn gắn trường, lỗi aria-live qua
role=alert, aria-invalid/describedby, tương phản chữ lỗi,
đích chạm ≥44px). Mẫu 3 trắng/xám một xanh `#003087` giữ
nguyên; không đổi nghiệp vụ/API/data-testid/điều hướng.

## 2. Review (rà soát kế hoạch, senior tự phê duyệt)

Một lỗi thật tại nền:

- `OceanConfirmDialog` nghe Esc/Tab ở pha capture trên
  `document` và chỉ `preventDefault`, không `stopPropagation`.
  Shell cũng nghe `Escape` trên `document` (pha bubble) để đóng
  menu thả xuống, nên một lần Esc khi hộp thoại `aria-modal`
  đang mở vừa hủy hộp thoại vừa đóng menu ở nền sau lưng hộp
  thoại. Phím Esc phải chỉ tác động lớp trên cùng; Tab đã bị
  giữ trong hộp thoại cũng không được lan xuống nền.

Phần còn lại đã đạt tại nền, khóa guard thay vì sửa:

- Hộp thoại: `role="alertdialog"`, `aria-modal="true"`,
  labelledby/describedby trỏ đúng id tiêu đề/nội dung, mở thì
  focus nút Hủy an toàn, đóng trả tiêu điểm về nút mở (lùi về
  main khi nút mở bị vô hiệu/đã gỡ), Tab vòng tròn hai nút kể
  cả khi tiêu điểm rơi về body, bấm đúng nền mới hủy, nhãn mặc
  định "Hủy bỏ" và gợi ý Esc tiếng Việt có dấu, hai nút
  `min-h-[44px] min-w-[44px]`.
- Đăng nhập: `autoComplete="username"` /
  `"current-password"`, nhãn `htmlFor` khớp id, lỗi trường
  trống có `aria-invalid` + describedby gồm id lỗi, lỗi hiển
  thị qua `AppAlert` tone danger của ui-web (`role="alert"`,
  tức aria-live assertive ngầm) và lỗi máy chủ nhận tiêu điểm
  qua vùng `tabIndex -1`, ô nhập/nút gửi/liên kết đăng nhập
  chung cao 48px, nút Hiện/Ẩn mật khẩu 44×44px.
- Tương phản tính bằng công thức WCAG: chữ lỗi red-800
  `#991B1B` trên red-50 `#FEF2F2` đạt 7,60:1; gợi ý/placeholder
  `#5A6B76` trên trắng 5,53:1; trắng trên `#003087` 11,85:1;
  trắng trên red-700 `#B91C1C` 6,47:1; gợi ý Esc `#4C6272`
  trên trắng 6,37:1 — đều vượt AA 4,5:1 cho chữ thường.

Residual ghi nhận, không sửa trong slice: nút Hiện/Ẩn mật khẩu
vừa có `aria-pressed` vừa đổi `aria-label` theo trạng thái
(mẫu ARIA xung đột — nên chọn một), nhưng khóa cũ
round13-s2/round19-s3b đang khóa `aria-pressed` và ba khóa cũ
khóa nhãn động; đổi mẫu cần parent cập nhật các khóa đó cùng
lúc, ngoài phạm vi tệp được phân công.

## 3. Development (thực hiện)

- `src/components/OceanConfirmDialog.tsx`: thêm
  `e.stopPropagation()` ở nhánh Escape (trước `onCancel`) và
  nhánh Tab khi giữ tiêu điểm thành công, kèm chú thích vòng
  44 ở đầu tệp và tại chỗ. Không đổi hành vi hủy/xác nhận,
  không đổi giao diện.
- Test mới `tests/unit/round44-s3-a11y.test.ts` (12 test):
  2 test discriminating cho stopPropagation (đỏ trước sửa),
  10 guard cho aria/focus/đích chạm/autocomplete/lỗi/tương
  phản, gồm kiểm hành vi thuần `trapFocusIndex` và
  `focusRestoreTarget` từ `form-a11y.ts` (chỉ đọc, không sửa).

## 4. Testing (kiểm thử)

- Test mới: đỏ 2/12 trước sửa (đúng hai test stopPropagation),
  xanh 12/12 sau sửa.
- Targeted kèm khóa cũ liên quan hộp thoại/đăng nhập/a11y
  (round27-s3, dot3359, round28-s4, round42-s4): 54/54 PASS
  (chạy bằng vitest của cây chính qua symlink `node_modules`,
  đã gỡ symlink trước commit). Khóa cũ round13-s2 chạy kèm
  có 1 test đỏ sẵn tại nền về `aria-current` phân trang trang
  chủ (9/10 PASS, phần đăng nhập PASS) — ngoài phạm vi slice,
  diff này không đụng trang chủ.
- Không build, không đăng nhập, không POST thật trong slice.

## 5. Review kết quả

- Diff chỉ trong tệp được phân công; không chuỗi tiếng Việt
  không dấu mới, không màu mới, không đổi data-testid.
- Chưa kiểm bằng trình đọc màn hình thật hay bàn phím live
  trong slice; web-checker của vòng cần xác nhận: mở hộp thoại
  xác nhận khi menu Shell đang mở (nếu dựng được trạng thái
  đó), nhấn Esc chỉ hủy hộp thoại và menu nền không bị đóng
  theo; Tab/Shift+Tab vòng trong hai nút; đóng hộp thoại tiêu
  điểm về nút mở; đăng nhập sai hiển thị lỗi và được đọc.

## 6. Publishing (phát hành)

Worker chỉ commit một commit trên nhánh
`dot-r44-baseweb-s3-a11y`, không merge, không push.
Parent verify/merge/push.

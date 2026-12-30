# Vòng 31 S1 web-base-web — tương phản nút Đăng xuất thanh bên máy tính

Nền V2.2 `585ab8888`, nhánh `dot-r31-baseweb-s1-logout-contrast`,
worktree `~/workspace/wt-r31-s1`. Không merge/push, không đụng
HO71, không sửa Shell.tsx.

## 1. Planning

Quan sát vòng 30: nút Đăng xuất ở thanh bên máy tính chữ rất
nhạt trên nền trắng. Truy nguyên nhân: nút dùng AppButton
secondary của gói ui-web (`bg-white` + `text-slate-800`) nhưng
nằm trong `aside`, nên quy tắc nhuộm thanh bên trong
`globals.css` — `aside .text-slate-800 { color:
var(--his-sidebar-text) }` với `--his-sidebar-text: #eaf4fa`
(chữ sáng cho nền xanh biển đậm) — thắng utility và nhuộm chữ
sáng lên nền nút trắng. Tương phản #eaf4fa trên #ffffff khoảng
1,1:1, dưới xa mức AA 4,5:1 của WCAG 1.4.3 cho chữ thường.

Senior tự duyệt (mẫu nút phiên kề bên trong cùng khung: Đổi mật
khẩu nền trắng chữ #073B5C semibold, Về trang chủ SSO nền trắng
chữ xanh biển tiêu đề): nút Đăng xuất nền trắng, chữ xanh biển
đậm `--his-ocean-deep` #073b5c (11,74:1 trên trắng), semibold.
Không đổi bố cục, vùng bấm 44px, logic đăng xuất, trạng thái
bận/lỗi. DOD: test đỏ trước, targeted xanh, khóa cũ xanh, tsc
phạm vi xanh, tiếng Việt có dấu.

## 2. Review (kế hoạch)

Phạm vi: `src/app/globals.css` (một ngoại lệ hẹp),
`src/components/LogoutButton.tsx` (class chữ tường minh + chú
thích), test mới `round31-s1-logout-contrast.test.ts`, tài liệu
này. Không Shell.tsx, không gói ui-web dùng chung (đổi variant
secondary sẽ lan sang mọi portal/nút), không logic/API.

## 3. Development

- `globals.css`: ngay sau quy tắc nhuộm chung, thêm
  `aside .his-session-action.text-slate-800 { color:
  var(--his-ocean-deep); }` — thêm một class nên specificity
  cao hơn quy tắc chung; chỉ chạm nút phiên nền trắng trong
  thanh bên, chữ điều hướng thanh bên giữ màu sáng. Nút ở thanh
  trên điện thoại và trang đổi mật khẩu (ngoài aside) vốn đã
  chữ tối, nay khai tường minh cùng tông.
- `LogoutButton.tsx`: thêm `font-semibold
  text-[var(--his-ocean-deep)]` vào className nút Đăng xuất
  kèm chú thích nguyên nhân; giữ nguyên aria-disabled khi bận,
  khóa double-click, thông báo lỗi có dấu.

## 4. Testing

- Test đỏ trước khi sửa: 2 fail (thiếu ngoại lệ CSS, thiếu
  class chữ đậm), 2 pass (gốc lỗi tương phản 1,1:1, token đích
  đạt trên 7:1 trên trắng và tint hover).
- Sau sửa: test targeted xanh, khóa cũ dot-r15-s5-premium-ocean
  + round28-s4-a11y xanh, tsc phạm vi app xanh (kết quả ghi ở
  báo cáo slice). Không build/login/POST trong slice này.

## 5. Review (kết quả)

Đối chiếu: ngoại lệ đặt sau quy tắc chung và specificity cao
hơn; selector chỉ khớp nút có cả `his-session-action` lẫn
`text-slate-800` (nút Đăng xuất), nút Về trang chủ SSO không
mang `text-slate-800` nên không bị chạm; hover nền tint
#edf5fa chữ xanh biển đậm vẫn trên 7:1. Residual trung thực:
chưa chụp màn hình live trong slice này — web-checker live của
vòng cần xác nhận nút Đăng xuất thanh bên máy tính đọc rõ như
nút Đổi mật khẩu kề bên; trạng thái bận vẫn mờ 50% theo mẫu
aria-disabled vòng 28 (thoáng qua, giữ tiêu điểm).

## 6. Publishing

Worker chỉ commit trên nhánh
`dot-r31-baseweb-s1-logout-contrast`; parent review, merge,
push và xóa nhánh sau merge. Không commit node_modules/.env.local.

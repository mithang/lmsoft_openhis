# Checklist promote X-21 — web-base-hosp (dot-2919 review162 slice6)

Quy trình 6 bước, senior tự approve: Planning (tổng hợp evidence
X-21 rải ở `docs/x21-live-coverage.md` +
`docs/a11y-responsive-matrix.md` thành một checklist promote duy
nhất, không sửa component) → Review (đối chiếu mọi số liệu với
docs/test/quét code tại base `7b7cdbe0e`) → Development (file
này + test khóa chéo) → Testing (targeted vitest + eslint) →
Review (residual/BLOCKED ghi trung thực) → Publishing (commit
local, parent xét promote — worker không tự promote).

**Verdict hiện tại: CHƯA promote, X-21 giữ PARTIAL.** Evidence
tĩnh + sweep live đã đủ phần đo được trong VM; còn cổng live
keyboard/aria-tree/probe form theo họ trên build mới và
screen-reader thật BLOCKED (mục D). Chỉ parent promote khi mọi
cổng ở mục E đóng, hoặc parent ghi quyết định chấp nhận tiêu
chí thay thế ở mục D(b).

## A. Registry live 138/138 lượt có evidence

- Mẫu số: 69 route × 2 viewport (desktop + mobile) = 138 lượt
  sau đăng nhập, registry khóa route khớp `src/app/**/page.tsx`
  (dot-2643, thêm `/doi-mat-khau` dot-2879).
- 70/138 PASS-evidence r154 (35 route × desktop/mobile,
  BUILD_ID `VZ31vwlTRUXf-H1pyTw_U`, 2026-12-27: http 200 +
  title khớp + overflow ngang 0 + ảnh vỡ 0 + console 0 + h1 +
  screenshot ghi từng ô registry).
- 68/138 evidence r157 (34 route × desktop/mobile, BUILD_ID
  `WTPO5TvasoCu3ZiJiMopK`: 66 lượt PASS http 200 + 2 lượt
  `/forbidden` http 403 đúng bản chất trang cấm, tiêu chí sweep
  http/title/overflow/ảnh vỡ/console/h1, route động lấy mã thật
  từ trang cha) — ghi ở mục dot-2893 của
  `docs/x21-live-coverage.md`.
- Tổng 138/138 lượt có evidence, **không phải PASS toàn bộ 138
  lượt theo checklist đầy đủ dot-2883**: sweep r157 chưa phủ
  probe form invalid-only + bàn phím theo họ. Ô registry của 68
  lượt vẫn ghi "chờ web-checker r157" (khóa test dot-2867/
  dot-2883); parent cập nhật từng ô + khóa test cũ khi xét
  promote, worker không tự nâng evidence.

## B. Vùng bấm 44px (WCAG 2.5.5) — residual min-h/min-w = 0

Chuỗi đóng residual instance `min-h/min-w-[32..43px]` ngoài
Shell, cộng dồn khớp mẫu số audit dot-2896:

| Bước | Đóng | Residual còn |
| --- | --- | --- |
| Audit dot-2896 (review159) | 19/109 (BaseCrudClient 9 + BaseDot160Tools 3 + UserSelectorDialog 7) | 90 instance/19 file |
| dot-2901 (review160, họ vai trò) | 29 (RoleClient 25 + RoleUsersPanel 3 + PermissionTree 1) | 61 instance/16 file |
| dot-2907 (review161, họ file A-M) | 33/9 file | 28 instance/7 file (N-Z) |
| dot-2912 (review161, họ file N-Z) | 28/7 file | 0 instance |

19 + 29 + 33 + 28 = 109/109. Quét lại tại base `7b7cdbe0e`:
`min-[hw]-[32..43px]` trong `src/**/*.tsx` = 0 instance;
`min-h-[44px]` = 166 instance toàn portal. Khóa test dot-2901/
dot-2907/dot-2912 (không sửa các test đó trong slice này).

Residual ngoài mẫu số min-h/min-w, chưa có verdict live:
28 chỗ `h-6 w-6`/13 file (checkbox + nút mở nhánh cây) — vùng
bấm thật là nhãn `min-h-[44px]` bọc quanh hoặc thụt lề cây
(dot-2901/dot-2912 ghi rõ giữ ngoài mẫu số). Web-checker đo
boundingBox thật desktop + mobile và kết luận từng họ; chưa đo
thì không suy PASS 44px toàn portal.

## C. Keyboard/aria tĩnh — 0 defect đã biết ngoài Shell

- Shell landmark (dot-2893 review158): aside
  "Thanh bên quản trị Base HOSP" / nav
  "Điều hướng chính Base HOSP" / main
  "Nội dung chính Base HOSP" phân biệt tên, skip-link
  `sr-only focus:not-sr-only` tới `#base-hosp-main-content` +
  focus-visible outline teal-800. Cần web-checker xác nhận trên
  build chứa dot-2893.
- Audit tĩnh dot-2896 (128 file tsx ngoài Shell): focus-visible
  toàn cục còn nguyên, 20 dòng `outline-none` đều có ring thay
  thế (trừ h1 error tabIndex={-1}), 291 `aria-label`, nút
  chỉ-icon thiếu tên = 0, tabIndex dương = 0, onClick trên
  div/span/li/tr/td/p = 0, dialog duy nhất ngoài Shell
  (UserSelectorDialog) có trap Tab/Shift+Tab + Escape + trả
  focus nút mở + khóa cuộn nền.
- dot-2905 (review160): UserSelectorDialog id qua useId (hết
  trùng instance), ô tìm `aria-controls`/`aria-describedby`
  status đếm khớp thường trực, confirming `aria-disabled` +
  guard thay `disabled` (focus không rơi BODY); ItemsDataByType
  tree APG ArrowRight/Left + `aria-expanded`/`aria-posinset`/
  `aria-setsize`.
- Họ focus disabled/unmount không trả focus đã đóng theo bề mặt
  (dot-2805/2811/2823/2828/2840/2849, chi tiết
  `docs/x-coverage-denominators.md` mục X-21); aria-invalid
  triage 42/42 file form (19 có aria-invalid + 23 chỉ tìm
  kiếm/lọc/chọn, dot-2879); `th scope` 124/124, title 69/69.

Đây là bằng chứng tĩnh; live keyboard + aria-tree theo tiêu chí
dot-2896/dot-2905 (`ariaSnapshot()` mỗi họ 1 route × desktop/mobile,
chuỗi Tab activeElement, dialog trap ≥2 vòng, probe form
invalid-only 0 POST ghi DB) **chưa chạy** — thuộc web-checker
trên build mới.

## D. Screen-reader thật — BLOCKED trong VM, ghi rõ

VM không có NVDA, không có VoiceOver, không có Orca/espeak
(kiểm `which` rỗng 2026-12-27, dot-2896). Aria-tree snapshot +
keyboard thật (mục C) là bằng chứng name/role/state thay thế
khả thi trong VM, **không phải PASS screen-reader** và không
thay được: giọng đọc thật + phát âm tiếng Việt, browse-mode/
virtual cursor + thứ tự đọc, rotor/landmark navigation của AT
thật, thời điểm/mức lịch sự thông báo aria-live khi AT đọc,
trải nghiệm VoiceOver mobile.

X-21 chỉ promote khi một trong hai điều kiện, parent quyết:

- (a) Chạy thật tối thiểu 2 tổ hợp theo tiêu chí dot-2893:
  NVDA + Firefox/Chrome trên Windows (desktop) và VoiceOver +
  Safari trên macOS/iOS (mobile), mẫu theo họ, evidence
  BUILD_ID/phiên bản AT + trình duyệt + OS/route/ghi chép
  thông báo đọc được/post_delta=0; thiếu tổ hợp ghi BLOCKED
  kèm lý do.
- (b) Parent quyết định tiêu chí thay thế aria-tree + keyboard
  (dot-2896/dot-2905) là đủ và ghi quyết định — worker không
  tự quyết (b), không tự promote.

## E. Cổng promote còn lại (parent/web-checker đóng)

- [x] Registry 138/138 lượt có evidence (70 r154 + 68 r157).
- [x] Residual 44px min-h/min-w = 0 tĩnh (109/109, mục B).
- [x] Audit keyboard/aria tĩnh ngoài Shell 0 defect đã biết +
  Shell landmark/skip-link tĩnh (mục C).
- [ ] Web-checker trên build mới (chứa dot-2893/2901/2905/
  2907/2912): probe form invalid-only + bàn phím theo họ theo
  checklist đầy đủ dot-2883 cho 68 lượt r157 (và mẫu họ cho
  phần còn lại), 0 POST ghi DB, post_delta=0, counts không đổi.
- [ ] Live keyboard + aria-tree snapshot mỗi họ × desktop/
  mobile theo tiêu chí dot-2896/dot-2905, kèm boundingBox
  control ≥44px và verdict 28 chỗ `h-6 w-6` ngoài mẫu số.
- [ ] Xác nhận Shell 3 landmark + skip-link nhảy focus vào
  main trên build mới; session sliding/idle cuối đợt không bị
  đá về login.
- [ ] Screen-reader thật theo D(a), hoặc quyết định parent
  D(b) ghi văn bản.
- [ ] Parent cập nhật 68 ô registry "chờ web-checker r157"
  theo evidence cuối + sửa khóa test dot-2867/dot-2883 tương
  ứng, rồi mới promote X-21 trong ma trận.

Residual tóm tắt: probe form/bàn phím theo họ chưa phủ trong
sweep r157 + live keyboard/aria-tree chưa chạy + boundingBox
44px/`h-6 w-6` chưa đo live + screen-reader thật BLOCKED không
NVDA/VoiceOver/Orca — X-21 giữ PARTIAL tới khi mục E đóng hết.

## F. dot-2925 (review163 slice6) — sàn 44px control mặc định

Quy trình 6 bước, senior tự approve: Planning (control mặc
định py-2/py-1.5 + text-sm cao ~38/36px ở chỗ chưa gắn
min-h-[44px] tường minh; sửa từng route client thuộc slice1-5
nên chọn sàn dùng chung) → Review (sàn trong `@layer base` của
`globals.css` để utility tường minh vẫn thắng; `min-height`
thắng `height` nên loại trừ `.h-6`; checkbox/radio không đặt
44px cho ô tích mà 24px + nhãn bọc min-height 44px, tránh phá
hàng bảng/cây; chỉ min-height, không đổi width/display/padding
nên không tràn ngang) → Development (sàn globals + min-h-[44px]
tường minh ở primitive dùng chung ChargeItemSearch/
MaterialSearch/MedicineSearch/SupplierSearch/NoticeSendForm/
WardBedClient/BaseDot160Tools; không đụng Shell.tsx, không
đụng route client riêng) → Testing (khóa test dot2925 +
targeted + eslint) → Review (residual dưới) → Publishing
(commit local, parent/web-checker đo live, không tự promote).

Residual trung thực: nút/checkbox `h-6 w-6` (28 lần xuất hiện toàn
portal gồm 1 comment, 11 trong src/components) và 3 link `min-h-[24px]`
ở route client (AntibioticType/Combination, ngoài phạm vi
slice6) vẫn dưới 44px ở chính phần tử — verdict theo nhãn
bọc/thụt lề cây vẫn chờ web-checker đo boundingBox desktop +
mobile trên build chứa dot-2925, kèm overflow ngang = 0 và
hàng bảng/header không vỡ. Chưa đo live thì X-21 giữ PARTIAL,
mục D/E không đổi.

## G. dot-2928 (review164 slice2) — sweep tĩnh src/app residual = 0

Quy trình 6 bước, senior tự approve: Planning (quét tĩnh toàn
portal button/a/Link/input/select/textarea + min-h/h- class;
sàn globals dot-2925 phủ button/select/textarea/input trừ
checkbox/radio/.h-6, link không được phủ) → Review (chỉ sửa
src/app ngoài dialog/tree/Agri, không shared/WardBed/Shell;
link inline-flex min-h/min-w-[44px], checkbox hộp 44x44
p-2.5 giữ glyph 24px mẫu dot-2922, nút mở nhánh cây 44x44 +
spacer lá cây w-11 căn cột) → Development (3 link khoa-dược/
BHYT, 10 checkbox DeptWard/UserRelations/StaffRelations/
ModuleButton×3/ApplicationOrganizeAuth/PermissionTree/
RoleClient×2, 1 nút cây PermissionTree) → Testing (khóa
dot2928 quét tĩnh residual=0 trong phạm vi + targeted +
eslint) → Review (residual ngoài phạm vi dưới) → Publishing
(commit local, parent/web-checker đo live, không tự promote).

Residual ngoài phạm vi slice2, liệt kê chính xác tại base
`92bb3d169`: `h-6 w-6` còn 15 lần xuất hiện = dialog/tree 4
(UserSelectorDialog 1 + UserSelectorTree 2 checkbox + 1
comment; live đã có wrapper h-11/w-11/p-2.5) + shared
src/components 11 (BaseCrudClient 8 + BaseDot160Tools 3,
nhãn bọc min-h-[44px]/sàn checkbox 24px). Agri/WardBed/
Shell/AppButton: 0 control <44px theo quét tĩnh (min-h-[44px]
tường minh/sàn globals). Link global-error style minHeight
44; ảnh chữ ký h-10 + chú thích biểu đồ h-2 không phải
control. Chưa đo live boundingBox desktop+mobile trên build
chứa dot-2928 thì X-21 giữ PARTIAL, mục D/E không đổi.

## H. dot-2941 (review165 slice2c) — residual r164 còn 4 checkbox, cổng promote

Quy trình 6 bước, senior tự approve: Planning (đồng bộ
checklist với evidence web-checker r164, respawn
dot-2935/dot-2940 blocked execution-risk giữ nguyên worktree;
chỉ docs/test, không sửa `src`, không live mới) → Review (đối
chiếu report r164 tại base `4144ac0a8`; build r164 kiểm HEAD
`92bb3d169` BUILD_ID `hH-4M8Cant6koCTWF673Y`, trước slice sửa
4 checkbox vòng 165) → Development (mục này + mục dot-2941 ở
`docs/x21-live-coverage.md` + test khóa dot2941) → Testing
(targeted vitest + eslint) → Review (residual/BLOCKED dưới) →
Publishing (commit local, parent xét promote — worker không
tự promote/merge/push/xóa MVC/deploy/login).

Evidence r164 cập nhật mục B/E: sweep boundingBox 35 route
duy nhất × 2 viewport còn **4 control <44px/viewport trên
2/35 route** (r163: 158/15; 33/35 route sạch) — đúng 4 checkbox
input 24x24: `/to-chuc/to-hop` 3 checkbox `qb`/`yd`/`wd` +
`/he-thong/thu-vien-chung` 1 checkbox `on`, giống hệt desktop
1440x900 + mobile 390x844. Dialog UserSelector PASS toàn bộ
(0 control <44px trong dialog, Escape trả focus nút mở,
post_delta=0), keyboard tree + ariaSnapshot 35 route
0 control name rỗng PASS mẫu, 36 họ PASS, session restart +
idle PASS. Registry không đổi: 138/138 lượt có evidence
(70/138 r154 + 68/138 r157), sweep 35 route không thay thế
138 ô.

Cổng promote còn lại, đóng theo thứ tự (parent/web-checker;
mục E giữ nguyên 5 ô mở cho parent, mục này không thêm ô):

1. Slice sửa 4 checkbox residual xong (hộp/nhãn bọc 44px
   scoped, không phá hàng bảng) + targeted PASS.
2. Rebuild build chứa sửa đó, web-checker re-sweep live
   boundingBox **under44=0 cả 2 viewport** (desktop 1440x900 +
   mobile 390x844, 35 route, loại sr-only, kể cả dialog mở),
   overflow ngang 0.
3. Dialog/keyboard/ariaSnapshot PASS lại trên build mới:
   dialog trap + Escape trả focus nút mở, tree Arrow/Home/End,
   ariaSnapshot 0 control name rỗng + 3 landmark phân biệt
   tên, skip-link tới `#base-hosp-main-content`, probe form
   invalid-only theo họ, post_delta=0, counts không đổi,
   session sliding/idle không bị đá về login.
4. Screen-reader thật theo D(a) (NVDA + Firefox/Chrome
   Windows, VoiceOver + Safari macOS/iOS) hoặc quyết định
   parent D(b) ghi văn bản — hiện **BLOCKED** trong VM:
   không có NVDA, không có VoiceOver, không có Orca/espeak;
   ariaSnapshot/keyboard không phải PASS screen-reader,
   worker không tự quyết (b).
5. Parent verify evidence, cập nhật 68 ô registry + khóa test
   cũ tương ứng, rồi mới promote X-21 trong ma trận.

Chưa đủ 5 cổng trên thì verdict không đổi: **CHƯA promote,
X-21 giữ PARTIAL**, ma trận **459/461 mục** (còn X-21 + X-34;
X-34 chỉ đóng khi xóa Web MVC sau 461/461). Khóa
`tests/unit/dot2941-basehosp-review165-x21-registry.test.ts`.

## I. dot-2951 (review166 slice4b) — r165 sweep vẫn 4/viewport do specificity, cổng promote r166

Quy trình 6 bước, senior tự approve: Planning (đồng bộ
checklist với evidence web-checker r165, respawn dot-2946
blocked execution-risk, wt-2946 giữ nguyên; chỉ docs/test,
không sửa `src`, không live mới) → Review (đối chiếu report
`verify-r165-rebuild-webcheck-report.md` tại base `cb6fb5c79`;
build r165 integration dot-2934+dot-2937+dot-2939+dot-2938
trên base `4144ac0a8`, BUILD_ID `px1MTq-cvDQfRdgHM_p3X`) →
Development (mục này + mục dot-2951 ở
`docs/x21-live-coverage.md` + test khóa dot2951) → Testing
(targeted vitest + eslint) → Review (residual/BLOCKED dưới) →
Publishing (commit local, parent xét promote — worker không
tự promote/merge/push/xóa MVC/deploy/login).

Evidence r165 cập nhật mục B/E: cổng 1 mục H (sửa 4 checkbox
bằng class) đã làm ở dot-2934 nhưng **không hiệu quả live** —
sweep boundingBox 35 route duy nhất × 2 viewport vẫn **4
control <44px/viewport trên 2/35 route**, y hệt r164
(33/35 route sạch, overflow ngang 0, aria_empty 0):
`/to-chuc/to-hop`
3 radio 24x24 `qb`/`yd`/`wd` + `/he-thong/thu-vien-chung` 1
checkbox select-all 24x24 disabled (effective 24), giống hệt
desktop 1440x900 + mobile 390x844; harness dot-2938 khớp độc
lập totalUnder44=4, under44Effective=1, rc=1. Root cause
specificity: globals `@layer base`
`input[type='checkbox'],input[type='radio']{1.5rem}` selector
0-1-1 thắng utility `.h-11/.w-11` 0-1-0 sau khi Tailwind
flatten layer; fixture Firefox đo 24x24, inline 44px đo
44x44. Dialog UserSelector + keyboard dot-2937 PASS toàn bộ
desktop+mobile (ArrowDown/End/Home/ArrowUp kẹp, checked không
đổi, Escape trả focus nút mở, **0 control <44px trong
dialog**, post_delta=0; harness dialog lỗi `opener.first.focus`
nên số dialog của harness là chưa đo, evidence từ driver +
ảnh), keyboard tree + ariaSnapshot 35 route 0 control name
rỗng PASS mẫu, 36 họ PASS, session restart + idle ~12 phút
PASS, counts không đổi. Registry không đổi:
138/138 lượt có evidence (70/138 r154 + 68/138 r157),
sweep 35 route không
thay thế 138 ô.

Cổng promote vòng 166 còn lại, đóng theo thứ tự
(parent/web-checker; mục E giữ nguyên 5 ô mở cho parent, mục
này không thêm ô):

1. Slice sửa globals specificity xong (`:where(...)`
   specificity 0 hoặc `not(.h-11)` như `button:not(.h-6)`)
   + targeted khóa CSS/specificity PASS; rà ConsultClient
   checkbox thiếu `p-2.5`; parent union stale dot2923/dot2925
   khi merge. Sửa class thêm không thay được cổng này.
2. Rebuild build chứa sửa đó, web-checker re-sweep live
   boundingBox **under44=0 cả 2 viewport** (desktop 1440x900 +
   mobile 390x844, 35 route, loại sr-only, kể cả select-all
   effective) + **dialog đo thật** (harness sửa
   `opener.first()` + chờ cây dialog tải, 0 control <44px
   trong dialog bằng boundingBox thật) + overflow ngang 0.
3. Dialog/keyboard/ariaSnapshot PASS lại trên build mới:
   dialog trap + Escape trả focus nút mở, tree Arrow/Home/End,
   ariaSnapshot 0 control name rỗng + 3 landmark phân biệt
   tên, skip-link tới `#base-hosp-main-content`, probe form
   invalid-only theo họ, post_delta=0, counts không đổi +
   **36 họ PASS + session restart/idle PASS** không bị đá về
   login.
4. Screen-reader thật theo D(a) (NVDA + Firefox/Chrome
   Windows, VoiceOver + Safari macOS/iOS) hoặc quyết định
   parent D(b) ghi văn bản — hiện **BLOCKED** trong VM:
   không có NVDA, không có VoiceOver, không có Orca/espeak;
   ariaSnapshot/keyboard **không phải PASS screen-reader**,
   worker không tự quyết (b).
5. Parent verify evidence, cập nhật 68 ô registry + khóa test
   cũ tương ứng, rồi mới promote X-21 trong ma trận.

Chưa đủ 5 cổng trên thì verdict không đổi: **CHƯA promote,
X-21 giữ PARTIAL**, ma trận **459/461 mục** (còn X-21 + X-34;
X-34 chỉ đóng khi xóa Web MVC sau 461/461). Khóa
`tests/unit/dot2951-basehosp-review166-x21-registry.test.ts`.

## J. dot-2957 (review167 slice5) — parent promote X-21 r166, recount độc lập 460/461 mục

Quy trình 6 bước, senior tự approve: Planning (verify độc lập
460/461 mục sau parent promote X-21, không tin số đầu ma trận;
recount từ từng dòng trạng thái + sổ promote + danh sách ký bỏ)
→ Review (đối chiếu evidence r166 + residual trung thực) →
Development (mục này + test khóa recount, không sửa `src`,
không sửa lịch sử mục A–I) → Testing (targeted vitest +
eslint) → Review (chỉ X-34 còn PARTIAL, không mục lén PARTIAL)
→ Publishing (commit local; worker không tự
promote/merge/push/deploy/login/build/xóa MVC).

Evidence promote X-21 (web-checker r166, base `cb6fb5c79`,
BUILD_ID `p4cHtGtaYSlzN3ybBJC_n`): sweep boundingBox 35 route
duy nhất **under44=0 + effective=0 cả 2 viewport** (desktop
1440x900 + mobile 390x844, harness độc lập khớp rc=0,
dialogMeasured dialogUnder44=0), dialog/keyboard/ariaSnapshot
PASS, 36 họ PASS, session restart + idle 12 phút PASS, POST ZZ
đảo ngược counts không đổi. Parent đã promote X-21 trên
evidence đó. Residual ghi trung thực, không xóa: Consult
checkbox boundingBox live trên panel chuyên gia **chưa đo**
(panel chưa mở trong probe; fixture CSS build đo 44x44);
screen-reader thật **BLOCKED** trong VM (không
NVDA/VoiceOver/Orca) — ariaSnapshot/keyboard không phải PASS
screen-reader. Hai residual này thuộc quyết định promote của
parent, worker không tự hạ/nâng.

Recount độc lập từ ma trận verify386 (538 dòng ID duy nhất =
502 action A001–A502 + 36 cross-cutting X-01–X-36; cột trạng
thái dòng là mốc r98–99 trước ký bỏ):

| Nhóm | Số | Cách đếm |
| --- | ---: | --- |
| PASS mốc dòng | 421 | đếm trực tiếp cột trạng thái |
| PARTIAL mốc dòng | 96 | đếm trực tiếp |
| STUB/MISSING/BLOCKED | 21 | 1 + 4 + 16, ký bỏ 2026-12-25 |
| Promote sau ký bỏ | 39 | sổ promote đầu ma trận, ID duy nhất, cả 39 đều PARTIAL ở mốc dòng |
| Route kế thừa chết ký bỏ | 56 | PARTIAL còn lại trừ X-34, cả 56 dòng đều ghi chết/không view/kế thừa (A289 ghi dead-at-origin) |
| PARTIAL hiệu lực còn lại | 1 | chỉ **X-34** (chỉ đóng khi xóa Web MVC + verify hậu-xóa) |

39 promote: X-02 (r114), A183 (r115), A014 (r138), X-07+A346
(r141), A401/A499/A163/A449/X-15/X-06/A021 (r142),
A153/A154/A155/A157 (r145), X-03/A020 (r148), A211 (r149),
X-16 (r151), A111/A113/A407/A081/A114/A115 (r153),
A436/A442/A296/A426 (r154), A404 (r155), A403 (r157),
X-26/X-23/X-22 (r159), X-04/X-09 (r160), X-36 (r161),
X-21 (r166).

Kết luận recount: **460 PASS / 1 PARTIAL (X-34) / 77
SIGNED-OFF = 538; mẫu số hiệu lực 461, tức 460/461 mục, vòng
167** (460/461 là số mục, 167 là số vòng — hai số riêng).
Không mục nào lén PARTIAL ngoài X-34: 96 PARTIAL mốc dòng =
39 promote + 56 ký bỏ + X-34, khớp không dư. Chưa xóa Web
MVC; gate xóa theo `docs/x34-deletion-inventory.md` là
460/461 + parent verify, chốt 461/461 sau xóa + verify
hậu-xóa. Khóa
`tests/unit/dot2957-basehosp-review167-matrix460.test.ts`.

# Ma trận a11y/responsive web-base-hosp (dot-2542 review81 + dot-2545 review82 + dot-2552 review85 + dot-2569 review90 + dot-2572 review91 + dot-2575 review92 + dot-2578 review93 + dot-2602 review101 X-21)

Audit tĩnh toàn portal tại V2.2 `970361f86` (68 page, 126 file tsx trong
`src/`), chuẩn đối chiếu WCAG 2.2 AA cho HIS/EMR SaaS: focus nhìn thấy
2.4.7, reflow 1.4.10, target ≥24px 2.5.8, label/aria/alt, `th scope`,
khung bảng cuộn ngang tới được bằng bàn phím, viewport không khóa zoom.
Đây là audit tĩnh + khóa test; screenshot desktop/mobile sau login toàn
trang vẫn thuộc web-checker (không login trong slice này).

## Số đếm audit (trước sửa)

| Hạng mục | Đếm |
| --- | ---: |
| page / tsx | 68 / 126 |
| button / input / select / textarea | 175 / 96 / 27 / 4 |
| label (bọc field 74 + htmlFor 36) | 110/110 có liên kết |
| aria-label / role | 85 / 51 |
| th có scope | 1/122 (component dùng chung 57 th, cục bộ trang 65 th) |
| table / caption | 26 / 2 |
| overflow-x-auto | 33 (1 file bảng cục bộ thiếu: ConsultClient 2 bảng) |
| focus: / focus-visible | 45 / 0 |
| outline-none | 12 (11 kèm focus ring, 1 h1 focus chương trình trang lỗi) |
| img có alt | 1/1 |
| tabIndex dương / a thiếu href | 0 / 0 |
| viewport tường minh | chưa khai (dựa mặc định Next) |

## Defect thật đã sửa trong component dùng chung (không Shell.tsx)

- `globals.css`: `:focus-visible` outline 2px toàn cục, `overflow-x: clip`
  guard tràn ngang (giữ sticky), `img,video` co giãn, reduced-motion.
- `layout.tsx`: `viewport` device-width/initialScale 1, không khóa zoom.
- 9 component bảng dùng chung (BaseCrudClient 48 trang, BaseDot160Tools,
  ChargeItemSearch, MaterialSearch, MedicineSearch, NoticeCenter,
  SupplierSearch, SysDictionary, WardBedClient): mọi `th scope="col"`,
  caption sr-only/aria-label cho từng bảng, khung `overflow-x-auto`
  thành `role="region"` + `tabIndex={0}` + aria-label để cuộn bằng phím.
- BaseCrudClient + BaseDot160Tools: input/nút có focus-visible ring;
  checkbox BaseCrud 20px → 24px (2.5.8); phân trang thành `nav`
  aria-label + tổng/trang `aria-live="polite"`.

## Cập nhật dot-2545 (review82, residual th cục bộ)

- Đếm lại tại base `403579658`: 122 `th`, 58 đã `scope`, **64** `th`
  cục bộ chưa `scope` (số 65 ở audit dot-2542 tính cả `th` của
  CombinationClient vốn đã `scope="col"` từ trước). Mọi `th` đều ở
  `thead` làm tiêu đề cột, không `th` nào ở `tbody` làm tiêu đề dòng,
  nên cả 64 đều `scope="col"`, không dùng `scope="row"`.
- 15 bảng cục bộ trong `src/app/` thiếu tên bảng: đã thêm `caption`
  sr-only lấy nguyên văn heading/nhãn section đang hiển thị (bảng
  dùng lại AntibioticTypeClient/CombinationClient nhận caption theo
  section/tab; GzybCatalogueClient caption theo nhãn danh mục đang
  chọn), riêng 2 bảng ConsultClient dùng `aria-labelledby` trỏ
  heading sẵn có. Cột thao tác trống của MedicineBhytClient (3 th)
  nhận nhãn sr-only "Thao tác". Không đổi nhãn nhìn thấy, thứ tự cột
  hay nghiệp vụ.
- Sau dot-2545: `th` thiếu `scope` còn **0/122**, bảng thiếu
  caption/aria-label/aria-labelledby còn **0/26**, khóa bởi
  `tests/unit/dot2545-basehosp-review82-a11y-th-lock.test.ts`
  (FAIL-on-base: 64 th + 15 bảng; targeted PASS sau sửa).

## Cập nhật dot-2552 (review85, residual consult/keyboard/contrast)

Audit lại tại base `cef7a4d77` (68 page, 126 tsx): 24 khung
`overflow-x-auto` cục bộ chưa `tabIndex`/`role="region"` (dot-2542 chỉ
sửa 9 component dùng chung; ConsultClient thật ra có `overflow-auto`
max-h nhưng không tới được bằng bàn phím, bảng phòng khám không có
phần tử focusable nào trong bảng). Đã sửa 14 khung trong 11 file
disjoint (ConsultClient 2 + min-w 560px mobile + loading
`role="status"` + checkbox chuyên gia 24px, AntibioticTypeClient,
CombinationClient, MedicineBhytClient 3, ProductUnitSelectClient,
GzybCatalogueClient, WardHeadSelectClient, AgriSelectClient,
ProjectMxClient, DiagnoseLookup, OrgsClient): region có tên theo
caption/heading sẵn có. 2 `tr onClick` nay có nút thật ở ô đầu
(AntibioticTypeClient nút tên phân loại `aria-pressed`, bỏ
`aria-selected` trên `tr` không role; CombinationClient nút ô đầu tra
BHYT), giữ click dòng cho chuột. Contrast tính thật (WCAG 1.4.3):
mọi màu chữ thường dùng ≥4,5:1 trên trắng/nền nhạt (slate-500
4,76:1, slate-600 7,58:1, teal-700 5,47:1, red-700 6,47:1, trắng trên
teal-700 5,47:1) trừ slate-400 2,56:1 — đã sửa
`disabled:text-slate-400` MedicineSearch → slate-600; còn 1
`text-slate-400` ở ModuleButtonClient (authz, slice khác) là residual.
Khóa bởi `tests/unit/dot2552-basehosp-review85-a11y-consult-lock.test.ts`
(FAIL-on-base 5/5, targeted PASS sau sửa).

## Residual còn lại (ghi trung thực)

- ~~65 `th` cục bộ chưa `scope`~~ đã đóng ở dot-2545 (64 th thật, xem trên).
- ~~ConsultClient 2 bảng chưa khung cuộn/keyboard~~ đã đóng dot-2552.
- ~~2 `tr onClick` chưa đường bàn phím~~ đã đóng dot-2552 (nút ô đầu).
- ~~8 khung `overflow-x-auto` chưa region + 1 `text-slate-400`
  ModuleButtonClient~~ đã đóng dot-2556 (review86): page.tsx 2,
  VisitNumChart 2, ModuleButtonClient, RoleClient, SystemAppsClient,
  OrganizeLookup nay là region có tên caption/heading + `tabIndex=0`;
  mã cơ sở slate-400 (2,56:1) -> slate-600 (7,58:1). Quét toàn src
  trừ Shell.tsx: 33/33 khung cuộn ngang/overflow-auto có region,
  0 text slate/gray/zinc/neutral/stone 300/400 — khóa
  `tests/unit/dot2556-basehosp-review86-a11y-frames-lock.test.ts`
  (FAIL-on-base 3/4, 1 guard focus-visible sẵn có PASS).
- Residual Shell.tsx (parent, worker không đụng): aside
  `lg:overflow-y-auto` điều hướng chính chưa region riêng (link bên
  trong focusable; Shell không có `overflow-x-auto` thật, chỉ nhắc
  trong comment — số "Shell 2 khung" ở r85 không tái tạo được khi
  audit lại dot-2556, parent xác nhận).
- Khung `overflow-y-auto` danh sách checkbox/nút (ConsultClient
  chuyên gia, DeptWard/UserRelations/StaffRelations/PermissionTree…)
  tới được qua phần tử focusable bên trong, chưa gắn region riêng.
- Cập nhật dot-2569 (review90, residual aria/focus/status ngoài
  Shell): khung ModuleButton inconclusive live r87 (chưa chọn menu)
  chứng minh tĩnh region/caption/th scope + sửa nút dòng
  Sửa/Xóa/Ủy quyền có aria-label theo tên/mã, 4 lỗi `role="alert"`,
  2 tải `role="status"`, Tên/Mã `required`, checkbox cơ sở
  fieldset/legend + region cuộn dọc + nhãn 36px/checkbox 24px;
  3 tablist (CommonLibrary/Combination/WardBed) đủ
  id/aria-controls/tabpanel/roving tabIndex/Arrow-Home-End;
  RoleUsersPanel ul chỉ-chữ thành region cuộn dọc focusable;
  UserSelectorDialog focus trap Tab + trả focus khi đóng +
  checkbox 24px; ItemsDataByType treeitem `aria-level` + phím
  ArrowUp/Down/Home/End. Contrast quét lại: 0 text-*-300/400,
  slate-500 4,76:1 trên trắng (4,55:1 trên slate-50) đạt AA chữ
  thường. Khóa `tests/unit/dot2569-basehosp-review90-a11y-aria-lock.test.ts`
  (FAIL-on-base 9/10, 1 guard khung sẵn có PASS). Residual còn:
  32 lỗi bg-red-50 + 41 "Đang tải" toàn portal chưa role ở các họ
  khác (đếm tĩnh dot-2569, ngoài phạm vi slice này), checkbox 16px
  ở DeptWard/UserRelations/UserSelectorTree/StaffRelations/
  ApplicationOrganizeAuth/PermissionTree/RoleClient, Shell.tsx
  (parent), live/screen-reader toàn trang — X-21 giữ PARTIAL.
- Cập nhật dot-2572 (review91, đóng residual status/target/khung
  cuộn dọc ngoài Shell + ngoài họ dot-2569/cây): quét toàn
  `src/**/*.tsx` trừ Shell.tsx, họ ModuleButton/tablist/dialog/tree
  đã khóa dot-2569 và file cây (PermissionTree/UserSelectorTree/
  PermissionTreeClient). Senior tự approve mẫu WCAG 2.2 AA 4.1.3
  (live region không đổi focus, như NHS/GOV.UK design system),
  2.5.8, 2.1.1; nhãn region lấy nguyên văn legend/heading sẵn có,
  không đổi nhãn nhìn thấy/nghiệp vụ. Đã sửa 28 file: 21 hộp lỗi
  `bg-red-50` (p/div/span) thêm `role="alert"`, 3 hộp thành công
  `border-teal-200 bg-teal-50` thêm `role="status"`, 40 "Đang tải"
  hiển thị thêm `role="status"` (trong `<td>` bọc span để không ghi
  đè vai trò ô; loại trừ nhãn nút bận/`<option>`/prop LoadingState
  vốn đã status ở ui-web), 8 checkbox 16px/mặc định → 24px
  `h-6 w-6` (DeptWard/UserRelations/StaffRelations/
  ApplicationOrganizeAuth/RoleClient/BaseDot160Tools×3, hết
  `h-4 w-4` trong phạm vi quét), 5 khung `overflow-y-auto` thành
  region focusable có tên (Consult chuyên gia, DeptWard khu bệnh,
  User/StaffRelations theo `spec.title`, ApplicationOrganizeAuth cơ
  sở ủy quyền). `<section>` xác nhận xóa bg-red-50 có aria-label
  riêng và `hover:bg-*` không phải status message, không gắn role.
  Khóa quét `tests/unit/dot2572-basehosp-review91-a11y-status-lock.test.ts`
  (FAIL-on-base 5/6: 21 alert + 3 status-thành-công + 40 tải +
  13 checkbox + 5 khung; 1 guard phạm vi PASS). Residual ghi rõ:
  Shell.tsx aside `lg:overflow-y-auto` chưa region (parent);
  họ loại trừ còn WardBedClient 1 lỗi/1 thành công/1 tải,
  PermissionTreeClient 2 lỗi/1 thành công/2 tải, UserSelectorTree
  1 lỗi/1 tải/2 checkbox 16px, PermissionTree 1 khung cuộn/1
  checkbox 16px, CombinationClient 1 "Đang tải" trong td,
  ModuleButtonClient 1 thành công emerald-50 chưa status; live
  desktop/mobile + screen-reader toàn trang — X-21 giữ PARTIAL.
- Cập nhật dot-2575 (review92 slice3, đóng residual họ loại trừ
  dot-2572): WardBedClient loading `role="status"` + error
  `role="alert"`; PermissionTreeClient 2 lỗi alert + notice teal
  status + 2 "Đang tải" status; UserSelectorTree lỗi alert + tải
  status + 2 checkbox 16px → 24px `h-6 w-6`; PermissionTree khung
  `overflow-y-auto` thành region focusable "Cây quyền chức năng
  (cuộn dọc)" + checkbox 24px; CombinationClient "Đang tải…" trong
  `<td>` bọc `<span role="status">`; UserSelectorDialog khung cuộn
  thành region "Cây cơ sở khoa người dùng (cuộn dọc)" (checkbox
  dialog đã 24px từ trước). Sửa cách đếm dot-2572: panel teal
  WardBedClient là panel tóm tắt bệnh nhân có heading
  (`data-testid="patient-summary"`), không phải thông báo thành
  công — không gắn live region. Khóa quét 6 file
  `tests/unit/dot2575-basehosp-review92-a11y-data-lock.test.ts`
  (FAIL-on-base 5/6: 4 alert + 1 notice + 5 tải + 3 checkbox + 2
  khung; 1 guard đếm thật PASS: 6 hộp lỗi/6 tải/4 checkbox/2 khung
  cuộn dọc). Residual còn: Shell.tsx aside `lg:overflow-y-auto`
  chưa region (parent), ModuleButtonClient 1 thành công
  emerald-50 chưa status, live desktop/mobile + screen-reader
  toàn trang — X-21 giữ PARTIAL.
- Cập nhật dot-2578 (review93 slice3, đóng residual ModuleButton +
  focus dialog web-check r92): ModuleButtonClient hộp thành công
  emerald-50 thêm `role="status"` (WCAG 4.1.3; lỗi/đang tải trong
  file đã alert/status, checkbox đã 24px, khung bảng + danh sách cơ
  sở đã region). UserSelectorDialog (dialog aria-modal duy nhất của
  portal): focus sau Escape về BODY vì effect chụp
  `document.activeElement` chạy sau effect focus ô tìm kiếm nên chụp
  chính ô trong hộp đã unmount khi đóng — chuyển effect chụp nút mở
  lên khai báo trước effect nạp dữ liệu, chỉ trả focus khi nút mở
  còn trong DOM (`isConnected`, không phải BODY), Tab khi focus lọt
  ngoài hộp kéo về đầu/cuối hộp (APG dialog, WCAG 2.4.3/2.1.2).
  Khóa `tests/unit/dot2578-basehosp-review93-a11y-focus-status-lock.test.ts`
  (FAIL-on-base 4/8: emerald status + thứ tự chụp focus + guard
  isConnected + Tab ngoài hộp; 4 guard PASS). Residual còn:
  Shell.tsx aside `lg:overflow-y-auto` chưa region (parent), live
  desktop/mobile + screen-reader toàn trang, chứng minh live
  focus-trả-về-nút-mở sau Escape thuộc web-checker — X-21 giữ
  PARTIAL, không tự promote.
- Cập nhật dot-2602 (review101 slice3, residual đếm/live-region
  ngoài Shell): audit lại tại base `6037e2c72` — th scope 0 thiếu,
  alert/status/region/checkbox 24px/contrast chữ nhạt đã sạch
  (guard trong test). Còn 24 dòng đếm/tổng/trang/đã chọn đổi sau
  tìm kiếm/phân trang/lọc/chọn chưa live region (Gzyb, Users ×2,
  Staff, Combination ×2, Role, Catalog ×2, ChargeItem/Duty/
  Material/Medicine/Orgs/Supplier/SystemApps count, Diagnose
  total, MedicineBhyt ×3, OrganizeLookup, UserSelectorTree đã
  chọn, User/StaffRelations danh sách hiện) — thêm
  `aria-live="polite"` đúng tiền lệ BaseCrudClient (dòng phân
  trang có nút bọc riêng phần chữ). Radio duy nhất
  CombinationClient → 24px `h-6 w-6 shrink-0` như checkbox;
  RoleClient "* Tên" thêm `required` + `aria-required="true"`
  khớp validateStep1. Khóa
  `tests/unit/dot2602-basehosp-review101-a11y-counts-lock.test.ts`
  (FAIL-on-base 3/5: 24 dòng + radio + required; 2 guard PASS).
  Residual còn: Shell.tsx aside region (parent), tiêu đề riêng
  từng trang (67/68 page chưa metadata title — page.tsx ngoài
  phạm vi slice này, tránh chồng slice1 placeholder), live
  desktop/mobile + screen-reader thật thuộc web-checker — X-21
  giữ PARTIAL, không tự promote.
- Cập nhật dot-2603 (review102 slice1, residual metadata title):
  67/68 page thiếu title riêng đã thêm `export const metadata`
  mẫu `<Tên trang> | Base HOSP` (tên khớp h1/menu gốc, tiền lệ
  forbidden/page.tsx; trang chủ nhãn menu "Trang tổng quan",
  login "Đăng nhập", chi tiết người dùng title tĩnh) — cả 68/68
  page nay có title tiếng Việt riêng, không trùng, 0 CJK. Cả 68
  page đều Server Component nên không cần layout.tsx con; root
  layout giữ title mặc định + robots noindex, không chuyển
  title.template (tránh nhân đôi hậu tố forbidden). Khóa
  `tests/unit/dot2603-basehosp-review102-metadata-title-lock.test.ts`
  (FAIL-on-base 1/5; 4 guard PASS). Residual còn: Shell.tsx aside
  region (parent), live tab/title + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2617 (review106 slice3, residual form riêng ngoài
  BaseCrudClient ghi ở dot-2614): LoginForm/ChangePasswordClient/
  ModuleButtonClient/RoleClient validate dừng ở lỗi đầu tiên nay qua
  failField — banner `role="alert"` giữ nguyên + lỗi inline cạnh ô,
  ô sai `aria-invalid`/`aria-describedby`, focus ô sai đầu tiên, xóa
  lỗi khi sửa ô/mở/hủy/gửi lại (mẫu GOV.UK/NHS, WCAG 3.3.1/3.3.2);
  ChangePassword 2 ô `*` thêm `required`/`aria-required`;
  ConsultClient Số phòng khám thêm `aria-required` +
  `aria-describedby` tới hint; NoticeSendForm 2 ô bắt buộc thêm
  `required`/`aria-required`. Khóa
  `tests/unit/dot2617-basehosp-review106-a11y-custom-form-error-lock.test.ts`
  (FAIL-on-base 6/6). Residual còn: form riêng khác
  (CommonLibraryTabs/ItemsDataByType/BaseDot160Tools…), Shell aside
  region (parent), live desktop/mobile + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2620 (review107 slice3, residual form riêng tiếp
  theo sau dot-2617): CommonLibraryTabs/ItemsDataByType đi qua
  BaseCrudClient nên đã hưởng dot-2614. BaseDot160Tools tỉ lệ BHYT
  validate từng ô dòng 0–100 + mã hạng mục nay qua failField (banner
  giữ nguyên + lỗi inline, `aria-invalid`/`aria-describedby`, focus
  ô sai đầu tiên, xóa lỗi khi sửa, `required`/`aria-required`);
  xuất Excel nhóm cột thành fieldset/legend sr-only + hint/lỗi
  `aria-describedby` + focus Chọn tất cả; GzybCatalogueClient chưa
  chọn danh mục gắn lỗi select + focus + required;
  ApplicationOrganizeAuth chưa chọn ứng dụng gắn lỗi select,
  chưa chọn tổ chức gắn lỗi nhóm cơ sở + focus vùng danh sách
  (mẫu GOV.UK/NHS, WCAG 3.3.1/3.3.2). Khóa
  `tests/unit/dot2620-basehosp-review107-a11y-custom-form-error-lock.test.ts`
  (FAIL-on-base 6/6). Residual còn: form riêng khác
  (ReportClient/ProjectMxClient/DeptWardClient…), Shell aside
  region (parent), live desktop/mobile + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2623 (review108 slice3, residual form riêng tiếp
  theo sau dot-2620, phạm vi disjoint slice1/slice2): NoticeSendForm
  (component dùng chung), PermissionTreeClient, DeptWardClient trước
  khóa nút gửi/lưu khi ô bắt buộc trống/chưa chọn nên không bấm được
  để biết thiếu gì — nay nút chỉ khóa khi đang gửi/đang tải danh sách
  chọn, bấm khi thiếu thì lỗi inline cạnh ô/select +
  `aria-invalid`/`aria-describedby` (hint/đếm ký tự + lỗi) + focus ô
  sai đầu tiên + xóa lỗi khi sửa, select vai trò/khoa thêm
  `required`/`aria-required`; validate chặn trước POST, fail-closed
  cây quyền/khu bệnh chưa tải thành công vẫn không lưu (mẫu
  GOV.UK/NHS, WCAG 3.3.1/3.3.2). Khóa
  `tests/unit/dot2623-basehosp-review108-a11y-custom-form-error-lock.test.ts`
  (FAIL-on-base 5/5). Residual còn: form riêng khác
  (ReportClient/ProjectMxClient…), Shell aside region (parent), live
  desktop/mobile + screen-reader thật thuộc web-checker — X-21 giữ
  PARTIAL, không tự promote.
- Cập nhật dot-2628 (review110 slice2, triage bulk 28 file form
  chưa `aria-invalid` của dot-2626): 5 file form lưu/gửi/xác nhận
  thật có validate gắn ô nay mẫu failField dot-2614 (banner giữ
  nguyên + lỗi inline, `aria-invalid`/`aria-describedby`, focus ô
  sai đầu tiên, xóa lỗi khi sửa): ReportClient (Tổ chức/Tên báo
  cáo/Thứ tự/Tên chi tiết, tiền-validate đúng message report.ts),
  ConsultClient (zssl 1..200 qua validateZssl, form noValidate,
  describedby hint + lỗi), MedicineBhytClient (từ khóa BHYT nông
  thôn mới bắt buộc), UserSelectorDialog/UserSelectorTree (xác
  nhận chọn quá một ở chế độ single gắn checkbox đã tick + focus
  checkbox đã tick đầu tiên). 23 file còn lại phân loại chỉ tìm
  kiếm/lọc/chọn không validate gắn ô (danh sách + lý do trong
  `docs/x-coverage-denominators.md`), không gắn aria-invalid giả.
  Mẫu số con mới: 17/40 file có `aria-invalid`, triage 28/28,
  23 phân loại, 0 chưa triage. Khóa
  `tests/unit/dot2628-basehosp-review110-x21-aria-lock.test.ts`.
  Residual còn: Shell aside region (parent), live
  desktop/mobile + screen-reader thật thuộc web-checker — X-21
  giữ PARTIAL, không tự promote.
- Cập nhật dot-2643 (review115 slice2, live-coverage mẫu số +
  aria còn sót ngoài Shell): registry `docs/x21-live-coverage.md`
  liệt kê đúng 68 route × desktop/mobile = 136 lượt kèm giao thức
  kiểm (1 login, invalid-only, 0 POST ghi DB, overflow/console/
  ảnh vỡ/title/h1/screenshot), trạng thái ghi nhận theo route
  0/136 trong repo (không suy diễn PASS từ web-check theo họ),
  khóa lock test dot-2643. Nút/link hành động dòng lặp lại
  (Chọn/Sửa/Xóa/Xem/Xem chi tiết/Gán người dùng/Thêm chi tiết/
  Bật/Vô hiệu…) ở BaseCrudClient/MedicineBhyt/WardHead/Report/
  Role/Orgs/SystemApps/Users/ChargeItem/Medicine/Supplier nay có
  aria-label kèm tên/mã bản ghi; WardBedClient mỗi tab
  aria-controls panel riêng. Guard: 127/127 ô nhập có nhãn, aria
  tĩnh trỏ id tồn tại, role có tên, h1 đủ 68 page. Residual còn:
  Shell aside region (parent), live 136 lượt + screen-reader thật
  thuộc web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2646 (review116 slice2, audit aria/focus/landmark
  họ còn thiếu ngoài Shell/BaseCrudClient): 31 `<section>` trong
  client `src/app/**`, 10 section panel có h2 nhưng chưa tên
  landmark (MedicineBhyt/Report/ProductUnit/Gzyb×2/WardHead/Agri/
  ProjectMx/ModuleButton×2) nay `aria-labelledby` trỏ id h2 sẵn
  có (tiền lệ Consult/DeptWard, WCAG 1.3.1/2.4.6; không đổi nhãn
  nhìn thấy). Cấp cây chỉ thể hiện bằng thụt lề `paddingLeft` ở
  5 họ (Report/OrganizeLookup/UserSelectorDialog/UserSelectorTree/
  PermissionTree) nay thêm chữ sr-only "Cấp N:" trước tên nút/
  nhãn checkbox (1.3.1, thông tin không chỉ bằng vị trí). 4 lỗi
  trần `text-red-700` chưa live region (MedicineBhyt/ProductUnit/
  WardHead/Agri — quét dot-2572 chỉ bắt hộp bg-red-50) nay
  `role="alert"` (4.1.3). 8 dòng đếm đổi sau lọc/tích chưa live
  (ProductUnit/WardHead/Agri khớp lọc, PermissionTree đã chọn
  quyền, ModuleButton đã chọn cơ sở, legend DeptWard/User/Staff
  Relations) nay `aria-live="polite"` chỉ bọc phần đếm, không đọc
  lại hướng dẫn tĩnh. Khóa
  `tests/unit/dot2646-basehosp-review116-x21-landmark-lock.test.ts`
  (FAIL-on-base). Residual còn: Shell aside region (parent),
  live 136 lượt desktop/mobile + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2649 (review117 slice2, form landmark + live còn
  sót ngoài Shell): 13 `<form>` trong `src/**`, chỉ DiagnoseLookup
  có `role="search"`+aria-label, trang chủ có role search nhưng
  không tên, 11 form còn lại không tên landmark — nay 11 form tìm
  kiếm `role="search"` + aria-label phân biệt đối tượng (báo cáo/
  khoa tư vấn/cách dùng thuốc/người dùng/nhân viên/hạng mục thu
  phí/vật tư/thuốc/nhà cung cấp/từ điển/chẩn đoán), form đăng
  nhập + tạo phòng khám thường chỉ aria-label landmark form
  (không gán search sai nghĩa; WCAG 1.3.1/2.4.6, tiền lệ
  DiagnoseLookup). ItemsDataByType: `<p>` rỗng trong `role="tree"`
  (con không hợp lệ) nay `role="status"` ngoài tree + đếm khớp lọc
  sr-only `aria-live="polite"`. Dòng đếm tải async NoticeCenter
  (nhóm/hộp tin) + WardBedClient (khu/bệnh nhân, quan hệ khoa–khu)
  nay aria-live polite chỉ bọc phần đếm. Khóa
  `tests/unit/dot2649-basehosp-review117-x21-form-landmark-lock.test.ts`
  (FAIL-on-base 5/5). Residual còn: Shell aside region (parent),
  live 136 lượt desktop/mobile + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2652 (review118 slice2, landmark phân trang + live
  còn sót ngoài Shell): audit lại tại base `c42a4d28b` — section/
  form/nav/fieldset/heading/aria-ref/nhãn trùng đã sạch (guard quét
  trong test). Còn 15 cụm phân trang "Trang trước/Trang sau" trong
  14 file, chỉ lưới chính BaseCrudClient là `<nav>` có tên
  (dot-2542), 14 cụm div/p trần (trang chủ cách dùng thuốc, Gzyb,
  OrganizeLookup, Users, Combination theo tiêu đề tab, Role,
  Catalog theo caption, ChargeItem/Material/Medicine/Supplier
  Search, DiagnoseLookup, SysDictionary, BaseCrud quyền ủy quyền)
  — nhiều trang render 2 cụm cùng lúc nên landmark list không tới
  được và nút trùng tên không phân biệt đối tượng (WCAG 1.3.1/
  2.4.6, mẫu GOV.UK/NHS pagination `<nav aria-label>`). Nay mọi cụm
  là nav "Phân trang …" phân biệt đối tượng, giữ nguyên class/
  layout/testid/hành vi; tên lưới chính BaseCrud giữ nguyên khóa
  dot-2542. Đếm/cảnh báo đổi sau tải async/lọc chưa live:
  SysDictionary tổng/trang, BaseCrud trang/số quyền ủy quyền +
  ghi chú cắt cột, cảnh báo hiện một phần PermissionTreeClient/
  ApplicationOrganizeAuth/NoticeCenter hộp tin, đếm ứng viên lọc
  ProjectMxClient (sr-only live cạnh h3, không gắn live lên
  heading) nay aria-live polite. Khóa
  `tests/unit/dot2652-basehosp-review118-x21-pagination-landmark-lock.test.ts`
  (FAIL-on-base 5/5). Residual còn: Shell aside region (parent),
  live 136 lượt desktop/mobile + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2655 (review119 slice2, disclosure/tree/nút dòng/
  live còn sót ngoài Shell): audit lại tại base `fe914b8a5` —
  section (59/59 có tên)/form (13/13)/nav phân trang đã sạch.
  Còn sót thật: nút dòng CatalogClient `onSelectRow` (vd "Xem
  bác sĩ" ChucVuClient) trùng tên mọi dòng — nay aria-label
  `${selectLabel} ${định danh 2 cột đầu}` (WCAG 2.4.6); panel
  chi tiết inline OrgsClient/SystemAppsClient mở từ nút dòng
  nhưng thiếu `aria-expanded`/`aria-controls`, landmark tên
  chung không gắn heading, đóng panel focus rơi về BODY — nay
  disclosure đủ ba phần, đóng trả focus về nút dòng (mẫu
  dot-2578); cây loại từ điển ItemsDataByType `role="tree"`
  mọi treeitem đều điểm dừng Tab — nay roving tabindex theo
  APG (mục chọn còn hiện sau lọc, không thì mục đầu); dòng
  "Đã chọn" OrganizeLookup `role="status"`, đếm ký tự
  NoticeSendForm aria-live polite (mẫu GOV.UK character count,
  vẫn `aria-describedby` của textarea). Khóa
  `tests/unit/dot2655-basehosp-review119-x21-disclosure-tree-lock.test.ts`
  (FAIL-on-base 6/6). Residual còn: Shell aside region (parent),
  live 136 lượt desktop/mobile + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2658 (review120 slice2, panel chọn-dòng/xem-
  trước ngoài Shell): audit lại tại base `c63060b3e` — residual
  dot-2655 (WardBed/WardHead/FillPreview) đúng là họ còn sót:
  chọn dòng hiện panel tóm tắt/giá trị sẽ điền bên dưới nhưng
  nút thiếu `aria-pressed` (trừ WardBed)/`aria-controls`, panel
  div trần không landmark, không live region báo panel hiện/đổi
  (WCAG 4.1.3; focus ở nút/select, panel có thể ngoài
  viewport). Nay WardBed/WardHead/MedicineBhyt (3 preview)/
  ProductUnit/Agri (select native)/Catalog-ChucVu-DutyDoctors:
  toggle pressed (Catalog thêm nền nhấn nhìn thấy),
  `aria-controls` chỉ khi panel hiện (IDREF luôn tồn tại),
  panel section `aria-labelledby` tiêu đề, announcer sr-only
  `role="status"` thường trực báo ngắn "Đã chọn … hiện bên
  dưới" thay vì đọc atomic cả panel. Khóa
  `tests/unit/dot2658-basehosp-review120-x21-select-preview-lock.test.ts`
  (FAIL-on-base 6/6). Residual còn: Shell aside region
  (parent), live 136 lượt desktop/mobile + screen-reader thật
  thuộc web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2661 (review121 slice2, master-detail/panel-
  open + derived announcer ngoài Shell): audit lại tại base
  `5be2f48c8` — họ còn sót sau dot-2658: Antibiotic chọn
  nhóm lớn/Consult chọn khoa (pressed sẵn) nạp panel đích
  nhưng thiếu `aria-controls` + announcer; nút mở panel
  Consult (chuyên gia/thường) + Report (thêm chính/thêm chi
  tiết/sửa) thiếu `aria-expanded`/`aria-controls`, panel
  hiện dưới lưới/cây không live region báo (WCAG 4.1.3);
  residual dot-2658 MedicineBhyt "Loại hiện tại"/hệ số
  TradePricePlus/giá xem trước đổi theo phím chưa live.
  Nay controls (chỉ khi panel hiện, panel luôn hiện khai
  thẳng)/expanded đúng dòng-kind/announcer sr-only thường
  trực báo ngắn; derived qua announcer debounce 600ms bỏ
  mount đầu (không đọc mỗi ký tự, mẫu GOV.UK status);
  đếm chuyên gia Consult nhìn thấy + aria-live; nạp panel
  Report `role="status"`. Khóa
  `tests/unit/dot2661-basehosp-review121-x21-master-detail-lock.test.ts`
  (FAIL-on-base 5/5). Residual còn: Shell aside region
  (parent), đóng panel Consult/Report trả focus về nút mở,
  live 136 lượt desktop/mobile + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2664 (review122 slice2, panel-close focus
  return ngoài Shell/BaseCrud): residual dot-2661 — đóng
  panel Consult/Report focus rơi về BODY; audit cùng họ thấy
  ModuleButton form/ủy quyền cũng mất focus khi Hủy/Đóng/lưu
  và nút mở thiếu expanded/controls/announcer, nút dòng
  Consult lặp không aria-label khoa. Nay ghi id nút mở vào
  ref (Tải lại trong panel không ghi đè), đóng/hủy/lưu trả
  focus về nút mở sau render (Report chỉ khi focus đang trong
  panel; ModuleButton fallback Tạo mới), controls chỉ khi
  panel hiện, announcer sr-only thường trực ModuleButton.
  Khóa
  `tests/unit/dot2664-basehosp-review122-x21-panel-close-focus-lock.test.ts`
  (FAIL-on-base 4/4). Residual còn: BaseCrudClient 4 panel
  phụ emp/qx/dosage/auth đóng mất focus (vòng riêng), Shell
  aside region (parent), live 136 lượt + screen-reader thật
  thuộc web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2667 (review123 slice2, BaseCrudClient panel
  disclosure): residual dot-2664 — component dùng chung nhiều
  route danh mục, 4 panel phụ emp/qx/dosage/auth + form
  Thêm/Sửa đóng mất focus, nút mở thiếu expanded/controls,
  panel div trần không landmark/announcer, nút Đóng lặp không
  định danh, đếm đã chọn không aria-live. Nay id tiền tố useId
  theo instance, expanded/controls có điều kiện đúng dòng
  (emp theo idField, dosage theo jxCode, qx/auth theo gh),
  panel section aria-labelledby tiêu đề, announcer sr-only
  role=status thường trực, Đóng/Hủy trả focus về nút mở
  (fallback Tìm kiếm — trang gán quyền không có Thêm mới;
  Tìm/phân trang trong panel qx không ghi đè opener; lưu form
  chỉ trả focus khi focus trong panel), đếm đã chọn
  emp/dosage/auth hiện + aria-live, rỗng role=status. Khóa
  `tests/unit/dot2667-basehosp-review123-x21-basecrud-panel-lock.test.ts`
  (FAIL-on-base 5/5). Residual: Shell aside region (parent),
  live 136 lượt + screen-reader thật thuộc web-checker — X-21
  giữ PARTIAL, không tự promote.
- Cập nhật dot-2685 (review126 slice1, X-21 form-error/
  aria-invalid/landmark residual, ngoài Shell/BaseCrud/dialog
  dot-2680): quét 123 file trừ 3 file trên — IDREF tĩnh treo/
  label treo/nav-form chưa tên/tabIndex dương/div-onClick 0.
  Residual thật: ModuleButton select Menu không id/required/
  aria-invalid và nút Tạo mới disabled khi chưa chọn menu nên
  lỗi chọn-bản-ghi không tới được bàn phím/screen reader;
  WardBed 2 tab aria-controls khai thẳng panel unmount khi
  không active (IDREF treo); Report "* Loại báo cáo" thiếu
  required/aria-required còn Tên báo cáo/Thứ tự required
  thiếu "*". Nay Tạo mới chỉ disabled khi busy/chưa xác định
  danh sách menu, chưa chọn menu thì failField('module')
  banner + lỗi inline + aria-invalid/describedby + focus
  select (mẫu GOV.UK/NHS, DeptWard dot-2623), đổi menu xóa
  lỗi; tab WardBed controls có điều kiện theo tab active
  (mẫu dot-2655/2658, khóa dot-2643 cập nhật theo); Report
  dấu "*" khớp required hai chiều. Khóa
  `tests/unit/dot2685-basehosp-review126-x21-a11y.test.ts`
  (FAIL-on-base 8/8; quét toàn portal: aria-controls tĩnh
  chỉ còn 3 panel luôn hiện, nhãn "*" không required chỉ
  còn 2 ô disabled Consult). Residual: Consult 2 ô disabled
  còn "*", Antibiotic lỗi chọn-nhóm chỉ banner role="alert",
  PermissionTree nút mở nhánh không aria-controls, Shell
  aside region (parent), live 136 lượt + screen-reader thật
  thuộc web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2692 (review127 slice2, X-21 disclosure
  AntibioticType + Role, kế hoạch dot-2674 blocked): 2 client
  form thay lưới duy nhất còn lại nay nút mở có id +
  aria-expanded/controls có điều kiện tới panel form/xóa/gán
  (IDREF không treo), mở sửa/xác nhận xóa focus tiêu đề/panel
  (aria-labelledby/describedby cảnh báo), Hủy/lưu/xóa trả
  focus nút mở (fallback Thêm/Tạo mới, lưu chỉ khi focus
  trong panel), wizard Role đổi bước focus nút đối diện, xóa
  inline focus Hủy xóa, announcer sr-only thường trực. Khóa
  `tests/unit/dot2692-basehosp-review127-x21-disclosure.test.ts`
  (FAIL-on-base 8/8). Residual: Antibiotic lỗi chọn-nhóm chỉ
  banner role="alert", Shell aside (parent), registry live
  vẫn 0/136 — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2698 (review128 slice2, X-21 select/tree →
  panel đích, ngoài Antibiotic/Role/BaseCrud/UserSelector/Shell):
  8 component chọn đối tượng bằng select native/treeitem rồi
  panel nạp bên dưới (ApplicationOrganizeAuth ứng dụng→cơ sở,
  PermissionTreeClient vai trò→cây quyền, DeptWard khoa→khu
  bệnh, User/StaffRelations người/nhân viên→panel liên kết,
  ProjectMx dự án→chi tiết gói, ItemsDataByType loại→danh mục,
  OrganizeLookup cơ sở→trạng thái+cây) thiếu aria-controls/
  panel landmark/announcer (WCAG 4.1.2/4.1.3, focus giữ tại
  control). Nay controls chỉ khi panel mounted, panel section
  labelledby/label định danh đối tượng, announcer sr-only
  role=status thường trực không kèm đếm thay đổi theo tích.
  Khóa `tests/unit/dot2698-basehosp-review128-x21-select-panel.test.ts`
  (FAIL-on-base 8/8). Residual: PermissionTree nút mở nhánh
  thiếu aria-controls (họ Role), Antibiotic lỗi chọn-nhóm chỉ
  banner, Shell aside (parent), live 136 lượt + screen-reader
  thật thuộc web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2731 (review133 slice5, X-21 panel đích còn
  thiếu, ngoài Diagnose/Dictionary/search boards dot-2718/2724):
  PermissionTree nút nhánh thiếu aria-controls (residual
  dot-2685/2698) — nay controls danh sách id dòng con cháu
  (useId + chỉ số phẳng), chỉ khi đang mở để IDREF không treo;
  StaffClient board kết quả không landmark/id, submit không
  controls, nút Thử lại unmount làm focus rơi BODY — nay board
  region tabIndex={-1} aria-busy + controls + focus-return chỉ
  khi focus BODY (mẫu dot-2724); ChargeItem/Medicine/
  SupplierDetail board div trần, status Đang tải unmount cùng
  lúc nội dung/rỗng hiện — nay board region aria-busy +
  announcer sr-only thường trực báo tên đã tải/rỗng, lỗi giữ
  role="alert". Khóa
  `tests/unit/dot2731-basehosp-review133-x21-a11y.test.ts`
  (FAIL-on-base 11/11). Residual: Antibiotic lỗi chọn-nhóm chỉ
  banner, Shell aside (parent), registry live vẫn 0/136 —
  X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2805 (review145 slice4, X-21 lưu bị chặn chưa
  nạp/rỗng/blocked, sau Antibiotic dot-2799): 7 bề mặt/11
  instance (PermissionTree/DeptWard banner-only/chưa gắn
  panel; Role bước 2/AppOrgAuth/UserRelations/StaffRelations/
  RoleUsersPanel khóa nút disabled vì prerequisite, nhánh
  fail-closed không tới được) nay nút chỉ disabled khi đang
  lưu, bấm khi bị chặn lỗi inline gắn panel/section
  tabIndex={-1} nhận focus + aria-describedby có điều kiện,
  nạp xong xóa lỗi, POST/dialog fail-closed giữ nguyên
  (GOV.UK/NHS + APG). Mẫu số con 0/7 -> 7/7 bề mặt (11/11
  instance), khóa nút 5/7 -> 0/7. Khóa
  `tests/unit/dot2805-basehosp-review145-x21-save-blocked.test.ts`
  (FAIL-on-base 8/8). Residual: Shell aside region (parent),
  registry live vẫn 0/136 + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2811 (review146 slice4, X-21 focus chu kỳ bất
  đồng bộ, residual sau Report/Consult dot-2752/2758): 5 bề
  mặt/12 instance nút kích hoạt disabled={busy}/unmount cùng
  nhánh lỗi/loading không trả focus (3 màn chọn
  ProductUnit/WardHead/Agri nút Tải, MedicineBhyt 4 nút Tra
  cứu/Tra hệ số, ProjectMx Thêm/Xóa chi tiết/Xóa dự án + 2
  nút Tải lại) nay pending {gốc, kề} + armed gate theo chu kỳ
  thật, chỉ trả khi focus rơi BODY, gốc -> kề -> panel/section
  tabIndex={-1}, nút id/aria-controls, panel aria-busy theo
  chu kỳ (APG/GOV.UK). Mẫu số con 0/5 -> 5/5 bề mặt (12/12
  instance). Khóa
  `tests/unit/dot2811-basehosp-review146-x21-async-focus.test.ts`
  (FAIL-on-base 8/8). Residual: Shell aside region (parent),
  registry live vẫn 0/136 + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2823 (review148 slice5, X-21 focus lưu/tải-lại
  quan hệ-phân quyền, residual sau dot-2811): 4 bề mặt/16
  instance nút Lưu/Xác nhận/Tải lại disabled={saving}/unmount
  cùng nhánh lỗi/loading không trả focus (UserRelations 3 mục
  + StaffRelations 3 mục Lưu/Tải lại, PermissionTreeClient Lưu
  phân quyền/Tải lại cây, RoleUsersPanel xác nhận dialog đóng
  trả focus về nút Chọn đang disabled suốt nạp lại + Tải lại)
  nay pending {gốc, kề, panel} + armed gate theo chu kỳ
  saving||loading thật (RoleUsers không tiêu khi dialog còn
  mở, pending chỉ ghi sau confirm xóa-hết), chỉ trả khi focus
  rơi BODY, gốc -> kề -> panel/region tabIndex={-1}, nút
  id/aria-controls, panel aria-busy theo chu kỳ (APG/GOV.UK).
  Mẫu số con 0/4 -> 4/4 bề mặt (16/16 instance). Khóa
  `tests/unit/dot2823-basehosp-review148-x21-relation-save-focus.test.ts`
  (FAIL-on-base 8/8). Residual: Shell aside region (parent),
  registry live vẫn 0/136 + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2828 (review149 slice4, X-21 focus components,
  residual sau dot-2823): 4 bề mặt/5 instance nút
  disabled={busy}/unmount cùng nhánh lỗi/loading không trả
  focus (BaseDot160Tools Tải/Lưu tỉ lệ BHYT + Xuất Excel,
  ItemsDataByType Tải lại cây, WardBedClient Thử lại) nay
  pending {gốc, kề, panel} + armed gate theo chu kỳ
  busy/loading thật (pending chỉ ghi sau validate), chỉ trả
  khi focus rơi BODY, gốc -> kề -> panel/section
  tabIndex={-1}, nút id/aria-controls, panel aria-busy theo
  chu kỳ (APG/GOV.UK). Mẫu số con 0/4 -> 4/4 bề mặt (5/5
  instance). Khóa
  `tests/unit/dot2828-basehosp-review149-x21-components-focus.test.ts`
  (FAIL-on-base 7/7). Residual: Shell aside region (parent),
  registry live vẫn 0/136 + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2840 (review151 slice4, X-21 focus form ghi còn
  lại, residual sau dot-2828 + labels vai-tro r150): 4/7 bề
  mặt lớn nhất/14/18 instance nút Lưu/Xóa/Ủy quyền/Tải lại
  disabled={busy/saving}/unmount không trả focus
  (ModuleButton Sửa/Lưu/Xóa/Lưu ủy quyền/tất cả/hủy tất cả,
  ApplicationOrganizeAuth Lưu/tất cả/hủy tất cả/Tải lại,
  DeptWard Lưu/Tải lại, Antibiotic Lưu/Xóa) nay pending {gốc,
  kề, panel} + armed gate theo chu kỳ thật (AppOrg hoãn tiêu
  khi reloadTick còn khóa nút), chỉ trả khi focus rơi BODY,
  gốc -> kề -> panel tabIndex={-1}, pending sau
  validate/confirm, nút id/aria-controls, panel aria-busy
  (APG/GOV.UK). Mẫu số con 0/7 -> 4/7 bề mặt (0/18 -> 14/18
  instance). Khóa
  `tests/unit/dot2840-basehosp-review151-x21-save-focus.test.ts`
  (FAIL-on-base 8/8). Residual: ChangePassword/NoticeSendForm/
  StaffSignaturePreview 3 bề mặt/4 instance, Shell aside region
  (parent), registry live vẫn 0/136 + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2849 (review152 slice4b, X-21 focus form ghi
  residual cuối): đóng nốt ChangePassword (Xác nhận sửa),
  NoticeSendForm (Gửi tin nhắn, bfcache xóa pending),
  StaffSignaturePreview (Lưu ảnh unmount khi thành công/Tải
  lại unmount khi loading, đổi nhân viên xóa pending; Bỏ ảnh
  + kiểm tra tệp trả focus ngoài mẫu số) cùng mẫu pending
  {gốc, kề, panel} + armed gate, chỉ trả khi BODY, pending
  sau validate/confirm, nút id/aria-controls, panel
  tabIndex={-1} + aria-busy (APG/GOV.UK). Mẫu số con 4/7 ->
  7/7 bề mặt (14/18 -> 18/18 instance). Khóa
  `tests/unit/dot2849-basehosp-review152-x21-save-focus.test.ts`
  (FAIL-on-base 6/6). Residual: Shell aside region (parent),
  registry live vẫn 0/136 + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2860 (review154 slice5, X-21 bề mặt ghi mới
  AdminResetPasswordClient dot-2854): đếm lại triage 42 file
  form, 18 aria-invalid + 23 phân loại tìm kiếm/lọc/chọn + 1
  chưa triage (AdminReset) -> 19/42 + 23 phân loại, 0 chưa
  triage; 2 ô bắt buộc aria-required/lỗi inline
  aria-invalid/describedby/focus ô sai đầu tiên; 4/4 nút
  khóa prerequisite (Sinh/Hiện-Ẩn/Xóa/Đặt lại) mở khóa chỉ
  disabled khi busy, thiếu prerequisite lỗi inline,
  confirm/POST fail-closed; pending focus armed theo busy
  chỉ trả khi BODY, panel tabIndex={-1} aria-busy; announcer
  thường trực báo sinh/xóa mật khẩu tạm (không đọc mật
  khẩu), Hiện/Ẩn aria-label ngữ cảnh (GOV.UK/APG, tiền lệ
  dot-2805/2849). Khóa
  `tests/unit/dot2860-basehosp-review154-x21-admin-reset.test.ts`
  (FAIL-on-base 7/7). Residual: Shell aside region (parent),
  registry live vẫn 0/136 + screen-reader thật thuộc
  web-checker — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2867 (review155 slice4, X-21 registry đối chiếu
  evidence r154): registry `docs/x21-live-coverage.md` nay
  70/136 lượt PASS-evidence r154 (35 route × desktop/mobile,
  BUILD_ID VZ31vwlTRUXf-H1pyTw_U, screenshot từng ô) + 66/136
  lượt chờ web-checker r155 (33 route, gồm 4 route động +
  /forbidden chưa kiểm 403 thật) = 136/136 ô đo được, không
  phải 136/136 PASS; khóa đếm test dot-2867. Defect hẹp:
  2/2 link target="_blank" cảnh báo sr-only "(mở tab mới)",
  link in mẫu kèm tên/MS biểu mẫu, vùng bấm in/XML 44px.
  Residual: 66 lượt live còn lại + screen-reader thật thuộc
  web-checker r155, Shell aside region (parent) — X-21 giữ
  PARTIAL, không tự promote (contrast tĩnh đã kiểm dot-2552).

- Cập nhật dot-2879 (review156 slice2c, X-21 registry 69 route):
  route mới `/doi-mat-khau` (dot-2865 must-change, không
  Shell/menu) vào ma trận trang + registry
  `docs/x21-live-coverage.md`: mẫu số 68 route × 2 = 136 ->
  69 route × 2 = 138 ô = 70/138 PASS-evidence r154 (giữ
  nguyên) + 68/138 chờ web-checker r156 (34 route, không bịa
  PASS cho route mới). Khóa tĩnh a11y `/doi-mat-khau` (test
  dot-2867): title riêng, main + h1, banner must-change
  role="alert", panel section có tên + h2, 2 ô mật khẩu nhãn
  bọc + required/aria-required + autoComplete new-password +
  aria-invalid/aria-describedby có điều kiện + focus ô sai,
  alert/status, 44px, aria-controls + trả focus busy.
  Residual: 68 lượt live + screen-reader thật thuộc
  web-checker r156, Shell aside region (parent) — X-21 giữ
  PARTIAL, không tự promote.

- Cập nhật dot-2883 (review157 slice4, X-21 tiêu chí live 68
  lượt + Consult residual): registry giữ 138 ô = 70/138
  PASS-evidence r154 + 68/138 chờ web-checker r157; mục tiêu
  chí khóa trong `docs/x21-live-coverage.md` phủ đúng 34 route
  chờ × desktop/mobile (checklist PASS/FAIL/stop, probe đặc
  thù từng route, /forbidden 403 thật, /doi-mat-khau phiên
  must-change ZZFAKE, route động mã thật từ cha). Defect
  Consult còn lại đóng tĩnh: nút Tạo phòng khám chuyên gia
  hết disabled vì prerequisite (chỉ disabled khi saving),
  bấm chưa nạp/lỗi/rỗng/chưa chọn ra lỗi inline role=alert
  gắn checkbox aria-invalid/describedby + focus checkbox đầu/
  panel, fail-closed 0 POST; 2 ô tổ chức/khoa disabled "*"
  thành readOnly aria-readonly nhãn tự động; vùng bấm nút/
  input/nhãn checkbox 36/40px -> 44px. Khóa
  `tests/unit/dot2883-basehosp-review157-x21-live-criteria-consult.test.ts`
  (FAIL-on-base 7/8). Residual: 68 lượt live + screen-reader
  thật thuộc web-checker r157, Shell aside region (parent) —
  X-21 giữ PARTIAL, không tự promote.

- Cập nhật dot-2893 (review158 slice3b, X-21 Shell landmark):
  đóng residual Shell aside region (parent) từ dot-2556 —
  aside `aria-label="Thanh bên quản trị Base HOSP"`, main
  `aria-label="Nội dung chính Base HOSP"`, phân biệt với nav
  "Điều hướng chính Base HOSP" của DynamicMenuNav; skip-link
  thêm `focus-visible:outline focus-visible:outline-2
  focus-visible:outline-offset-2
  focus-visible:outline-teal-800`. Registry
  `docs/x21-live-coverage.md`: 138/138 lượt có evidence =
  70/138 PASS-evidence r154 + 68/138 evidence r157 (66 PASS
  http 200 + 2 `/forbidden` 403 đúng, BUILD_ID
  `WTPO5TvasoCu3ZiJiMopK`, tiêu chí sweep; không phải PASS
  toàn bộ theo checklist form/bàn phím dot-2883), kèm tiêu
  chí screen-reader thật NVDA/VoiceOver theo họ. Khóa
  `tests/unit/dot2893-basehosp-review158-x21-shell.test.ts`
  (FAIL-on-base 6/7). Residual: probe form/bàn phím theo họ
  + screen-reader thật chưa chạy + xác nhận Shell trên build
  mới, thuộc web-checker — X-21 giữ PARTIAL, không tự
  promote.

- Cập nhật dot-2896 (review159 slice3, X-21 audit ngoài Shell):
  focus-visible/aria-label icon-only/skip-link target/trap
  dialog 0 defect (chi tiết + tiêu chí live keyboard/aria-tree
  thay thế VM + phần BLOCKED không NVDA trong
  `docs/x21-live-coverage.md`); 44px sửa 19/109 instance họ
  dùng chung BaseCrudClient/BaseDot160Tools/UserSelectorDialog
  -> 44px, residual 90 instance/19 file. Khóa
  `tests/unit/dot2896-basehosp-review159-x21-criteria.test.ts`.
  Residual: 90 instance 44px + live keyboard/aria-tree +
  screen-reader thật BLOCKED không NVDA/VoiceOver — X-21 giữ
  PARTIAL, không tự promote.

- Cập nhật dot-2905 (review160 slice6, X-21 keyboard/aria-tree
  criteria thay screen-reader BLOCKED trong VM; senior tự
  approve quy trình 6 bước, APG dialog/tree + GOV.UK; tránh
  file 44px slice2 nên tiêu chí ghi ở đây thay
  `docs/x21-live-coverage.md`): sửa defect dialog/form dùng
  chung + tree duy nhất, khóa
  `tests/unit/dot2905-basehosp-review160-x21-keyboard-aria.test.ts`
  (FAIL-on-base 9/9):
  * UserSelectorDialog: id ô tìm/vùng cây/status/lỗi qua useId
    (trước id cứng `user-selector-search`/
    `user-selector-confirm-error` trùng khi hai hộp cùng mount);
    ô tìm `aria-controls` vùng cây + `aria-describedby` status
    thường trực đếm người dùng khớp từ khóa (trước lọc im lặng
    với screen-reader, không biết còn bao nhiêu/không khớp);
    confirming dùng `aria-disabled` + guard thay
    `disabled={confirming}` để focus không rơi BODY khi trang
    gọi bắt đầu ghi (vẫn khóa Escape/nền/Hủy/Đóng/ghi lại);
    externalError có id để nút Xác nhận `aria-describedby` tới.
  * ItemsDataByType (tree widget duy nhất, `/tu-dien`):
    ArrowRight tới con đầu tiên, ArrowLeft về cha gần nhất đang
    hiện (trước không làm gì, trái APG tree); treeitem có con
    khai `aria-expanded=true` (cây luôn mở) +
    `aria-posinset`/`aria-setsize` theo nhóm anh em đang hiện
    sau lọc (`itemsTypeTreeMeta`).
  Tiêu chí đóng phần BLOCKED trong VM cho web-checker (bằng
  chứng name/role/state + bàn phím thật, không ghi PASS screen-reader thật;
  parent quyết promote X-21 khi đạt):
  1. Mỗi họ 1 route (Shell/trang chủ, form BaseCrud, tree
     `/tu-dien`, tablist, bảng, dialog chọn người dùng,
     aria-live, `/doi-mat-khau`, `/forbidden`) × desktop+mobile:
     Playwright Firefox `locator('body').ariaSnapshot()` lưu kèm
     BUILD_ID/route/viewport; PASS khi 0 control
     button/link/textbox/combobox/checkbox/radio/tab/treeitem
     name rỗng, 0 id trùng trong DOM, landmark phân biệt tên,
     dialog role+name+mô tả đúng, treeitem có
     level/expanded/posinset/setsize/selected nhất quán, bảng
     có caption/header, live region đúng họ.
  2. Keyboard thật ghi chuỗi activeElement (tag + accessible
     name): Tab đầu là skip-link, Enter vào
     `#base-hosp-main-content`; mọi điểm dừng focus-visible
     computed khác none/0; không điểm dừng ẩn/lặp vòng; tree
     ArrowDown/Up/Right/Left/Home/End đúng APG như trên, Enter
     chọn + announcer báo loại đã chọn.
  3. Dialog: mở bằng bàn phím, focus vào ô tìm, gõ từ khóa
     không khớp -> status báo không khớp + danh sách rỗng hiện;
     xóa từ khóa -> status đếm khớp; Tab ≥2 vòng không thoát
     hộp, Shift+Tab đầu->cuối; confirming (lưu ZZFAKE reversible
     nếu ghi) focus không rơi BODY, Escape/nền/Hủy không đóng
     khi đang ghi; Escape khi rảnh đóng + focus về đúng nút mở.
  4. Form invalid-only: lỗi inline + aria-invalid/describedby
     trỏ đúng id lỗi trong ariaSnapshot + focus ô sai đầu tiên;
     0 POST ghi DB, post_delta=0, counts không đổi; boundingBox
     control họ dùng chung/dialog ≥44px (residual 44px slice2
     đo riêng, không suy PASS toàn portal).
  Residual: live keyboard/aria-tree theo tiêu chí trên chưa
  chạy (web-checker, build mới) + giọng đọc/phát âm tiếng Việt,
  browse-mode/virtual cursor, rotor AT thật, VoiceOver mobile
  vẫn ngoài VM — X-21 giữ PARTIAL, không tự promote.
- Cập nhật dot-2916 (review162 slice3, X-21 keyboard/aria còn
  lại; ngoài Shell.tsx + dialog UserSelector slice2 + test
  44px dot2901/2907/2912): đo thật 129 tsx trên base
  7b7cdbe0e bằng scanner cân bằng ngoặc — 199 button + 12 link
  0 name rỗng (ứng viên thô đều có text qua biểu thức),
  103 input/29 select/6 textarea ứng viên duy nhất là
  checkbox/select BaseCrud bọc trong `<label>` nên có tên,
  button icon-only (chỉ ▸/▾…) đều có aria-label, tabIndex
  dương 0, div-onClick 0 (2 tr-onClick đều có nút tương đương
  trong dòng), vùng cuộn thiếu tabIndex chỉ tree/listbox
  (focus theo mục/activedescendant, đúng pattern). Skip-link
  chỉ ở Shell (66/68 page); bề mặt ngoài Shell
  (login/đổi-mật-khẩu/403/404/500/global-error) không có khối
  nav lặp lại và mỗi bề mặt đúng 1 `<main>` — WCAG 2.4.1 đạt
  bằng landmark, không thêm skip-link giả. Defect thật đã sửa:
  (1) PermissionTree (cây quyền vai trò/phân quyền/chi tiết,
  cây còn lại duy nhất ngoài ItemsDataByType dot-2905 và
  UserSelector slice2) trước chỉ Tab qua từng nút thu nhánh +
  từng checkbox — nay ArrowDown/Up/Home/End di chuyển giữa
  dòng đang hiện, ArrowRight mở nhánh/tới con đầu, ArrowLeft
  thu nhánh/về cha (APG tree, helper thuần
  `permissionTreeKeyAction`), giữ ngữ nghĩa checkbox + Tab
  order + tích cha/con, hint phím hiện trong hướng dẫn;
  (2) DynamicMenuNav cấp menu trước chỉ thụt lề thị giác
  (div/p) nên screen reader đọc phẳng — nay ul/li lồng nhau,
  giữ class/href/aria-current; (3) forced-colors (Windows
  High Contrast) bỏ box-shadow làm 20 chỗ outline-none +
  focus:ring mất dấu focus — globals khôi phục outline
  Highlight với specificity thắng utility. Khóa
  `tests/unit/dot2916-basehosp-review162-x21-keyboard-aria.test.ts`
  (FAIL-on-base 9/11; 2 pass là bất biến audit đã đúng).
  Residual: live keyboard thật trên cây quyền/menu +
  ariaSnapshot + forced-colors thật + screen-reader thật
  thuộc web-checker — X-21 giữ PARTIAL, không tự promote.

## Ma trận trang (69 route)

Cột bảng: số `<table>`/số `overflow-x-auto` trong page + client cục bộ
cùng thư mục (bảng của component dùng chung tính ở phần trên).

| Route | Component chính | h1 | Bảng/cuộn cục bộ | Ghi chú |
| --- | --- | --- | --- | --- |
| /chon-co-so | OrgsClient | có | 0/0 | — |
| /doi-mat-khau | ChangePasswordClient | có | 0/0 | phiên hạn chế must-change dot-2865, không Shell/menu; khóa tĩnh dot-2879, chờ live r157 (tiêu chí dot-2883) |
| /du-lieu-co-ban/cach-dung-thuoc | BaseCrudClient, CatalogClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/chan-doan | BaseCrudClient, DiagnoseLookup | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/chung-hau-dong-y | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/cua-so-phat-thuoc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/dan-toc | BaseCrudClient, CatalogClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/dang-bao-che | BaseCrudClient, CatalogClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode] | ChargeItemDetail | có | 0/0 | — |
| /du-lieu-co-ban/danh-muc-thu-phi | BaseCrudClient, ChargeItemSearch | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/danh-muc-thuoc/[ypCode] | MedicineDetail | có | 0/0 | — |
| /du-lieu-co-ban/danh-muc-thuoc | BaseCrudClient, MedicineSearch | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/don-thuoc-dien-tu | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/don-vi-thuoc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/khoa-duoc/danh-sach-mo | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/khoa-duoc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/loai-khang-sinh | client cục bộ: AntibioticTypeClient | có | 1/1 | 3 th cục bộ đã scope="col" + caption dot-2545 |
| /du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode] | SupplierDetail | có | 0/0 | — |
| /du-lieu-co-ban/nha-cung-cap-thuoc | BaseCrudClient, SupplierSearch | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/phan-loai-thuoc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/phuong-thuc-nhap-xuat | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/quoc-tich | BaseCrudClient, CatalogClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/thuoc | BaseCrudClient | có | 3/3 | 25 th cục bộ đã scope="col" + caption dot-2545; hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/vat-tu | BaseCrudClient, MaterialSearch | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /forbidden | tĩnh/Shell | — | 0/0 | — |
| /gioi-thieu | tĩnh/Shell | có | 0/0 | — |
| /he-thong/bao-cao | client cục bộ: ReportClient | có | 0/0 | — |
| /he-thong/cau-hinh-toan-cuc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /he-thong/dang-ky-truy-cap | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /he-thong/thu-vien-chung | CommonLibraryTabs | có | 0/0 | — |
| /he-thong/tu-van | client cục bộ: ConsultClient | có | 2/2 | 2 bảng region keyboard + min-w mobile dot-2552; 7 th cục bộ đã scope="col" + aria-labelledby dot-2545 |
| /login | LoginForm | LoginForm | 0/0 | — |
| / | VisitNumChart | có | 0/2 | — |
| /phuc-hoi/doi-chieu-hang-muc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /phuc-hoi/hang-muc-phi | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /phuc-hoi/phan-loai-phi | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /san-pham/don-vi-san-pham | BaseCrudClient | có | 1/1 | 3 th cục bộ đã scope="col" + caption dot-2545; hưởng sửa BaseCrud dot-2542 |
| /san-pham/loai-san-pham | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /san-pham/phuong-thuc-nhap-xuat | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/co-so-bao-hiem-y-te | client cục bộ: GzybCatalogueClient | có | 1/1 | 1 th cục bộ đã scope="col" + caption dot-2545 |
| /thanh-toan/danh-muc-phan-loai-phi | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/du-lieu-bao-hiem-y-te | tĩnh/Shell | có | 0/0 | — |
| /thanh-toan/giuong-benh | BaseCrudClient, WardBedClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/hang-muc-phi | BaseCrudClient, BaseDot160Tools | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/khu-phong | BaseCrudClient | có | 1/1 | 4 th cục bộ đã scope="col" + caption dot-2545; hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/phan-loai-bao-hiem-nong-nghiep | BaseCrudClient | có | 1/1 | 5 th cục bộ đã scope="col" + caption dot-2545; hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/phan-loai-phi-benh-an | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/phan-loai-phi | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/phong-benh | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/quan-he-phan-loai-phi | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/quan-he-uy-quyen-thuoc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/tan-suat-y-lenh | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/uy-quyen-thuoc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thong-bao | NoticeSendForm, NoticeCenter, NoticeRealtime | có | 0/0 | — |
| /to-chuc/chuc-vu | BaseCrudClient, ChucVuClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /to-chuc/du-an | BaseCrudClient | có | 1/1 | 4 th cục bộ đã scope="col" + caption dot-2545; hưởng sửa BaseCrud dot-2542 |
| /to-chuc/khoa-phong | BaseCrudClient, CatalogClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /to-chuc/menu | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /to-chuc/nguoi-dung/[account] | client cục bộ: UserDetailClient | có | 0/0 | — |
| /to-chuc/nguoi-dung | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /to-chuc/nhan-vien | BaseCrudClient, BaseDot160Tools | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /to-chuc/nut-chuc-nang | client cục bộ: ModuleButtonClient | có | 1/1 | 1 th cục bộ đã scope="col" + caption dot-2545 |
| /to-chuc | BaseCrudClient | có | 1/1 | 1 th cục bộ đã scope="col" + caption dot-2545; hưởng sửa BaseCrud dot-2542 |
| /to-chuc/phan-quyen | client cục bộ: PermissionTreeClient | có | 0/0 | — |
| /to-chuc/to-hop | client cục bộ: CombinationClient | có | 1/1 | th đã scope="col" từ trước; caption theo tab dot-2545 |
| /to-chuc/ung-dung | BaseCrudClient, SystemAppsClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /to-chuc/vai-tro | client cục bộ: PermissionTree, RoleClient, RoleUsersPanel | có | 1/1 | 10 th cục bộ đã scope="col" + caption dot-2545 |
| /tu-dien/loai-tu-dien | BaseCrudClient, SysDictionary | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /tu-dien | ItemsDataByType, SysDictionary | có | 0/0 | — |

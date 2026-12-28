# Mẫu số con đo được X-02/X-21/X-22/X-23/X-36 — web-base-hosp (review109 dot-2626; X-02 dot-2627/2631; X-22/X-23 dot-2630/2632/2633/2634/2635, union dot-2637 review113; X-36 panel phụ BaseCrudClient dot-2793 review143; X-22/X-23 py/wb/pym dot-2800 review144; X-21 lưu bị chặn chưa nạp dot-2805 review145) ; mã khóa/FK dot-2806 review145; X-21 focus chu kỳ bất đồng bộ dot-2811 review146 ; dot-2812 review146; dict-code dot-2818 review147; X-21 focus lưu/tải-lại quan hệ-phân quyền dot-2823 review148; X-21 focus components dot-2828 review149; X-22/X-23 nhà cung cấp Yhzh/Yzbm dot-2835 review150; X-21 focus form ghi còn lại dot-2840 review151; X-21 focus form ghi residual cuối dot-2849 review152; X-22/X-23 mã tier1 residual dot-2874 review156; X-22/X-23 key 6 họ/CSRF forwarded-port dot-2886 review157; X-22 probe invalid an toàn 101/101 dot-2891 review158; X-22 harness normalization probe dot-2898 review159

Base quét: V2.2 `925bc8f7b`. Nguồn: ma trận verify386 (dòng
X-02/X-21/X-22/X-23, hiệu lực 421 PASS / 40 PARTIAL / 77
SIGNED-OFF trên mẫu số 461) + phân loại (buckets) trong
`docs/views-matrix.md`, `docs/a11y-responsive-matrix.md`,
`docs/validation-audit-matrix.md` + quét code/test thật trong
repo tại base. Không tìm thấy file tên riêng `*bucket*` trong
goal/docs tại base — phân loại dùng ở đây là các bucket đã ghi
trong ba matrix trên. Khóa bằng
`tests/unit/dot2626-basehosp-review109-x-denominators-lock.test.ts`
(test quét lại đúng các số dưới đây, không copy số tay).

Quy trình 6 bước: Planning (đọc matrix/buckets, xác định mẫu
số con thay cho residual toàn mục) → Review (senior tự approve
định nghĩa dưới đây) → Development (chỉ doc này + lock test,
không sửa `src`/`Shell.tsx`) → Testing (targeted vitest +
eslint) → Review (đối chiếu số quét với doc) → Publishing
(commit local, chờ parent merge + rebuild/web-check;
không tự promote mục X nào, cả bốn vẫn PARTIAL).

## Định nghĩa senior tự approve (không bịa phần trăm)

Ba tầng bằng chứng, không trộn lẫn:

1. **Kiểm kê (inventory)**: mọi view/page/action đều có dòng
   phân loại. Đạt kiểm kê không có nghĩa là PASS nghiệp vụ.
2. **Khóa tĩnh (static lock)**: view/form/action được nêu đích
   danh trong mục field-audit hoặc lock test, hoặc có validator
   nối dispatch thật. Đây là tử số "đã phủ" của doc này.
3. **Live/strict**: kiểm tra trên web thật desktop+mobile,
   probe invalid-only, hoặc ghi đảo ngược được parent duyệt.
   Tầng này không suy ra được từ quét code — chỗ nào chưa đo
   được trong repo thì ghi "chưa đo", không khai tử số.

Chỉ ghi phân số đã phủ/tổng đếm thật; không ghi phần trăm suy
diễn. "Còn lại" là hàng đợi việc đo được, không khẳng định
mọi mục còn lại đều là defect (một phần là phân loại chờ
parent/user xác nhận phạm vi, hoặc file chỉ tìm kiếm).

Lưu ý độ tươi (dot-2637 review113): union review112
(dot-2633 +8, dot-2634 +10, dot-2635 +7 trên nền strict
75/100) đã đóng strict **100/100**; các số trung gian từng
slice (83/85/82) chỉ là lịch sử từng branch, không còn là
hiện hành và đã gỡ khỏi thân doc này để tránh hiểu nhầm.
`docs/validation-audit-matrix.md` đã thêm mục union
dot-2637; số dot-2547 trong file đó là lịch sử tại base cũ.

## Tóm tắt mẫu số con

| Mục | Mẫu số con | Đã phủ (khóa tĩnh) | Còn lại đo được |
| --- | --- | ---: | ---: |
| X-02 view | 184 `.cshtml` | kiểm kê 184/184; field-audit nêu đích danh 184/184 (22/22 SHARED/DEAD/BLOCKED dot-2631) | 0 view chưa nêu; promote chờ parent xác nhận phạm vi + live-check |
| X-21 page/a11y | 69 page; 42 file tsx có input/select/textarea | ma trận trang 69/69; title 69/69; `th scope` 124/124; bảng có tên 27/27; file form có `aria-invalid` 19/42, triage 28/28 lịch sử + 23 phân loại chỉ tìm kiếm/lọc/chọn (19 + 23 = 42/42, dot-2879); registry live `docs/x21-live-coverage.md` 69 route × 2 = 138 lượt khóa dot-2643/dot-2867 (dot-2879 thêm `/doi-mat-khau`); hành động dòng lặp lại có aria-label ngữ cảnh dot-2643; họ lưu/mở chọn bị chặn chưa nạp/rỗng/blocked trọn inline+focus+describedby 7/7 bề mặt (11/11 instance, dot-2805; trước 0/7, khóa nút vì prerequisite 5/7 -> 0/7); họ nút chu kỳ bất đồng bộ disabled/unmount không trả focus 5/5 bề mặt (12 instance, dot-2811; trước 0/5); họ lưu/tải-lại quan hệ-phân quyền disabled/unmount không trả focus 4/4 bề mặt (16 instance, dot-2823; trước 0/4); họ components disabled/unmount không trả focus 4/4 bề mặt (5 instance, dot-2828; trước 0/4); họ form ghi còn lại disabled/unmount không trả focus 7/7 bề mặt (18/18 instance, dot-2840 4/7 + dot-2849 residual ChangePassword/NoticeSend/StaffSignature 3 bề mặt/4 instance; trước 0/7) | live 138 lượt: 70/138 PASS-evidence r154 + 68/138 chờ web-checker r157, tiêu chí 68 lượt khóa dot-2883 (chưa đo live trong repo cho 68 lượt chờ); Shell aside (parent) |
| X-22 validation | 101 action ghi allowlist; 48 `*SubmitForm` | validator nối dispatch 101/101; strict allowlist cắt audit/identity 101/101, trong đó SubmitForm 48/48; py/wb/pym strict fk 23/23 spec (dot-2800, trước 0/23); mã khóa/FK/định danh 9/9 spec dot-2806; dict-code sqlx/zbbz/yptssx/tsypbz strict fk + tier1 key 4/4 spec (dot-2818, trước 0/4; fjCode enum tier1 1/1 đã phủ); optionsAction strict fk 19/21 + sfdl search-only + sjkmdm tier1 key = phân loại 21/21 (dot-2829); nhà cung cấp Yhzh/Yzbm strict fk + tier1 key 2/2 spec (dot-2835, trước 0/2; Khyh tên ngân hàng text 1/1) probe invalid an toàn khóa 101/101 action (dot-2891, bảng P1–P14 mục X-22); harness normalization trim/dedupe/clamp/default chứng minh probe khóa vẫn invalid 101/101, biến thể bị repair khóa CẤM (dot-2898) | 0 action chưa bằng chứng strict; probe live từng họ + rule từng field/FK live chưa đo hết |
| X-23 audit | 101 action ghi; 68 page cột audit | strict cắt audit client 101/101; cột audit đủ 4: 41/68 page, một phần 8/68, không cột trực tiếp 19/68, triage 31/31 (dot-2632); `auditShape` 39 schema | 0 action như X-22; ghi live đảo ngược từng entity chưa đo trong repo |
| X-36 dữ liệu/nhãn đếm | 5 bề mặt phụ BaseCrudClient (emp/qx/dosage/auth/duty); 58 action paged | nhãn đếm bền vững 5/5 (qx nhãn trang dot-2666; emp/dosage/auth/duty `pagedCountStateLabel` dot-2793); bản đồ phạm vi count 58/58 action paged khóa source API dot-2836 review150 (Paged 29/full-list 29; Org 31/ScopeOrg 8/TopOrg 2/none 17); count DB cùng phạm vi đo thật 24/58 action (27 dòng phạm vi, 19 khớp raw/8 lệch-scope giải thích hết, script `scripts/x36-count-scope.mjs`) dot-2839 review151 | 34/58 action còn lại chưa đo count DB; đối chiếu nhãn Tổng live với số scope + live-check nhãn mới thuộc web-checker |

## X-02 — 184 view .cshtml

Quét: `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/**/*.cshtml`
= 184 file (131 `Views/` + 53 `Areas/`; 66 `Index.cshtml` /
51 `Form.cshtml` / 8 `Details.cshtml` / 16 partial `_*.cshtml`
/ 43 view tên riêng). Bảng chính `docs/views-matrix.md` có
đúng 184 dòng, mỗi view một dòng: PASS-REDIRECT 126 +
PARTIAL-ROUTE 25 + DETAILS 7 + SHARED 16 + DEAD-AT-ORIGIN 9 +
BLOCKED 1 = 184.

Tử số field-audit: view được nêu đích danh trong 15 mục
`## X-02 họ ...` của `docs/views-matrix.md` hợp với 16 lock
test `*views-fields*.test.ts` (đường dẫn rút gọn được giải
quyết về file thật duy nhất; viết tắt `Areas/<Area>/<Ctrl>/`
hiểu là `Areas/<Area>/Views/<Ctrl>/`, `${AREAS}` là
`Areas/PharmacyDrugStorage/Views`; tham chiếu mơ hồ không
giải quyết được thì không tính). Kết quả: **184/184** view đã
nêu đích danh (Index 66/66, Form 51/51, Details 8/8, view tên
riêng 43/43, partial 16/16; dot-2627 đóng bulk 24 actionable
cuối GzybBaseInfo/CommonLibrary/Consult/Home/Login/
ModuleButton Details/Rehab*, dot-2631 đóng 22/22
SHARED/DEAD/BLOCKED còn lại). Theo bucket: PASS-REDIRECT
126/126, PARTIAL-ROUTE 25/25, DETAILS 7/7, DEAD-AT-ORIGIN 9/9,
SHARED 16/16, BLOCKED 1/1. **0 view chưa nêu**.

22 view SHARED/DEAD/BLOCKED đã phân loại + nêu đích danh
dot-2631 (mục họ Shared/Dead/Blocked trong
`docs/views-matrix.md`, khóa
`tests/unit/dot2631-basehosp-review111-shared-dead-blocked-views-fields.test.ts`):
6 _ViewImports giống hệt không field, _ViewStart Layout=null,
_Layout/_MiddleButtonsView 0 nơi dùng, _Form 87/_Index 72/
_LayoutIndex 2 view dùng, _BottomButtonsView 1 nơi dùng
F3/F4/F6, _OrganizeIdDDLToolbarSearchView 30 view dùng,
_crossDomain rỗng, Error tương đương error/404/403 Next;
DEAD ChargeCategoryBase/Form bản sao mồ côi field đã phủ ở
bản sống, DataMedicalInsurance nút không handler, Demo
controller rỗng + btn_edit không định nghĩa, CloneButton
endpoint không tồn tại; BLOCKED _YibaoCommonView ActiveX
BHYT. Không defect field/placeholder thật, không sửa src.
24 actionable đã đóng dot-2627 (GzybBaseInfo,
CommonLibrary, Consult, Home/Login, ModuleButton Details,
Rehab*):

- `PASS-REDIRECT` `Areas/Settlement/Views/GzybBaseInfo/Index.cshtml`
- `PASS-REDIRECT` `Areas/Settlement/Views/GzybBaseInfo/MedicalInsuranceCatalogue.cshtml`
- `PASS-REDIRECT` `Views/CommonLibrary/ChargeItemForm.cshtml`
- `PARTIAL-ROUTE` `Views/CommonLibrary/Index.cshtml`
- `PASS-REDIRECT` `Views/CommonLibrary/SysCommonChargeCategoryForm.cshtml`
- `PASS-REDIRECT` `Views/CommonLibrary/SysCommonMedicineAdd.cshtml`
- `PASS-REDIRECT` `Views/CommonLibrary/SysCommonStuffAdd.cshtml`
- `PASS-REDIRECT` `Views/CommonLibrary/SysMedicalOrderFrequencyForm.cshtml`
- `PASS-REDIRECT` `Views/Consult/ExpertForm.cshtml`
- `PASS-REDIRECT` `Views/Consult/Index.cshtml`
- `PASS-REDIRECT` `Views/Consult/NormalForm.cshtml`
- `PASS-REDIRECT` `Views/Home/About.cshtml`
- `PASS-REDIRECT` `Views/Home/Default.cshtml`
- `PASS-REDIRECT` `Views/Home/Index.cshtml`
- `PARTIAL-ROUTE` `Views/Home/Notice.cshtml`
- `PASS-REDIRECT` `Views/Home/UserOrgChoose.cshtml`
- `PASS-REDIRECT` `Views/Login/Index.cshtml`
- `DETAILS` `Views/ModuleButton/Details.cshtml`
- `PASS-REDIRECT` `Views/RehabChargeClassification/Form.cshtml`
- `PARTIAL-ROUTE` `Views/RehabChargeClassification/Index.cshtml`
- `PARTIAL-ROUTE` `Views/RehabChargeItem/Form.cshtml`
- `PARTIAL-ROUTE` `Views/RehabChargeItem/Index.cshtml`
- `PARTIAL-ROUTE` `Views/RehabChargeItemComparison/Form.cshtml`
- `PARTIAL-ROUTE` `Views/RehabChargeItemComparison/Index.cshtml`

22 đã phân loại dot-2631 (parent xác nhận phạm vi SIGNED-OFF
áp cho DEAD/BLOCKED và tương đương Shell/layout cho SHARED
khi promote, worker không tự kết luận):

- `SHARED` `Areas/AccessManage/Views/_ViewImports.cshtml`
- `SHARED` `Areas/PharmacyDrugStorage/Views/_ViewImports.cshtml`
- `SHARED` `Areas/ProductManage/Views/_ViewImports.cshtml`
- `SHARED` `Areas/Settlement/Views/_ViewImports.cshtml`
- `SHARED` `Areas/Sys/Views/_ViewImports.cshtml`
- `DEAD-AT-ORIGIN` `Views/CommonLibrary/ChargeCategoryBase/Form.cshtml`
- `DEAD-AT-ORIGIN` `Views/DataMedicalInsurance/Index.cshtml`
- `DEAD-AT-ORIGIN` `Views/Demo/Form.cshtml`
- `DEAD-AT-ORIGIN` `Views/Demo/Index.cshtml`
- `DEAD-AT-ORIGIN` `Views/ModuleButton/CloneButton.cshtml`
- `SHARED` `Views/Shared/Error.cshtml`
- `SHARED` `Views/Shared/_BottomButtonsView.cshtml`
- `SHARED` `Views/Shared/_Form.cshtml`
- `SHARED` `Views/Shared/_Index.cshtml`
- `SHARED` `Views/Shared/_Layout.cshtml`
- `SHARED` `Views/Shared/_LayoutIndex.cshtml`
- `SHARED` `Views/Shared/_MiddleButtonsView.cshtml`
- `SHARED` `Views/Shared/_OrganizeIdDDLToolbarSearchView.cshtml`
- `BLOCKED` `Views/Shared/_YibaoCommonView.cshtml`
- `SHARED` `Views/Shared/_crossDomain.cshtml`
- `SHARED` `Views/_ViewImports.cshtml`
- `SHARED` `Views/_ViewStart.cshtml`

Tiêu chí promote X-02 lên PASS (100% mẫu số con): 24/24 view
actionable đã field-audit dot-2627 + 22/22 view
SHARED/DEAD/BLOCKED đã phân loại dot-2631 + lock test +
residual ghi rõ (một phần residual chờ parent ký); 22/22 view
phân loại được parent xác nhận phạm vi; từng họ mới audit
được web-checker
kiểm live desktop+mobile (0 POST ghi, idle PASS) sau rebuild;
parent cập nhật ma trận verify386. Thiếu một trong các điều
trên thì X-02 giữ PARTIAL.

## X-21 — Responsive/a11y/screenshot sau login

Quét tĩnh đo lại dot-2879 (review156): 69 page
(`src/app/**/page.tsx`, thêm `/doi-mat-khau` dot-2865), 129 file
tsx; ma trận trang trong `docs/a11y-responsive-matrix.md` có
69/69 dòng route; `export const metadata` title riêng 69/69
page; `th` có `scope` 124/124 (dot-2627 thêm cột Mã phòng khám Consult; dot-2824 đếm lại 124/124); bảng có tên (caption hoặc
aria-label/aria-labelledby) 27/27 (dot-2824); 15 lock test `*a11y*.test.ts` (dot-2824: +dot2685/dot2731).

Mẫu số form riêng: 42 file tsx chứa `<input`/`<select`/
`<textarea`; trong đó 19/42 file có `aria-invalid` (dot-2860
AdminReset là file thứ 19; 19 + 23 phân loại = 42/42) (lỗi inline
kiểu GOV.UK/NHS đã khóa ở BaseCrudClient/BaseDot160Tools/
LoginForm/NoticeSendForm, các form riêng dot-2617/2620/2623 và
dot-2628 review110). Triage 28/28 file còn lại của review109
đã đóng ở dot-2628: 5 file form lưu/gửi/xác nhận thật có
validate gắn ô được sửa mẫu failField + focus ô sai đầu tiên —
`src/app/he-thong/bao-cao/ReportClient.tsx` (Tổ chức/Tên báo
cáo/Thứ tự/Tên chi tiết), `src/app/he-thong/tu-van/ConsultClient.tsx`
(Số phòng khám zssl 1..200), `src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx`
(từ khóa BHYT nông thôn mới bắt buộc), `src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx`
và `src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx` (xác nhận
chọn quá một người dùng ở chế độ single gắn checkbox đã tick).
23 file còn lại phân loại chỉ tìm kiếm/lọc/chọn, không có
validate gắn ô nên không gắn `aria-invalid` giả (lỗi tải/ghi
vẫn banner role="alert"; khóa phân loại ở lock test dot-2628):

- `src/app/page.tsx` — ô tìm kiếm q (GET) trang chủ.
- `src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx` — tìm + danh sách chọn chỉ đọc.
- `src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx` — tìm + danh sách chọn chỉ đọc.
- `src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx` — tìm + danh sách chọn chỉ đọc.
- `src/app/to-chuc/OrganizeLookup.tsx` — tra cứu lưới + chọn cây cơ sở.
- `src/app/to-chuc/du-an/ProjectMxClient.tsx` — select dự án + lọc ứng viên; ghi bằng nút dòng + confirm, không ô nhập validate.
- `src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx` — checkbox quan hệ lưu được cả rỗng; từ khóa/select chỉ điều hướng chọn người dùng.
- `src/app/to-chuc/nguoi-dung/UsersClient.tsx` — tìm + lọc khoa/cỡ trang.
- `src/app/to-chuc/nhan-vien/StaffClient.tsx` — tìm nhân viên.
- `src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx` — checkbox quan hệ lưu được cả rỗng; select/từ khóa chỉ điều hướng.
- `src/app/to-chuc/to-hop/CombinationClient.tsx` — tra cứu đối mã (radio/select/từ khóa), không ghi.
- `src/app/to-chuc/vai-tro/PermissionTree.tsx` — checkbox cây quyền; form cha RoleClient đã failField Tên/Thứ tự, quyền rỗng hợp lệ.
- `src/components/CatalogClient.tsx` — lọc tìm kiếm phía client.
- `src/components/ChargeItemSearch.tsx` — tìm + lọc nhóm thu phí.
- `src/components/DiagnoseLookup.tsx` — tìm chẩn đoán.
- `src/components/ItemsDataByType.tsx` — lọc loại từ điển; form CRUD ở BaseCrudClient đã có aria-invalid.
- `src/components/MaterialSearch.tsx` — tìm vật tư.
- `src/components/MedicineSearch.tsx` — tìm + lọc dạng bào chế.
- `src/components/OrgsClient.tsx` — lọc cơ sở phía client.
- `src/components/SupplierSearch.tsx` — tìm nhà cung cấp.
- `src/components/SysDictionary.tsx` — tìm mục từ điển.
- `src/components/SystemAppsClient.tsx` — lọc ứng dụng phía client.
- `src/components/WardBedClient.tsx` — select khu lọc sơ đồ giường.

Verify lại dot-2632 (review111): quét 23/23 file phân loại
không file nào có `failField`/`fieldError`/`validate*` gắn ô
còn sót (select chỉ điều hướng chọn bản ghi, checkbox quan hệ
lưu được cả rỗng, form CRUD thật nằm ở BaseCrudClient đã có
`aria-invalid`) — phân loại giữ nguyên, mẫu số con khi đó 17/40 (hiện 18/41 dot-2824),
khóa ở lock test dot-2632.

Live desktop+mobile toàn trang là 69 page × 2 viewport =
**138 lượt** kiểm (overflow/console/title/screenshot sau
login). Từ dot-2643 (review115) mẫu số này có registry đo
được `docs/x21-live-coverage.md`: đúng 69 route page.tsx
(dot-2879 thêm `/doi-mat-khau`),
mỗi route 2 ô desktop/mobile + ghi chú route động/login/
forbidden + giao thức kiểm (1 login, invalid-only, 0 POST
ghi DB), khóa bằng lock test dot-2643. Trạng thái ghi nhận
theo route trong repo tại dot-2643 là **0/136**; dot-2867 đối
chiếu evidence r154 thành 70 PASS + 66 chờ trên 136 ô, dot-2879
mở mẫu số thành **70/138 PASS-evidence r154 + 68/138 chờ
web-checker r156** (34 route gồm `/doi-mat-khau` mới, chưa đo
trong repo) — không suy diễn PASS từng lượt chưa chạy. Screen-reader thật và Shell
aside region (parent, worker không đụng `Shell.tsx`) vẫn
chưa có tử số trong repo.

Aria còn sót ngoài Shell đã đóng dot-2643: nút/link hành
động dòng lặp lại (BaseCrudClient Sửa/Xóa/rowActions/ủy
quyền/cách dùng/quyền, MedicineBhyt/WardHead Chọn, Report
Thêm/Sửa/Xóa/Bật/Vô hiệu, Role Sửa/Gán/Xóa, Orgs/SystemApps
Xem, Users/ChargeItem/Medicine/Supplier Xem chi tiết) nay
có `aria-label` kèm tên/mã bản ghi (WCAG 2.4.4/4.1.2/2.5.3);
WardBedClient 2 tab có panel id riêng từng tab. Guard khóa (đo lại dot-2879):
140/140 ô nhập có nhãn liên kết, tham chiếu aria tĩnh đều
trỏ id tồn tại, role region/dialog/tree/listbox/tabpanel
đều có tên, tab/option có aria-selected, img alt, không
tabIndex dương, h1 67/69 page trực tiếp + login/forbidden
ủy quyền component có h1.

Họ lưu bị chặn dot-2805 (review145, base V2.2 `44b9c5ccf`,
ma trận 433/461 còn 28 PARTIAL): sau Antibiotic banner-only
dot-2799 (6/6 -> 0/6), audit họ lỗi chưa nạp/rỗng/blocked
còn 7 bề mặt/11 instance — PermissionTree/DeptWard banner-
only/chưa gắn panel 2/7, Role bước 2/AppOrgAuth/
UserRelations/StaffRelations/RoleUsersPanel khóa nút
disabled vì prerequisite 5/7 (nhánh fail-closed không tới
được). Đã đóng trọn: nút chỉ disabled khi đang lưu (AppOrg
thêm tải danh sách ứng dụng), lỗi inline gắn panel/section
tabIndex={-1} nhận focus + aria-describedby có điều kiện,
nạp xong xóa lỗi, POST/dialog fail-closed giữ nguyên; khóa
`tests/unit/dot2805-basehosp-review145-x21-save-blocked.test.ts`
FAIL-on-base 8/8. Mẫu số con 0/7 -> 7/7 bề mặt (11/11
instance), khóa nút 5/7 -> 0/7; X-21 vẫn PARTIAL (live
136 lượt/Shell aside/screen-reader chưa đo).

Họ focus chu kỳ bất đồng bộ dot-2811 (review146, base V2.2
`8ca0cc5fe`, ma trận 437/461 còn 24 PARTIAL): residual sau
Report/Consult dot-2752/2758 còn 5 bề mặt/12 instance nút
kích hoạt bị disabled={busy} hoặc unmount cùng nhánh
lỗi/loading, focus rơi BODY không được trả — 3 màn chọn chỉ
đọc ProductUnit/WardHead/Agri (nút Tải), MedicineBhyt (4 nút
Tra cứu/Tra hệ số), ProjectMx (Thêm/Xóa chi tiết/Xóa dự án +
2 nút Tải lại). Đã đóng trọn: pending {gốc, kề} + armed gate
theo chu kỳ busy/loading thật, chỉ trả khi focus rơi BODY,
gốc enabled -> kề enabled -> panel/section luôn mounted
tabIndex={-1}, nút id + aria-controls tới panel đích (panel
MedicineBhyt/ProjectMx aria-busy theo chu kỳ), pending
ProjectMx chỉ ghi sau confirm, id nút dòng theo xmdm; khóa
`tests/unit/dot2811-basehosp-review146-x21-async-focus.test.ts`
FAIL-on-base 8/8. Mẫu số con 0/5 -> 5/5 bề mặt (12/12
instance); X-21 vẫn PARTIAL (live 136 lượt/Shell
aside/screen-reader chưa đo).

Họ focus lưu/tải-lại quan hệ-phân quyền dot-2823 (review148,
base V2.2 `713ababc7`, ma trận 437/461 còn 24 PARTIAL):
residual sau dot-2811 còn 4 bề mặt/16 instance nút Lưu/
Xác nhận/Tải lại bị disabled={saving} hoặc unmount cùng nhánh
lỗi/loading, focus rơi BODY không được trả — UserRelations
3 mục + StaffRelations 3 mục (Lưu + Tải lại mỗi mục),
PermissionTreeClient (Lưu phân quyền + Tải lại cây),
RoleUsersPanel (xác nhận dialog đóng trả focus về nút Chọn
đang disabled suốt nạp lại + Tải lại). Đã đóng trọn: pending
{gốc, kề, panel} + armed gate theo chu kỳ saving||loading
thật (RoleUsers không tiêu khi dialog còn mở), chỉ trả khi
focus rơi BODY, gốc enabled -> kề enabled -> panel/region luôn
mounted tabIndex={-1}, pending chỉ ghi sau confirm xóa-hết,
nút id + aria-controls tới panel, panel aria-busy theo chu kỳ;
khóa `tests/unit/dot2823-basehosp-review148-x21-relation-save-focus.test.ts`
FAIL-on-base 8/8. Mẫu số con 0/4 -> 4/4 bề mặt (16/16
instance); X-21 vẫn PARTIAL (live 136 lượt/Shell
aside/screen-reader chưa đo).

Họ focus components dot-2828 (review149, base V2.2
`11d271016`, ma trận 439/461 còn 22 PARTIAL): residual sau
dot-2823 ở components còn 4 bề mặt/5 instance nút
disabled={busy} hoặc unmount cùng nhánh lỗi/loading, focus rơi
BODY không được trả — BaseDot160Tools ChargeItemYbblForm (Tải
tỉ lệ + Lưu tỉ lệ BHYT), StaffExportForm (Xuất Excel),
ItemsDataByType (Tải lại cây), WardBedClient (Thử lại). Đã
đóng trọn: pending {gốc, kề, panel} + armed gate theo chu kỳ
busy/loading thật, chỉ trả khi focus rơi BODY, gốc enabled ->
kề enabled -> panel/section luôn mounted tabIndex={-1},
pending chỉ ghi khi chu kỳ thật bắt đầu (sau validate), nút id
+ aria-controls tới panel, panel aria-busy theo chu kỳ; khóa
`tests/unit/dot2828-basehosp-review149-x21-components-focus.test.ts`
FAIL-on-base 7/7. Mẫu số con 0/4 -> 4/4 bề mặt (5/5
instance); X-21 vẫn PARTIAL (live 136 lượt/Shell
aside/screen-reader chưa đo).

Họ focus form ghi còn lại dot-2840 (review151, base V2.2
`6f23022a4`, ma trận 440/461): residual lớn nhất sau dot-2828
+ labels vai-tro r150 còn 7 bề mặt/18 instance nút
Lưu/Xóa/Ủy quyền/Tải lại disabled={busy/saving} hoặc unmount
cùng panel/nhánh lỗi, focus rơi BODY không được trả — đã đóng
4 bề mặt lớn nhất/14 instance: ModuleButtonClient (Sửa nạp
form/Lưu/Xóa dòng/Lưu ủy quyền/Ủy quyền tất cả/Hủy tất cả),
ApplicationOrganizeAuth (Lưu/Ủy quyền tất cả/Hủy tất cả/Tải
lại, hoãn tiêu pending khi reloadTick còn khóa nút),
DeptWardClient (Lưu/Tải lại khu bệnh), AntibioticTypeClient
(Lưu/Xóa). Pending {gốc, kề, panel} + armed gate theo chu kỳ
thật, chỉ trả khi focus rơi BODY, gốc enabled -> kề enabled ->
panel luôn mounted tabIndex={-1}, pending chỉ ghi sau
validate/confirm, nút id + aria-controls tới panel, panel
aria-busy theo chu kỳ; khóa
`tests/unit/dot2840-basehosp-review151-x21-save-focus.test.ts`
FAIL-on-base 8/8. Mẫu số con 0/7 -> 4/7 bề mặt (0/18 -> 14/18
instance); residual ChangePassword/NoticeSendForm/
StaffSignaturePreview 3 bề mặt/4 instance; X-21 vẫn PARTIAL
(live 136 lượt/Shell aside/screen-reader chưa đo).

Họ focus form ghi residual cuối dot-2849 (review152 slice4b,
base V2.2 `465512dd9`): đóng nốt 3 bề mặt/4 instance trên —
ChangePasswordClient nút Xác nhận sửa disabled={busy} (kể cả
Enter ở ô xác nhận), NoticeSendForm nút Gửi tin nhắn
disabled={busy} (bfcache xóa pending, không trả focus phiên
cũ), StaffSignaturePreview Lưu ảnh chữ ký disabled={saving}/
unmount khi thành công + Tải lại unmount khi sang loading
(đổi nhân viên/cơ sở xóa pending; Bỏ ảnh unmount đồng bộ +
ô file disabled={checking} cũng trả focus ngoài mẫu số 18).
Cùng mẫu pending {gốc, kề, panel} + armed gate, chỉ trả khi
focus rơi BODY, pending sau validate/confirm, nút id +
aria-controls, panel luôn mounted tabIndex={-1} + aria-busy;
khóa `tests/unit/dot2849-basehosp-review152-x21-save-focus.test.ts`
FAIL-on-base 6/6. Mẫu số con 4/7 -> 7/7 bề mặt (14/18 ->
18/18 instance); residual Shell aside (parent) + registry
live 0/136 + screen-reader thật; X-21 vẫn PARTIAL.

Tiêu chí promote X-21: triage 28/28 đã đóng dot-2628 +
lock test; Shell aside region do parent đóng; web-checker
phủ live 138/138 lượt desktop+mobile sau login với 0 defect
mở (overflow/console/ảnh vỡ/title) + kiểm bàn phím/screen-
reader theo họ form; parent cập nhật ma trận. Thiếu live
toàn trang thì X-21 giữ PARTIAL dù tĩnh đã sạch. Dot-2883
(review157 slice4) khóa tiêu chí 68 lượt chờ còn lại trong
`docs/x21-live-coverage.md` (34 route × 2, checklist PASS/
FAIL/stop + probe đặc thù từng route, khóa test dot-2883) và
đóng defect Consult còn lại: nút Tạo chuyên gia chỉ disabled
khi saving, thiếu prerequisite lỗi inline gắn checkbox +
focus, 2 ô tổ chức/khoa readonly aria-readonly bỏ "*" treo,
vùng bấm 44px — tĩnh, không tính lượt live.

## X-22 — Validation nghiệp vụ từng form

Quét: allowlist ghi `BASE_WRITE_ACTIONS` trong
`src/lib/base-actions.ts` = 101 action (100 `ack` + 1 `row`
xuất Excel; dot-2794 thêm `Staff_FileUpLoad`), trong đó 48
action `*SubmitForm*`; mọi action ghi đều được nêu tên trong
`src/lib/base-bff.ts` và nằm trong khối điều kiện gọi một
`validate*` (quét khối `if` trước mỗi lời gọi validator):
**101/101** có validator nối dispatch tầng một. Hỗ trợ đếm:
131 export `validate*` trong `src/` (dot-2794 +1),
43 file `src/lib/*submit*.ts`, 18 lock test
`*validation-audit*.test.ts`, `required: true` 283 chỗ trong
`src/app` + `src/components` (236 + 47), `optionsAction` 79
chỗ và `dictCode` 33 chỗ trong `src/app` + `src/components`
(FK selector cần đối chiếu live từng config, số chỗ gọi
không phải số selector duy nhất đã verify).

Tầng strict (validator allowlist trường, cắt
audit/identity/top-level thừa, alias lệch fail-closed — bằng
chứng slice đã khóa): nền 36/100 (8 file
`src/lib/*-audit-submit.ts` phủ 9 action + 5 validator
generic ReportManagement 5 + Consult 2 + AuthOrganize 6 +
DeleteForm 11 + DeptUser 3), cộng dot-2629
`catalog-submit-strict` 18 SubmitForm = 54/100, cộng
dot-2630 `core-submit-strict` 21 SubmitForm còn lại =
75/100 (SubmitForm 48/48), cộng union review112:
dot-2633 `relation-delete-export-strict` 8 action
(DeleteForm strict 14/14 + Department_UpdateDeptWard +
Staff relation 3 + Staff_OutpatientExport), dot-2634
`relation-project-strict` 10 action (Role/User relation +
User_SubmitPersonalPassword chỉ `{newpwd}` của chính mình +
Project 5), dot-2635 `pharmacy-write-strict` 7 action họ
thuốc/ủy quyền = **strict 100/100** action ghi tại review112,
riêng SubmitForm **48/48**, DeleteForm **14/14**; dot-2794
thêm `Staff_FileUpLoad` + `validateStaffPictureUpload` strict
= **strict 101/101**. **0 action** chưa có bằng chứng strict.

Audit promote dot-2637 review113 (targeted invalid-only,
không DB ghi/login): họ tree SubmitForm duy nhất còn thiếu
rule FK là `Module_SubmitForm` — ParentId tự trỏ chính nó
qua cả strict/tier1/backend (`SysModuleDmnService.SubmitForm`
không kiểm) tạo vòng cây menu, trong khi
Organize/Department/ItemsData/ItemsType/ProductType/
AntibioticType/ChargeCategory/SysChargeClassification đã
chặn self-parent ở tier1. Đã vá trong `core-submit-strict`
(`selfParentField` cho Module, alias/trim/entity.Id đều
chặn, cha hợp lệ/rỗng/tạo mới qua strict+tier1), khóa
`tests/unit/dot2637-basehosp-review113-x22x23-promote-audit.test.ts`
FAIL-on-base 3/4 → PASS. FK tồn tại thật (ParentId/
DepartmentCode/sfdlCode/zxks/bqCode… có trong DB/tổ chức
phiên hay không) BFF không tra DB nên vẫn thuộc backend +
web-checker live từng selector, không khai đã verify.

Residual py/wb/pym dot-2800 (review144, base V2.2
`19aac9b44`, ma trận 433/461 còn 28 PARTIAL): audit lại mẫu
số con giữ nguyên 101 action ghi (100 `ack` + 1 `row`
Staff_OutpatientExport), 48 SubmitForm, strict 101/101,
68 page, `auditShape` 39 — không đổi mẫu số. Họ defect thật
còn sót: py/wb/pym mã tra cứu strict core/catalog khai
'text' cả 23/23 spec (core py 10, catalog py 10 + wb 2 +
pym 1) nên mã rác whitespace nội bộ/phẩy/ẩn/bidi/fullwidth/
hỏng qua strict; tier1 các họ dot-2728..2754 đã key-check
nhưng 6 họ Department/Staff/Registor/SysChargeItem/
ChargeCategory/SysMedicine tier1 vẫn text thường nên py
rác qua cả hai lớp. Đã vá cả hai lớp: strict 23/23 spec
py/wb/pym 'text'->'fk' (isBadKeyText, rỗng explicit vẫn qua
cho tier1 quyết required/xóa-chủ-đích py tùy chọn) + tier1
6 họ trên key-check py (lỗi mã riêng, required rỗng giữ
thông điệp cũ, tên/ghi chú khoảng trắng giữ nguyên), khóa
`tests/unit/dot2800-basehosp-review144-x22x23-py-lookup.test.ts`
FAIL-on-base 5/5 -> PASS 5/5. Mẫu số con py/wb/pym strict
0/23 -> 23/23, tier1 py còn sót 6 họ -> 0; X-22/X-23 vẫn
PARTIAL (FK live/rule từng field/ghi live đảo ngược chưa đo,
worker không tự promote).

Residual mã khóa/FK/định danh dot-2806 (review145, base V2.2
`44b9c5ccf`, ma trận 433/461 còn 28 PARTIAL): audit lại mẫu
số con giữ nguyên 101 action ghi (100 `ack` + 1 `row`
Staff_OutpatientExport), 48 SubmitForm, strict 101/101,
68 page, `auditShape` 39 — không đổi mẫu số. Họ defect thật
còn sót: mã khóa/FK/định danh khai 'text' trong strict
core/catalog = 9 spec (ParentId/parentId 7 họ cây
Organize/Department/Module/ItemsData/AntibioticType/
ItemsType/SysChargeClassification, ChargeCategory ParentId
đã 'int'; zjh Số giấy tờ + yszydm Mã chứng chỉ hành nghề
nhân viên). Trung thực theo lớp: ParentId rác vốn đã bị
strict chặn qua guard selfParent isBadKeyText dot-2656 (spec
kind 'text' chỉ khai sai loại, tier1 6/7 họ chỉ chặn
tự-làm-cha, SysChargeClassification tier1 đã int32), nhưng
zjh/yszydm rác whitespace nội bộ/phẩy/ẩn/bidi/fullwidth/hỏng
qua cả strict lẫn tier1 staff. Đã vá trọn họ: strict 9/9
spec 'text'->'fk' (rỗng explicit vẫn qua cho tier1 quyết
required/về gốc/xóa, yszydm chứa '/' hợp lệ vẫn qua) +
tier1 key-check ParentId 6 họ còn sót và zjh/yszydm, khóa
`tests/unit/dot2806-basehosp-review145-x22x23-key-fk-identity.test.ts`
FAIL-on-base 4/5 -> PASS 5/5 (1 test strict ParentId đã PASS
trên base đúng audit guard dot-2656). Mẫu số con họ này:
strict fk 0/9 -> 9/9, tier1 key-check đầy đủ 1/9 -> 9/9;
rel_lxywcode loại trừ có lý do (tier1 khớp đúng spec.ywcode
dẫn xuất), Yzbm/Khyh/Yhzh nhà cung cấp nhãn gốc không rõ
nghiệp vụ để residual vòng sau. X-22/X-23 vẫn PARTIAL (FK
live/rule từng field/ghi live đảo ngược chưa đo, worker
không tự promote).

Residual mã ngoài dot-2812 (review146, base V2.2
`8ca0cc5fe`, ma trận 437/461 còn 24 PARTIAL): audit lại mẫu
số con giữ nguyên 101 action ghi (100 `ack` + 1 `row`),
48 SubmitForm, strict 101/101, `auditShape` 39 — không đổi
mẫu số. Họ defect thật còn sót: mã BHYT/đăng ký/giá/đóng
gói/chuẩn quốc gia thuốc (pzwh/gjybdm/ybdm/xnhybdm/
ypbzdm/ypzsm) + hạng mục thu phí (pzwh/gjybdm/ybdm/wjdm/
xnhybdm) khai 'code' ở strict core 11/11 spec và
'clearableText' không key-check ở tier1 common-library
11/11 spec nên mã rác whitespace nội bộ/phẩy/ẩn/bidi/
fullwidth/hỏng/'&nbsp;' qua cả hai lớp, số JSON bị ép chuỗi
lặng lẽ — mã đối chiếu BHYT/đồng bộ/tìm kiếm giả mạo không
khớp hệ ngoài. Đã vá trọn họ: strict 11/11 spec
'code'->'fk' (chỉ chuỗi, rỗng explicit vẫn qua cho tier1
quyết xóa-chủ-đích, mã chứa '-'/'.'/'/' hợp lệ vẫn qua,
enum 'code' số JSON giữ nguyên) + tier1 key:true 11/11
(key-check + chặn ép số), khóa
`tests/unit/dot2812-basehosp-review146-x22x23-external-code.test.ts`
FAIL-on-base 4/4 -> PASS 4/4. Mẫu số con họ này: strict fk
0/11 -> 11/11, tier1 key-check 0/11 -> 11/11; tên/ghi chú/
quy cách khoảng trắng giữ nguyên. Residual: Yzbm/Khyh/Yhzh
nhà cung cấp, dict-code sqlx/zbbz/yptssx/tsypbz/fjCode +
đơn vị djdw/zxdw chưa audit trọn họ. X-22/X-23 vẫn PARTIAL
(FK live/rule từng field/ghi live đảo ngược chưa đo, worker
không tự promote).

Residual dict-code dot-2818 (review147, base V2.2
`7843335d2`, ma trận 437/461 còn 24 PARTIAL): audit lại mẫu
số con giữ nguyên 101 action ghi (100 `ack` + 1 `row`),
48 SubmitForm, strict 101/101, `auditShape` 39 — không đổi
mẫu số. Họ residual dot-2812 để lại đã audit trọn 5 spec:
sqlx (ExamTypeID) + zbbz (MedicineTenderMethod) + yptssx
(XT_YP_TSSX) + tsypbz (tsypbz) là select
ItemsData/GetSelectJson lấy Code mục từ điển (Code đó
strict ItemsData đã 'fk'), nhưng strict core khai 'code'
4/4 và tier1 common-library 'clearableText' không
key-check 4/4 nên mã rác whitespace nội bộ/phẩy/ẩn/bidi/
fullwidth/hỏng/'&nbsp;' qua cả hai lớp, số JSON ép chuỗi
lặng lẽ — mã không khớp mục từ điển nào, tsypbz còn là
giá trị liên hệ ủy quyền thuốc đặc biệt. fjCode
DropDownList EnumSffjdlCode tier1 đã enum bắt buộc
1001..1007 nên rác bị chặn tier1, số JSON ép chuỗi như
enum 'code' khác — phân loại đã phủ 1/1, không sửa. Đã vá
4/4 dict-code: strict 'code'->'fk' (chỉ chuỗi, rỗng
explicit vẫn qua cho tier1 quyết xóa-chủ-đích, mã chứa
'-'/'.'/'/' hợp lệ vẫn qua) + tier1 key:true 4/4
(key-check + chặn ép số), khóa
`tests/unit/dot2818-basehosp-review147-x22x23-dict-code.test.ts`
FAIL-on-base 4/5 -> PASS 5/5 (fjCode đã PASS trên base
đúng audit enum tier1). Mẫu số con họ này: dict-code
strict fk 0/4 -> 4/4, tier1 key-check 0/4 -> 4/4, fjCode
enum tier1 1/1 giữ nguyên; tên/ghi chú/đơn vị khoảng
trắng giữ nguyên. Residual: Yzbm/Khyh/Yhzh nhà cung cấp
(nhãn gốc không rõ, Khyh tên ngân hàng khoảng trắng hợp
lệ), đơn vị djdw/zxdw (tên đơn vị gợi ý, khoảng trắng hợp
lệ) chưa audit trọn họ. X-22/X-23 vẫn PARTIAL (FK
live/rule từng field/ghi live đảo ngược chưa đo, worker
không tự promote).

Residual optionsAction FK dot-2829 (review149, base V2.2
`11d271016`, ma trận 439/461 còn 22 PARTIAL): kiểm kê trọn
họ optionsAction toàn app = 21 field duy nhất; 18/21 đã
strict 'fk', sfdl chỉ searchFields (không submit), sjkmdm
đã key-check tier1 project-submit; còn jx (select
SysMedicineFormulation, optionsValueField jxCode, 4 bề mặt)
strict 'text' + tier1 text không key-check nên mã rác qua
cả hai lớp. Đã vá jx: strict 'text'->'fk' + tier1 key:true
(rỗng explicit qua cho tier1 quyết jx/jxmc required, số
JSON khi tạo giữ thông điệp required cũ, jxmc tên khoảng
trắng giữ nguyên), khóa
`tests/unit/dot2829-basehosp-review149-x22x23-options-fk.test.ts`
FAIL-on-base 3/3 -> PASS 3/3. Mẫu số con họ này:
optionsAction strict fk 18/21 -> 19/21, phân loại trọn
21/21. Residual: Yzbm/Khyh/Yhzh nhà cung cấp + đơn vị
djdw/zxdw (tên khoảng trắng hợp lệ) như dot-2818. X-22/X-23
vẫn PARTIAL (FK live/rule từng field/ghi live đảo ngược
chưa đo, worker không tự promote).

Residual nhà cung cấp dot-2835 (review150, base V2.2
`b6ebf34aa`): audit lại mẫu số con giữ nguyên 101 action
ghi (100 `ack` + 1 `row`), 48 SubmitForm, strict 101/101,
`auditShape` 39 — không đổi mẫu số. Họ residual
dot-2812/2818/2829 đã audit trọn 3 spec: entity
SysMedicineSupplierEntity (xt_ypgys) cạnh Dz/Lxr/Lxdh/py là
Khyh (ngân hàng mở tài khoản — tên, khoảng trắng hợp lệ),
Yhzh (số tài khoản ngân hàng), Yzbm (mã bưu chính); form
gốc/UI không lộ 3 trường nhưng strict + tier1 nhận qua
entity trực tiếp, cả hai lớp 'text' không key-check nên mã
rác whitespace nội bộ/phẩy/ẩn/bidi/fullwidth/hỏng qua.
Đơn vị djdw/zxdw cùng residual đã phân loại đóng: zxdw gợi
ý SysMedicineUnit theo ypdwmc (tên đơn vị), djdw hideInForm
cùng họ tên đơn vị — không fk. Đã vá Yhzh/Yzbm: strict
'text'->'fk' + tier1 key:true (rỗng explicit qua cho tier1
quyết xóa-chủ-đích, mã '-'/'.' hợp lệ qua, số JSON chặn,
nhãn lỗi tiếng Việt), Khyh giữ text đổi nhãn tiếng Việt,
khóa
`tests/unit/dot2835-basehosp-review150-x22x23-supplier-bank-postal.test.ts`
FAIL-on-base 3/3 -> PASS 3/3. Mẫu số con họ này: phân loại
Khyh/Yhzh/Yzbm 3/3, strict fk + tier1 key 0/2 -> 2/2.
Residual: Mcsx/Srm1/Srm2 nhà cung cấp không nhãn/nơi dùng
gốc, giữ nguyên không bịa nghĩa. X-22/X-23 vẫn PARTIAL
(FK live/rule từng field/ghi live đảo ngược chưa đo,
worker không tự promote).


Residual mã chính/FK thư viện chung dot-2841 (review151,
base V2.2 `6f23022a4`, ma trận 440/461): audit lại mẫu số
con giữ nguyên 101 action ghi (100 `ack` + 1 `row`),
48 SubmitForm, strict 101/101, `auditShape` 39 — không
đổi mẫu số. Kiểm kê strict text/code + tier1 không key
toàn portal để không bỏ họ rõ hơn Mcsx/Srm1/Srm2 (không
nhãn gốc, giữ residual): họ rõ nhất còn sót là 15 spec
mã chính/FK trong common-library — hạng mục thu phí
sfxmCode/sfdlCode + badlCode/zxks/nbdlCode, nhóm thu phí
dlCode + mzprintreportcode/mzprintbillcode/reportdlcode,
tần suất yzpcCode, thuốc dlCode/ypCode + ypflCode/mrpc/
mryf. Strict core/catalog đã 'fk' 15/15 nhưng tier1
'text'/'clearableText' không key-check 0/15 nên mã rác
whitespace nội bộ/phẩy/ẩn/bidi/fullwidth/hỏng qua tier1,
số JSON trường tùy chọn ép chuỗi lặng lẽ — hai lớp lệch
nhau. Đã vá tier1 key:true 15/15 (rỗng explicit tùy chọn
vẫn xóa chủ đích, mã bắt buộc số JSON giữ thông điệp
required cũ, mã '-'/'.'/'/' hợp lệ qua; tên/đơn vị khoảng
trắng + zxsj danh sách giờ '8,12,16' giữ nguyên), khóa
`tests/unit/dot2841-basehosp-review151-x22x23-common-library-code.test.ts`
FAIL-on-base 4/4 -> PASS 4/4. Mẫu số con họ này: strict
fk 15/15 giữ nguyên, tier1 key 0/15 -> 15/15. Residual:
Mcsx/Srm1/Srm2 không rõ nghĩa gốc; mã chính tier1 các họ
ngoài common-library (Organize/Department/Registor/
ModuleButton...) strict đã fk, tier1 chưa key — hàng đợi
vòng sau. X-22/X-23 vẫn PARTIAL (FK live/rule từng
field/ghi live đảo ngược chưa đo, worker không tự
promote).

Residual mã chính/FK lõi tổ chức-nhân sự dot-2847 (review152,
base V2.2 `465512dd9`): audit lại mẫu số con giữ nguyên 101
action ghi (100 `ack` + 1 `row`), 48 SubmitForm, strict
101/101, `auditShape` 39 — không đổi mẫu số. Kiểm kê strict
'fk' đối chiếu tier1 toàn portal: họ residual dot-2841 nêu
(Organize/Department/Registor/ModuleButton) cộng Staff/Role
cùng lõi còn sót trọn 12 spec — Organize Code/CategoryCode/
gjjgdm/ybxzqhCode, Department Code/ybksbm, Staff gh/
DepartmentCode/gjybdm, Role Code, ModuleButton Code, Registor
RegCode. Strict core đã 'fk' 12/12 nhưng tier1 text/key:false
không key-check 0/12 nên mã rác whitespace nội bộ/phẩy/ẩn/
bidi/fullwidth/hỏng qua tier1 — hai lớp lệch nhau. Đã vá
tier1 key-check isBadKeyText 12/12 (rỗng explicit tùy chọn
vẫn xóa chủ đích, mã bắt buộc số JSON giữ thông điệp
required cũ, mã '-'/'.'/'/' hợp lệ qua; tên/địa chỉ/ghi chú
khoảng trắng giữ nguyên), khóa
`tests/unit/dot2847-basehosp-review152-x22x23-core-identity-code.test.ts`
FAIL-on-base 4/4 -> PASS 4/4, liên quan 29 file/208 test PASS.
Mẫu số con họ này: strict fk 12/12 giữ nguyên, tier1 key
0/12 -> 12/12. Residual: Mcsx/Srm1/Srm2 không rõ nghĩa gốc;
mã tier1 họ giường/phòng (bq/bf/cw/ks), quan hệ nhóm thu
phí dlCode, mở thuốc yfbm/dl, ủy quyền qx/gh, phương thức
nhập xuất/đơn vị thuốc, đối chiếu phục hồi xtsfxm, cây loại
sản phẩm ParentId — hàng đợi vòng sau. X-22/X-23 vẫn PARTIAL
(FK live/rule từng field/ghi live đảo ngược chưa đo, worker
không tự promote).

Residual mã tier1 hàng đợi dot-2847 dot-2874 (review156
slice4, base V2.2 `52da9b6ec`, ma trận 452/461 còn 9
PARTIAL): mẫu số con giữ nguyên 101 action ghi (100 `ack` +
1 `row`), 48 SubmitForm, strict 101/101, `auditShape` 39 —
không đổi mẫu số. Hàng đợi dot-2847 sau giường/phòng 6/6
dot-2861 còn trọn 13 spec mã/FK tier1 chưa key-check:
quan hệ loại phí dlCode 1, mở thuốc yfbmCode/dlCode 2, ủy
quyền qxCode/rel_value-nhóm-sfdlCode/rel_qxId/gh/phần tử
AuthorityList 5, nhập-xuất crkfsCode 1, đơn vị thuốc
ypdwCode 1, đối chiếu phục hồi kfsfxmCode/xtsfxmCode 2,
loại sản phẩm parentId 1 — strict fk/audit phía trước đã
chặn phần lớn nhưng tier1 0/13 nên mã rác whitespace nội
bộ/phẩy/ẩn/bidi/fullwidth/hỏng qua tier1, hai lớp lệch
nhau; parentId tự-làm-cha tier1 còn so đúng hoa/thường.
Đã vá tier1 key-check isBadKeyText 13/13 + tự-làm-cha CI
(rel_qxId/parentId rỗng explicit vẫn xóa/về gốc,
AuthorityList rỗng vẫn xóa hết, mã '-'/'.'/'/' hợp lệ qua;
tên/ghi chú/memo khoảng trắng giữ nguyên), khóa
`tests/unit/dot2874-basehosp-review156-x22x23-tier1-residual-code.test.ts`
FAIL-on-base 9/9 -> PASS 9/9, hồi quy liên quan 20 file/184
test PASS. Mẫu số con họ này: tier1 key 0/13 -> 13/13;
hàng đợi mã tier1 dot-2847 đóng trọn (6/6 + 13/13).
Residual: Mcsx/Srm1/Srm2 không rõ nghĩa gốc giữ nguyên;
FK tồn tại thật/rule từng field/probe invalid live +
ghi ZZFAKE đảo ngược chứng minh audit server đóng thuộc
web-checker/parent. X-22/X-23 vẫn PARTIAL, worker không tự
promote.

Residual đồng bộ key-check 6 họ + CSRF forwarded-port/audit
dot-2886 (review157 slice5b, respawn dot-2884 blocked
execution-risk, base V2.2 `eb2ec8e7a`): mẫu số con giữ nguyên
101 action ghi (100 `ack` + 1 `row`), 48 SubmitForm, strict
101/101, `auditShape` 39 — không đổi mẫu số. `auditCodeDisplay`
đã coi 6 họ ký tự là identity giả mạo (default-ignorable còn
sót, dạng gấp NFKC, `\p{C}`+U+2800, homoglyph 7 script, dấu
phân cách giả mạo, combining mark đứng đầu) nhưng
`isBadKeyText` phía ghi 0/6 họ ở cả 3 bản (alias-guard/core/
catalog) — ghi tạo identity mà audit đọc hiện `—`. Đã đồng bộ
6/6 họ ở cả 3 bản (mã Latin/`-_.`/`/`/tiếng Việt tổ hợp/CJK/
`*` vẫn qua; tên/ghi chú khoảng trắng không qua key-check giữ
nguyên). CSRF residual sau dot-2869 0/2 -> 2/2:
`X-Forwarded-Port` ghép khi XFH có giá trị chưa mang cổng
(port số 1-65535, hỏng fail-closed missing-host, XFH đã có
cổng không ghép, cổng mặc định chuẩn hóa sau ghép) và
`auditCsrfForbidden` gỡ U+2028/U+2029/bidi/`\p{C}` khỏi
pathname trước cắt 200, vẫn không echo header/cookie. Khóa
`tests/unit/dot2886-basehosp-review157-x22x23-key6-csrf-port.test.ts`
FAIL-on-base 14/15 -> PASS 15/15. Residual: Mcsx/Srm1/Srm2
không rõ nghĩa gốc; FK live/rule từng field/probe invalid
live + ghi ZZFAKE đảo ngược thuộc web-checker/parent.
X-22/X-23 vẫn PARTIAL, worker không tự promote.

Bảng probe invalid an toàn dot-2891 (review158 slice5, base
V2.2 `df387ed34`): residual probe invalid live từng họ khóa
thành danh sách chạy được 0 ghi. Nguyên tắc truly-invalid:
payload phải bị validator BFF chặn 400 trước upstream, không
phụ thuộc mã có tồn tại trong DB hay không, không chứa mã
thật, không điền đủ field hợp lệ rồi bấm lưu (bài học
r35/r58). Audit thực nghiệm validator lớp đầu dispatch +
tier1 họ strict-chỉ-cắt: `{}` và `{"entity":"ZZFAKE-INVALID"}`
bị chặn 100/101 action (91 ở lớp đầu; relation-project 9 ở
tier1 sau strict cắt field; PersonalPassword ở validator mật
khẩu); riêng Export `{}` không an toàn (cookie
ExportExcelCols hợp lệ thì xuất thật + tiêu thụ cookie) nên
probe Export là `{"cols":"ZZFAKE-NOT-JSON"}` — cols rác có
giá trị làm cookie bị bỏ qua, tier1 400 kể cả khi cookie hợp
lệ. Không defect validator thật trong họ này: dạng
trông-invalid-nhưng-qua-validator là ngữ nghĩa gốc, khóa CẤM
ở dưới, test chứng minh chúng qua validator. Cách chạy cho
web-checker: phiên admin đã login, POST same-origin
`/api/base` body `{"action":"<action>", ...probe}` từng dòng
P1–P14 (mỗi action 1 probe `{}` + 1 probe entity-chuỗi; P4
chỉ cols rác), kỳ vọng HTTP 400 + lỗi tiếng Việt, counts
trước/sau không đổi, 0 ghi DB/upstream, evidence
desktop+mobile kèm BUILD_ID; nhận 403 (gate admin-only) là
chưa chứng minh validation — ghi FAIL/stop cho probe đó,
không tính PASS; probe UI phụ: mở form, để trống required,
bấm lưu phải lỗi client 0 POST. CẤM làm probe: keyValue/Id/
kmdm `ZZFAKE-NOT-EXIST` đơn độc (DeleteForm/DeleteMl/
AuthOrganize/khóa-mở tài khoản qua validator, backend
xóa/no-op/gán tùy tồn tại); list quan hệ rỗng tường minh kèm
khóa (`userList:[]`/`roleList:[]`/`staffIds:[]`/`yfbmCode:""`
= xóa hết quan hệ nếu khóa trùng thật); whitespace quanh mã
thật (bị trim thành mã thật, r132); self-parent (200 no-op,
r119/r133); form hợp lệ + save kể cả checkbox; Export `{}`;
PersonalPassword mật khẩu đúng định dạng (đổi thật);
Staff_FileUpLoad file/base64 hợp lệ; SaveYbblValue điền
xmbm/xmmc + dòng tỉ lệ. Khóa
`tests/unit/dot2891-basehosp-review158-x22-probe-catalog.test.ts`
FAIL-on-base 2/5 (thiếu bảng) -> PASS 5/5. X-22 vẫn PARTIAL
tới khi web-checker chạy live bảng này, worker không tự
promote.

| Nhóm | Action | Probe khóa | Kỳ vọng |
|---|---|---|---|
| P1 catalog-strict 18 | `SysMedicineUsage_SubmitForm`, `SysMedicineFormulation_SubmitForm`, `SysMedicineUnit_SubmitForm`, `SysMedicineClassification_SubmitForm`, `SysMedicineStorageIOMode_SubmitForm`, `SysNation_SubmitForm`, `SysNationality_SubmitForm`, `SysTCMSyndrome_SubmitForm`, `SysDiagnosis_SubmitForm`, `SysDiagnosis_SurSubmitForm`, `SysWardRoom_SubmitForm`, `SysWardBed_SubmitForm`, `ItemsType_SubmitForm`, `SysChargeClassification_SubmitForm`, `SysAgriInsuranceChargeCategory_SubmitForm`, `SysMedicalRecordChargeCategory_SubmitForm`, `SysChargeCategoryTypeRelation_SubmitForm`, `SysMedicalOrderFrequency_SubmitForm` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400 lớp strict, 0 ghi |
| P2 core-strict 21 | `Organize_SubmitForm`, `Department_SubmitForm`, `Staff_SubmitForm`, `Role_SubmitForm`, `User_SubmitForm`, `Module_SubmitForm`, `ModuleButton_SubmitForm`, `Application_SubmitForm`, `ItemsData_SubmitForm`, `Registor_SubmitForm`, `SysMedicine_SubmitForm`, `MedicineSupplier_SubmitForm`, `PharmacyDepartment_OpenMedicineSubmitForm`, `PharmacyDepartment_SubmitForm`, `AntibioticType_SubmitForm_AntibioticType`, `ChargeCategory_SubmitForm`, `SysChargeItem_SubmitForm`, `SysMedicineAuthority_SubmitForm`, `RehabChargeClassification_SubmitForm`, `RehabChargeItem_SubmitForm`, `RehabChargeItemComparison_SubmitForm` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400 lớp strict, 0 ghi |
| P3 relation-delete 7 | `SysMedicineUsage_DeleteForm`, `SysMedicalOrderFrequency_DeleteForm`, `RehabChargeItemComparison_DeleteForm`, `Department_UpdateDeptWard`, `Staff_UpdateStaffConsult`, `Staff_UpdateStaffDuty`, `Staff_UpdateStaffWard` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400 lớp strict, 0 ghi |
| P4 export 1 | `Staff_OutpatientExport` | `{"cols":"ZZFAKE-NOT-JSON"}` | 400 tier1, cookie không tiêu thụ, 0 ghi |
| P5 relation-project 10 | `Role_SubmitRoleUser`, `User_SubmitPersonalPassword`, `User_UpdateUserRole`, `User_SubmitUserStaff`, `User_SubmitUserYfbm`, `Project_InsertProjectMx`, `Project_UpdateProjectMx`, `Project_DeleteMl`, `Project_InsertMl`, `Project_UpdateMl` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400 tier1/mật khẩu, 0 ghi |
| P6 pharmacy-write 7 | `CommonLibrary_Sync`, `SysMedicineFormulation_SubmitUsage`, `SysMedicine_SubmitEmpowermentPharmacyDepartment`, `SysMedicine_SubmitKssForm`, `AntibioticType_DeleteData`, `ChargeCategory_UpdateZt`, `SysMedicineAuthorityRelation_UpdateAuthority` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400 lớp strict, 0 ghi |
| P7 audit-submit 7 | `Duty_SubmitForm`, `ProductUnit_SubmitForm`, `ProductType_SubmitForm`, `ProductCrkfs_SubmitForm`, `SysGlobalConfig_SubmitForm`, `Ward_SubmitForm`, `PharmacyWindow_SubmitForm` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400 lớp audit-submit, 0 ghi |
| P8 report 5 | `ReportManagement_ReportDel`, `ReportManagement_ReportDelMain`, `ReportManagement_ReportStopOrON`, `ReportManagement_SubmitForm`, `ReportManagement_SubmitFormMain` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400, 0 ghi |
| P9 consult 2 | `Consult_CreateExpertConsult`, `Consult_CreateNormalConsult` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400, 0 ghi |
| P10 auth-organize 6 | `ModuleButton_AuthAllOrganize`, `ModuleButton_AuthCancelAllOrganize`, `ModuleButton_UpdateAuthOrganizeList`, `Application_AuthAllOrganize`, `Application_AuthCancelAllOrganize`, `Application_UpdateAuthOrganizeList` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400, 0 ghi |
| P11 delete-form 11 | `Organize_DeleteForm`, `Role_DeleteForm`, `Module_DeleteForm`, `ModuleButton_DeleteForm`, `SysMedicineStorageIOMode_DeleteForm`, `SysWardBed_DeleteForm`, `RehabChargeClassification_DeleteForm`, `RehabChargeItem_DeleteForm`, `ProductType_DeleteForm`, `ProductUnit_DeleteForm`, `ProductCrkfs_DeleteForm` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400, 0 ghi |
| P12 dept-user 3 | `Department_UpdateYbUpload`, `User_DisabledAccount`, `User_EnabledAccount` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400, 0 ghi |
| P13 charge-item 2 | `SysChargeItem_UpdateZt`, `SysChargeItem_SaveYbblValue` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400 lớp audit, 0 ghi |
| P14 staff-file 1 | `Staff_FileUpLoad` | `{}` + `{"entity":"ZZFAKE-INVALID"}` | 400, 0 ghi |

Harness normalization dot-2898 (review159 slice5, base
V2.2 `ed273f1b3`): bảng probe P1–P14 dot-2891 được chạy
qua mọi biến thể normalization để chứng minh payload khóa
không bị "repair" thành ghi thật. Audit code normalization
ghi: trim chuỗi/mã + rỗng->absent, flag trim+case, int-chuỗi
trim, dedupe CI csv `permissionIds`/`dutyList` (core/role),
codeList/idlist trùng bị chặn cứng (core/pharmacy); không
clamp `Math.min/max` trong validator ghi (chỉ canonical thập
phân), default-fill chỉ ở Export cookie fallback + list rỗng
tường minh. Harness unit chạy 26 biến thể (trim giá trị/NBSP/
khóa, khóa khác case/trùng case, entity trắng/rỗng/null/
false/mảng/object-trùng/csv-trùng/số 0/âm/>int32/cực lớn/
boolean, field phụ zt/page/rows cực trị clamp/default,
keyValue trắng/rỗng/null/mảng-trùng) × 100/101 action (trừ
Export) qua đúng validator lớp đầu/tier1 relation-project:
2600/2600 vẫn invalid; duplicate JSON key last-wins 4 dạng
× 100 action vẫn invalid; Export 8 biến thể cols rác (trim/
mảng-trùng/object/số/khóa-case/JSON-rỗng/JSON-trùng-cột-rác)
vẫn 400 kể cả cookie hợp lệ. Biến thể bị repair thật, loại
khỏi bảng an toàn + khóa CẤM bổ sung: (1) `{"entity":{}}`
qua strict ở đúng 40 SubmitForm nhưng tier1 từng họ chặn
40/40 (60 action còn lại chặn ngay lớp đầu) — không vào bảng
probe, web-checker không tự thêm biến thể ngoài P1–P14;
(2) Export cols rỗng/trắng-only/null/khóa `' cols '` =
cookie fallback xuất thật khi cookie hợp lệ (như `{}` đã
CẤM), chỉ cols rác có giá trị mới an toàn; (3) whitespace
quanh bất kỳ mã nào kể cả mã giả ZZFAKE (trim repair, mở
rộng cấm r132 whitespace quanh mã thật); (4) duplicate/
padded trong list/csv mã (`permissionIds` trùng khác
hoa/thường + padded bị dedupe/trim thành hợp lệ) và
self-parent (r119/r133) — cấm duplicate, cấm self-parent,
cấm list quan hệ rỗng như cũ. Không defect validator thật:
repair trên đều là ngữ nghĩa gốc (trim/dedupe/cookie/list
rỗng), sửa validator sẽ phá ngữ nghĩa nên khóa CẤM thay vì
sửa. Bảng payload an toàn cho web-checker giữ nguyên P1–P14
dot-2891, chạy đúng nguyên văn, 0 ghi, kỳ vọng 400 như cũ.
Khóa `tests/unit/dot2898-basehosp-review159-x22-normalization-harness.test.ts`
FAIL-on-base 1/8 (thiếu mục docs này; 7 test harness đã
PASS trên base đúng audit không-defect) -> PASS 8/8. X-22
vẫn PARTIAL tới khi web-checker chạy live P1–P14,
worker không tự promote.

Tiêu chí promote X-22: strict 100/100 đã đạt; còn rule
required/độ dài/định dạng của 48/48 form SubmitForm đối
chiếu `.cshtml` gốc (gắn hàng đợi X-02); FK
`optionsAction` (79 chỗ gọi) / `dictCode` (33 chỗ gọi)
được web-checker kiểm live từng selector họ form; probe
invalid-only từng họ trên web thật desktop+mobile trả 400
trước upstream, 0 POST ghi DB. Thiếu một điều trên thì
X-22 giữ PARTIAL, worker không tự promote.

## X-23 — Audit CreatorCode/LastModifierCode/CreateTime/LastModifyTime

Cùng mẫu số action ghi với X-22: strict cắt audit/identity
client khai **100/100**, SubmitForm **48/48**, DeleteForm
**14/14**, **0 action** còn lại (union review112
dot-2633/2634/2635, audit dot-2637). Hiển thị audit: 184 cấu hình cột audit (CreateTime 49, LastModifyTime 48,
CreatorCode 44, LastModifierCode 43; khóa dot-2626 +
dot-2632). Triage dot-2632 đối chiếu lưới gốc 31/31 page
chưa đủ 4 cột theo đếm cũ: page đủ 4 cột **41/68**, một
phần **8/68**, không cột trực tiếp **19/68**, 0 chưa phân
loại. Schema đọc: `...auditShape` spread 39 chỗ trong
`src/lib/base-api.ts`.

- Actionable đã sửa 1 page: `src/app/to-chuc/nhan-vien/page.tsx`
  — lưới `Views/Staff/Index.cshtml` gốc đủ 4 cột audit nhưng
  config Next thiếu cả 4; thêm Người tạo/Thời gian tạo/Sửa
  cuối/Thời gian sửa cuối `hideInForm` cuối bảng (SysStaffVO
  kế thừa SysStaffEntity nên row đã có sẵn 4 trường,
  form/payload không đổi).
- Đủ 4 cột ở client component, đếm cũ sót 3 page:
  `src/app/to-chuc/vai-tro/page.tsx` (RoleClient),
  `src/app/to-chuc/nut-chuc-nang/page.tsx`
  (ModuleButtonClient, camelCase), `src/app/tu-dien/page.tsx`
  (ItemsDataByType).
- Một phần 8 page khớp đúng lưới gốc 2 cột, không thêm cột
  giả: `src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx`
  (CreateTime/LastModifyTime), `src/app/he-thong/cau-hinh-toan-cuc/page.tsx`
  (CreateTime/LastModifyTime), `src/app/phuc-hoi/hang-muc-phi/page.tsx`
  (CreateTime/LastModifyTime), `src/app/phuc-hoi/phan-loai-phi/page.tsx`
  (CreateTime/LastModifyTime), `src/app/thanh-toan/danh-muc-phan-loai-phi/page.tsx`
  (CreatorCode/CreateTime), `src/app/to-chuc/ung-dung/page.tsx`
  (CreateTime/LastModifyTime), `src/app/he-thong/tu-van/page.tsx`
  (ConsultClient CreateTime/CreatorCode như Consult/Index
  gốc), `src/app/to-chuc/du-an/page.tsx` (ProjectMxClient
  CreatorCode/CreateTime; view Project chết ở gốc, schema
  còn `LastModierCode` lệch tên nên không bịa cột sửa cuối).
- Không cột audit trực tiếp 19 page, phân loại đúng gốc/không
  lưới entity, không thêm cột giả:
  - `src/app/chon-co-so/page.tsx` — chọn cơ sở, không lưới entity.
  - `src/app/du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode]/page.tsx` — trang chi tiết, lưới danh sách đã đủ 4 cột.
  - `src/app/du-lieu-co-ban/danh-muc-thuoc/[ypCode]/page.tsx` — trang chi tiết, lưới danh sách đã đủ 4 cột.
  - `src/app/du-lieu-co-ban/don-thuoc-dien-tu/page.tsx` — lưới gốc SysMedicineElectronicPrescription 0 cột audit.
  - `src/app/du-lieu-co-ban/loai-khang-sinh/page.tsx` — lưới gốc AntibioticTypeQuerry 0 cột audit.
  - `src/app/du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode]/page.tsx` — trang chi tiết, lưới danh sách đã đủ 4 cột.
  - `src/app/forbidden/page.tsx` — trang 403, không lưới.
  - `src/app/gioi-thieu/page.tsx` — trang tĩnh, không lưới.
  - `src/app/he-thong/bao-cao/page.tsx` — cây báo cáo gốc ReportManagement/Index 0 cột audit.
  - `src/app/login/page.tsx` — đăng nhập, không lưới.
  - `src/app/page.tsx` — tổng quan, không lưới entity.
  - `src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx` — lưới gốc RehabChargeItemComparison 0 cột audit.
  - `src/app/thanh-toan/co-so-bao-hiem-y-te/page.tsx` — danh mục BHYT gốc 0 cột audit.
  - `src/app/thanh-toan/du-lieu-bao-hiem-y-te/page.tsx` — trang nút BHYT, không lưới.
  - `src/app/thanh-toan/quan-he-uy-quyen-thuoc/page.tsx` — lưới gốc SysMedicineAuthorityRelation 0 cột audit.
  - `src/app/thong-bao/page.tsx` — hộp thông báo, CreateTime là thời gian tin không phải cột audit entity.
  - `src/app/to-chuc/nguoi-dung/[account]/page.tsx` — trang chi tiết, lưới danh sách đã đủ 4 cột.
  - `src/app/to-chuc/phan-quyen/page.tsx` — cây quyền, không lưới entity.
  - `src/app/to-chuc/to-hop/page.tsx` — đối mã BHYT chỉ đọc, lưới gốc Combination 0 cột audit.

Quét lại dot-2690 (review126): mọi view gốc trong
`docs/views-matrix.md` có cột audit đều đủ cột hiển thị ở page
đích (0 lưới chính thiếu so gốc; 9 page đủ 4 cột khớp biến thể
`Views/` trong khi `Areas/` chỉ 2 cột thời gian), lưới phụ
CommonLibrary 5 tab + OpenMedicine đủ 4, Surgery gốc 0 cột —
khóa bằng test dot-2690, mẫu số giữ 41/68 đủ 4 + 8 một phần +
19 không cột. Residual hiển thị đã sửa cùng dot: ISO audit kèm
múi giờ quy về Asia/Ho_Chi_Minh thay vì '—', OrganizeLookup
không cắt tiền tố ngày làm mất giờ hỏng/múi giờ.

Bề mặt còn lại dot-2696 (review127): lưới BaseCrudClient dùng
chung (184 cấu hình cột audit trên) nay qua `auditCellDisplay`
của `src/lib/audit-display.ts` — ngày không tồn tại/giờ hỏng/
offset ngoài miền/mã audit sai kiểu hiện '—' fail-closed thay
vì qua `formatCellValue` dùng chung hiện ngày giả; khóa không
phải audit giữ nguyên nhánh format cũ, không sửa
`packages/i18n`. Counts khóa lại: 184 cấu hình (49/48/44/43),
`auditShape` 39, 68 page, mẫu số 41/68 + 8 + 19 giữ nguyên.
Inventory `docs/test-deploy-matrix.md` không tự sửa tại slice
này (parent chốt khi merge; số `.each` 33 trong doc đã stale
so thực tế 36 trước dot-2696).

Residual trong lib dot-2702 (review128): mã audit chứa
bidi/zero-width/fullwidth/control/whitespace nội bộ (giả mạo
người tạo/sửa cuối) hiện '—' fail-closed theo tiền lệ
identity/FK alias-guard; ISO múi giờ quy Asia/Ho_Chi_Minh vượt
miền năm 0001-9999 hiện '—' thay vì '01/01/10000'/năm BC như
năm 1; offset ISO giờ tròn '+07' nhận như '+07:00'. Counts
khóa lại bằng test dot-2702: 184 cấu hình (49/48/44/43),
`auditShape` 39, 68 page, mẫu số 41/68 + 8 + 19 giữ nguyên.
Inventory `docs/test-deploy-matrix.md` vẫn không tự sửa tại
slice (parent chốt khi merge).

Residual trong lib dot-2733 (review134, respawn dot-2727):
offset `-00:00`/`-00`/`-0000` (unknown local offset RFC 3339,
không phải UTC) hiện '—' fail-closed thay vì bịa giờ ICT như
UTC (`+00:00`/`Z` giữ nguyên); mã audit dạng gấp NFKC còn sót
(mathematical/circled/ligature/Roman numeral) + default-
ignorable U+180B–180D/FFF0–FFF8/FFFC/1BCA0–1BCA3/
1D173–1D182 hiện '—' (so NFKC với NFC, mã tiếng Việt dạng tổ
hợp vẫn qua); ISO lẻ giây không có giây `T08:00.500` (naive +
zoned) nhận giây=00 thay vì từ chối oan. Counts khóa lại bằng
test dot-2733: 184 cấu hình (49/48/44/43), `auditShape` 39,
68 page, mẫu số 41/68 + 8 + 19 giữ nguyên. Inventory
`docs/test-deploy-matrix.md` vẫn không tự sửa tại slice
(parent chốt khi merge).

Residual trong lib dot-2739 (review135): mã audit homoglyph
script khác (Cyrillic/Greek/Armenian/Cherokee nhìn như Latin)
+ combining mark đứng đầu không ký tự nền hiện '—'
fail-closed (Latin/tiếng Việt/CJK legacy, dạng tổ hợp sau ký
tự nền vẫn qua); ISO `t`/`z` thường hợp lệ (RFC 3339) nhận
như `T`/`Z` thay vì từ chối oan, ngày/giờ/offset hỏng vẫn
'—'. Counts khóa lại bằng test dot-2739: 184 cấu hình
(49/48/44/43), `auditShape` 39, 68 page, mẫu số 41/68 + 8 +
19 giữ nguyên. Inventory `docs/test-deploy-matrix.md` vẫn
không tự sửa tại slice (parent chốt khi merge).

Residual trong lib dot-2745 (review136): mã audit chứa ký tự
loại Other còn sót ngoài danh sách liệt kê (format control
Cf U+0600–0605/06DD/070F/0890–0891/08E2/110BD/13430–13438,
private-use, unassigned) + braille blank U+2800 + homoglyph
Coptic hiện '—' fail-closed qua `\p{C}` tổng quát
(Latin/tiếng Việt/CJK legacy vẫn qua); ISO lẻ giây dấu phẩy
thập phân `T08:00:00,500` (naive + zoned) nhận như dấu chấm
thay vì từ chối oan, ngày/giờ/offset hỏng vẫn '—'. Counts
khóa lại bằng test dot-2745: 184 cấu hình (49/48/44/43),
`auditShape` 39, 68 page, mẫu số 41/68 + 8 + 19 giữ nguyên.
Inventory `docs/test-deploy-matrix.md` vẫn không tự sửa tại
slice (parent chốt khi merge).

Residual trong lib dot-2751 (review137): mã audit chứa dấu
phân cách giả mạo (gạch U+2010/2012–2015/minus U+2212 như
'-', chấm U+3002/chấm giữa U+00B7/0387/2027/22C5 như '.',
slash U+2044/2215, backslash U+29F5, gạch dưới U+02CD) +
homoglyph Lisu/Canadian Aboriginal hiện '—' fail-closed
(phân cách ASCII thật -_./, Latin/tiếng Việt/CJK legacy
vẫn qua); ISO giờ rút gọn chỉ giờ `T08`/`T01Z` (naive +
zoned, cả `t08`) nhận phút/giây = 00 thay vì từ chối oan,
ngày/giờ/offset hỏng vẫn '—'. Counts khóa lại bằng test
dot-2751: 184 cấu hình (49/48/44/43), `auditShape` 39, 68
page, mẫu số 41/68 + 8 + 19 giữ nguyên. Inventory
`docs/test-deploy-matrix.md` vẫn không tự sửa tại slice
(parent chốt khi merge).

Chưa đo được trong repo: ghi live đảo ngược từng entity
(48 SubmitForm) chứng minh server đóng
CreatorCode/LastModifierCode/CreateTime/LastModifyTime từ
identity phiên và bỏ qua audit client khai — web-check hiện
cấm ghi nên tử số này không khai từ quét code.

Residual dot-2886 (review157 slice5b): phía ghi
`isBadKeyText` 3 bản đồng bộ 6/6 họ ký tự identity giả mạo
của `auditCodeDisplay` (trước 0/6, chi tiết mục X-22) và
audit CSRF 403 làm sạch pathname U+2028/U+2029/bidi/`\p{C}`
+ `X-Forwarded-Port` khi XFH chưa cổng (0/2 -> 2/2); mẫu số
101 action ghi/`auditShape` 39/184 cấu hình cột audit giữ
nguyên. X-22/X-23 vẫn PARTIAL, worker không tự promote.

Tiêu chí promote X-23: strict 100/100 action ghi như X-22;
triage 31/31 page chưa đủ 4 cột đã đóng dot-2632 (1 sửa
Staff + 3 đủ ở client + 8 một phần đúng gốc + 19 không cột
phân loại) và web-checker kiểm live cột audit Staff sau
rebuild; probe ghi đảo
ngược được parent duyệt cho từng họ entity SubmitForm (tạo →
audit đúng người/thời gian, sửa → LastModifier đổi, client
khai audit bị bỏ qua, xóa bản ghi test và verify sạch) hoặc
parent chấp nhận bằng chứng targeted+invalid thay thế ghi rõ
trong ma trận. Thiếu ghi live/tương đương được duyệt thì
X-23 giữ PARTIAL.

## X-36 — Dữ liệu demo/thật, nhãn đếm bề mặt phụ BaseCrudClient

Residual dot-2759 (review138) ghi rõ BaseCrudClient (panel
quyền ủy quyền thuốc qx/auth) để vòng sau vì file dùng chung
nhiều slice. Mẫu số con đo được tại base `6e210aa46`
(dot-2793 review143): 5 bề mặt phụ trong
`src/components/BaseCrudClient.tsx` — emp (ủy quyền khoa
dược), qx (quyền đã gán), dosage (cách dùng liên quan),
auth (gán quyền), duty (vị trí liên quan trong form nhân
viên). Trước dot-2793: qx đã có nhãn trang loading/lỗi/
số quyền trên trang (dot-2666), 4 bề mặt còn lại chỉ có
"Đã chọn N" hoặc câu rỗng/loading cục bộ, không "Tổng M";
panel cũ còn hiện khi mở bản ghi khác mà checkbox vẫn tích
được rồi bị kết quả tải mới ghi đè chọn; auth lọc từ khóa
không khớp lá nào thì panel trống ngoài "Đã chọn N".

dot-2793 đóng 4/4 bề mặt còn lại, nâng mẫu số con lên
**5/5**: một dòng đếm bền vững `pagedCountStateLabel`
`showPage:false` phía trên branch rỗng/danh sách từng bề
mặt (loading thắng tổng cũ, rỗng thật mới "Tổng 0" cạnh
câu rỗng nguyên văn; duty đủ 3 trạng thái nhờ lỗi tải
riêng `dutyError`, emp/dosage/auth lỗi mở panel thì panel
không mở + alert toàn cục nên nhãn không bịa trạng thái
lỗi), checkbox emp/dosage/auth khóa khi đang tải/lưu,
auth lọc không khớp có câu "Không có quyền khớp từ khóa
lọc." như dosage. Khóa bằng
`tests/unit/dot2793-basehosp-review143-x36-basecrud-panels.test.ts`
(FAIL-on-base 8/9 → PASS). Không đổi payload/nghiệp vụ.

Tiêu chí promote X-36 không đổi: đối chiếu live số dòng
từng danh mục với count DB cùng phạm vi + web-checker xác
nhận nhãn mới desktop/mobile sau merge + rebuild
(write-free); thiếu live thì X-36 giữ PARTIAL, worker
không tự promote.

## Hàng đợi đo được cho các vòng sau

- X-02 slice views-fields: đã đóng 184/184 nêu đích danh
  (24 actionable dot-2627 + 22 SHARED/DEAD/BLOCKED
  dot-2631); còn lại là parent xác nhận phạm vi + live-check
  web-checker, không còn hàng đợi view chưa nêu.
- X-21 slice a11y: triage 28 file đã đóng dot-2628 (5 sửa
  failField + 23 phân loại chỉ tìm kiếm/lọc/chọn, khi đó 17/40, hiện 18/41 dot-2824),
  verify lại 23/23 dot-2632 không form validate gắn ô sót;
  Antibiotic banner-only đóng dot-2799, họ lưu bị chặn chưa
  nạp/rỗng/blocked đóng 7/7 bề mặt dot-2805; registry 69
  route/138 ô dot-2879 (70 PASS-evidence r154 + 68 chờ),
  tiêu chí 68 lượt khóa dot-2883; Shell aside thuộc parent;
  live 68 lượt còn lại thuộc web-checker r157.
- X-23 slice audit-display: triage 31/31 đã đóng dot-2632
  (41 đủ/8 một phần/19 không); strict đã 100/100, còn ghi live đảo
  ngược ở hàng đợi validation-audit dưới đây.
- X-36 slice nhãn đếm: panel phụ BaseCrudClient đã 5/5
  (dot-2793); họ components còn lại ItemsDataByType (cây
  loại từ điển, khớp/tổng khi lọc) + ChargeItemYbblForm
  (dòng tỉ lệ BHYT, tách loading/lỗi tải khỏi lưu) đã có
  nhãn bền vững dot-2830 review149, khóa
  `tests/unit/dot2830-basehosp-review149-x36-count-labels.test.ts`;
  bản đồ phạm vi count 58/58 action paged (ret/org/param/keyword/
  cổng y tế/service trích source HOSP.API) đã khóa dot-2836
  review150 trong `docs/data-counts-matrix.md`; count DB cùng
  phạm vi đã đo 24/58 action (27 dòng phạm vi) dot-2839
  review151; còn 34/58 action chưa đo + đối chiếu nhãn Tổng
  live với số scope và live-check nhãn mới thuộc web-checker.
- X-22/X-23 slice validation-audit: strict đã **100/100**
  (SubmitForm 48/48 dot-2630, union review112
  dot-2633/2634/2635, audit FK/rule dot-2637 vá Module
  self-parent); còn lại là FK live từng selector
  optionsAction/dictCode, rule từng field đối chiếu
  `.cshtml`, probe invalid-only desktop/mobile và ghi live
  đảo ngược/parent chấp nhận bằng chứng tương đương —
  thuộc web-checker/parent, X-22/X-23 giữ PARTIAL tới khi
  parent cập nhật ma trận.

## dot-2971 (r169) — audit mẫu số tại base d9e31c2a5

Quy trình 6 bước, senior tự approve như mục dot-2971 trong
`docs/test-deploy-matrix.md`. Recount độc lập tại base khớp mẫu số
đã khóa: **184 `.cshtml`** cây Web gốc, **69 `page.tsx`**,
**42 file `.tsx`** có input/select/textarea — không mẫu số nào
stale, không sửa số lịch sử phía trên. Trạng thái hiện hành khác
thân doc cũ: ma trận hiệu lực **460/461** mục, X-02/X-21/X-22/
X-23/X-36 đã PASS (parent promote các vòng trước), chỉ X-34
PARTIAL còn lại chờ freeze thật + parent verify + xóa MVC bởi
parent; các câu "giữ PARTIAL/chờ web-checker" phía trên là lịch sử
tại base của từng mục, không còn là trạng thái r169. Slice này
không tự promote mục nào, không sửa `src/`.

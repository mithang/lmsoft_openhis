# Mẫu số con đo được X-02/X-21/X-22/X-23 — web-base-hosp (review109 dot-2626; X-02 dot-2627/2631; X-22/X-23 dot-2630/2632/2633)
# Mẫu số con đo được X-02/X-21/X-22/X-23 — web-base-hosp (review109 dot-2626; X-02 dot-2627/2631; X-22/X-23 dot-2630/2632/2634)
# Mẫu số con đo được X-02/X-21/X-22/X-23 — web-base-hosp (review109 dot-2626; X-02 dot-2627/2631; X-22/X-23 dot-2630/2632/2635)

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

Lưu ý độ tươi: `docs/validation-audit-matrix.md` còn câu
residual cũ "29 action ghi không nêu tên trong dispatch"
(dot-2547) — tại base này quét thật là 100/100 action ghi
được nêu tên và có validator (mục X-22 dưới đây);
`docs/views-matrix.md` chưa có mục họ dot-2621 và
`docs/validation-audit-matrix.md` chưa có mục dot-2622 (scope
slice trước chỉ code+test) nên tử số X-02/X-22/X-23 ở đây tính
cả lock test, không chỉ docs.

## Tóm tắt mẫu số con

| Mục | Mẫu số con | Đã phủ (khóa tĩnh) | Còn lại đo được |
| --- | --- | ---: | ---: |
| X-02 view | 184 `.cshtml` | kiểm kê 184/184; field-audit nêu đích danh 184/184 (22/22 SHARED/DEAD/BLOCKED dot-2631) | 0 view chưa nêu; promote chờ parent xác nhận phạm vi + live-check |
| X-21 page/a11y | 68 page; 40 file tsx có input/select/textarea | ma trận trang 68/68; title 68/68; `th scope` 123/123; bảng có tên 26/26; file form có `aria-invalid` 17/40, triage 28/28 (5 sửa dot-2628 + 23 phân loại chỉ tìm kiếm/lọc/chọn) | live 68 page × 2 viewport = 136 lượt chưa đo trong repo; Shell aside (parent) |
| X-22 validation | 100 action ghi allowlist; 48 `*SubmitForm` | validator nối dispatch 100/100; strict allowlist cắt audit/identity 83/100, trong đó SubmitForm 48/48 | 17 action chưa bằng chứng strict (0 SubmitForm + 0 DeleteForm + 17 khác, phần slice1 review112; parent union 2 slice kia); rule từng field/FK live chưa đo hết |
| X-23 audit | 100 action ghi; 68 page cột audit | strict cắt audit client 83/100; cột audit đủ 4: 41/68 page, một phần 8/68, không cột trực tiếp 19/68, triage 31/31 (dot-2632); `auditShape` 39 schema | 17 action như X-22; ghi live đảo ngược từng entity chưa đo trong repo |
| X-22 validation | 100 action ghi allowlist; 48 `*SubmitForm` | validator nối dispatch 100/100; strict allowlist cắt audit/identity 85/100, trong đó SubmitForm 48/48 | 15 action chưa bằng chứng strict (0 SubmitForm + 3 DeleteForm + 12 khác); rule từng field/FK live chưa đo hết |
| X-23 audit | 100 action ghi; 68 page cột audit | strict cắt audit client 85/100; cột audit đủ 4: 41/68 page, một phần 8/68, không cột trực tiếp 19/68, triage 31/31 (dot-2632); `auditShape` 39 schema | 15 action như X-22; ghi live đảo ngược từng entity chưa đo trong repo |
| X-22 validation | 100 action ghi allowlist; 48 `*SubmitForm` | validator nối dispatch 100/100; strict allowlist cắt audit/identity 82/100, trong đó SubmitForm 48/48 | 18 action chưa bằng chứng strict (0 SubmitForm + 3 DeleteForm + 15 khác); rule từng field/FK live chưa đo hết |
| X-23 audit | 100 action ghi; 68 page cột audit | strict cắt audit client 82/100; cột audit đủ 4: 41/68 page, một phần 8/68, không cột trực tiếp 19/68, triage 31/31 (dot-2632); `auditShape` 39 schema | 18 action như X-22; ghi live đảo ngược từng entity chưa đo trong repo |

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
24 actionable đã đóng dot-2627 (giữ danh sách dưới
làm hàng đợi đã xử lý):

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

Quét tĩnh tại base: 68 page (`src/app/**/page.tsx`), 126 file
tsx; ma trận trang trong `docs/a11y-responsive-matrix.md` có
68/68 dòng route; `export const metadata` title riêng 68/68
page; `th` có `scope` 123/123 (dot-2627 thêm cột Mã phòng khám Consult); bảng có tên (caption hoặc
aria-label/aria-labelledby) 26/26; 13 lock test `*a11y*.test.ts`.

Mẫu số form riêng: 40 file tsx chứa `<input`/`<select`/
`<textarea`; trong đó 17/40 file có `aria-invalid` (lỗi inline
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
`aria-invalid`) — phân loại giữ nguyên, mẫu số con giữ 17/40,
khóa ở lock test dot-2632.

Chưa đo được trong repo: live desktop+mobile toàn trang là
68 page × 2 viewport = **136 lượt** kiểm (overflow/console/
title/screenshot sau login) — thư mục `shots/` cũ không dùng
làm tử số vì không đối chiếu được từng page/viewport tại
base; screen-reader thật và Shell aside region (parent, worker
không đụng `Shell.tsx`) cũng chưa có tử số trong repo.

Tiêu chí promote X-21: triage 28/28 đã đóng dot-2628 +
lock test; Shell aside region do parent đóng; web-checker
phủ live 136/136 lượt desktop+mobile sau login với 0 defect
mở (overflow/console/ảnh vỡ/title) + kiểm bàn phím/screen-
reader theo họ form; parent cập nhật ma trận. Thiếu live
toàn trang thì X-21 giữ PARTIAL dù tĩnh đã sạch.

## X-22 — Validation nghiệp vụ từng form

Quét: allowlist ghi `BASE_WRITE_ACTIONS` trong
`src/lib/base-actions.ts` = 100 action (99 `ack` + 1 `row`
xuất Excel), trong đó 48 action `*SubmitForm*`; mọi action
ghi đều được nêu tên trong `src/lib/base-bff.ts` và nằm trong
khối điều kiện gọi một `validate*` (quét khối `if` trước mỗi
lời gọi validator): **100/100** có validator nối dispatch
tầng một. Hỗ trợ đếm: 126 export `validate*` trong 78 file
`src/`, 43 file `src/lib/*submit*.ts`, 16 lock test
`src/`, 43 file `src/lib/*submit*.ts`, 17 lock test
`*validation-audit*.test.ts`, `required: true` 283 chỗ trong
`src/app` + `src/components` (236 + 47), `optionsAction` 79
chỗ và `dictCode` 33 chỗ trong `src/app` + `src/components`
(FK selector cần đối chiếu live từng config, số chỗ gọi
không phải số selector duy nhất đã verify).

Tầng strict (validator allowlist trường, cắt
audit/identity/top-level thừa, alias lệch fail-closed — bằng
chứng slice đã khóa): 8 file `src/lib/*-audit-submit.ts` phủ
9 action (7 SubmitForm: Duty/PharmacyWindow/ProductCrkfs/
ProductType/ProductUnit/SysGlobalConfig/Ward + 2 action
SysChargeItem_UpdateZt/SaveYbblValue) cộng 5 validator generic
đã khóa ReportManagement (5) + Consult (2) + AuthOrganize (6)
+ DeleteForm (11) + DeptUser (3) = 36/100, cộng dot-2629
review110 bulk họ danh mục `catalog-submit-strict` 18
SubmitForm (cách dùng/dạng bào chế/đơn vị/phân loại/phương
thức nhập xuất thuốc, dân tộc/quốc tịch, chứng hậu Đông y,
chẩn đoán/phẫu thuật, phòng/giường bệnh, loại từ điển, phân
loại phí thường/nông nghiệp/bệnh án/quan hệ loại, tần suất y
lệnh) = 54/100, cộng dot-2630 review111 bulk 21 SubmitForm
còn lại `core-submit-strict` (tổ chức/khoa/nhân viên/vai trò/
người dùng/menu/nút/ứng dụng/mục từ điển/đăng ký truy cập/
thuốc/nhà cung cấp/khoa dược + danh sách mở/loại kháng sinh/
nhóm thu phí lớn/hạng mục thu phí/ủy quyền thuốc/phục hồi
chức năng) = 75/100, cộng dot-2633 review112 slice1
`relation-delete-export-strict` 8 action (3 DeleteForm
`SysMedicineUsage_DeleteForm`/`SysMedicalOrderFrequency_DeleteForm`/
`RehabChargeItemComparison_DeleteForm` — DeleteForm strict
14/14, trong đó Frequency_Delete + `Department_UpdateDeptWard`
tier1 đã prune keepOnly từ trước, slice này chứng minh lại +
thống nhất alias; `Staff_UpdateStaffConsult`/
`Staff_UpdateStaffDuty`/`Staff_UpdateStaffWard`/
`Staff_OutpatientExport` vá rò prune/alias) = **83/100**
action ghi; riêng SubmitForm **48/48**. Còn **17 action**
chưa có bằng chứng strict (validator tầng một vẫn có; một
phần có thể đã cắt một phần trường — cần audit từng họ mới
kết luận, không khẳng định cả 17 đều rò audit; 17 này thuộc
2 slice còn lại review112, parent union khi merge):

- 17 action ghi khác: `Role_SubmitRoleUser`, `User_SubmitPersonalPassword`, `User_UpdateUserRole`, `User_SubmitUserStaff`, `User_SubmitUserYfbm`, `Project_InsertProjectMx`, `Project_UpdateProjectMx`, `Project_DeleteMl`, `Project_InsertMl`, `Project_UpdateMl`, `CommonLibrary_Sync`, `SysMedicineFormulation_SubmitUsage`, `SysMedicine_SubmitEmpowermentPharmacyDepartment`, `SysMedicine_SubmitKssForm`, `AntibioticType_DeleteData`, `ChargeCategory_UpdateZt`, `SysMedicineAuthorityRelation_UpdateAuthority`.

Tiêu chí promote X-22: 17/17 action còn lại đạt strict
chức năng) = 75/100, cộng dot-2634 review112 slice2
`relation-project-strict` 10 action quan hệ/dự án/mật khẩu cá
nhân (Role_SubmitRoleUser, User_SubmitPersonalPassword chỉ
{newpwd} của chính mình, User_UpdateUserRole,
User_SubmitUserStaff, User_SubmitUserYfbm,
Project_InsertProjectMx, Project_UpdateProjectMx,
Project_DeleteMl, Project_InsertMl, Project_UpdateMl) =
**85/100** action ghi; riêng SubmitForm **48/48**. Còn
**15 action** chưa có bằng chứng strict (validator tầng một
vẫn có; một phần có thể đã cắt một phần trường — cần audit
từng họ mới kết luận, không khẳng định cả 15 đều rò audit):

- 3 DeleteForm: `SysMedicineUsage_DeleteForm`, `SysMedicalOrderFrequency_DeleteForm`, `RehabChargeItemComparison_DeleteForm` (DeleteForm strict hiện 11/14).
- 12 action ghi khác: `Department_UpdateDeptWard`, `Staff_UpdateStaffConsult`, `Staff_UpdateStaffDuty`, `Staff_UpdateStaffWard`, `Staff_OutpatientExport`, `CommonLibrary_Sync`, `SysMedicineFormulation_SubmitUsage`, `SysMedicine_SubmitEmpowermentPharmacyDepartment`, `SysMedicine_SubmitKssForm`, `AntibioticType_DeleteData`, `ChargeCategory_UpdateZt`, `SysMedicineAuthorityRelation_UpdateAuthority`.

Tiêu chí promote X-22: 15/15 action còn lại đạt strict
chức năng) = 75/100, cộng dot-2635 review112 slice3
`pharmacy-write-strict` 7 action họ thuốc/ủy quyền
(CommonLibrary_Sync/SysMedicineFormulation_SubmitUsage/
SysMedicine_SubmitEmpowermentPharmacyDepartment/
SysMedicine_SubmitKssForm/AntibioticType_DeleteData/
ChargeCategory_UpdateZt/
SysMedicineAuthorityRelation_UpdateAuthority; 4 action đã
strict ở tier1 khóa lại + đóng alias khóa rỗng, 3 action rò
field lạ/alias lệch sửa fail-closed) = **82/100** action ghi;
riêng SubmitForm **48/48**. Còn **18 action** chưa có bằng
chứng strict (validator tầng một vẫn có; một phần có thể đã
cắt một phần trường — cần audit từng họ mới kết luận, không
khẳng định cả 18 đều rò audit):

- 3 DeleteForm: `SysMedicineUsage_DeleteForm`, `SysMedicalOrderFrequency_DeleteForm`, `RehabChargeItemComparison_DeleteForm` (DeleteForm strict hiện 11/14).
- 15 action ghi khác: `Department_UpdateDeptWard`, `Staff_UpdateStaffConsult`, `Staff_UpdateStaffDuty`, `Staff_UpdateStaffWard`, `Staff_OutpatientExport`, `Role_SubmitRoleUser`, `User_SubmitPersonalPassword`, `User_UpdateUserRole`, `User_SubmitUserStaff`, `User_SubmitUserYfbm`, `Project_InsertProjectMx`, `Project_UpdateProjectMx`, `Project_DeleteMl`, `Project_InsertMl`, `Project_UpdateMl`.

Tiêu chí promote X-22: 18/18 action còn lại đạt strict
allowlist + lock test FAIL-on-base/PASS, hoặc parent chấp
nhận bằng chứng tương đương ghi từng action; rule required/độ
dài/định dạng của 48/48 form SubmitForm đối chiếu `.cshtml`
gốc (gắn với hàng đợi X-02); FK `optionsAction`/`dictCode`
được web-checker kiểm live từng selector họ form; probe
invalid-only từng họ trên web thật desktop+mobile trả 400
trước upstream, 0 POST ghi DB. Thiếu một điều trên thì X-22
giữ PARTIAL.

## X-23 — Audit CreatorCode/LastModifierCode/CreateTime/LastModifyTime

Cùng mẫu số action ghi với X-22: strict cắt audit/identity
client khai **83/100**, SubmitForm **48/48**, còn **17 action** (0 SubmitForm + 0 DeleteForm + 17 khác, phần slice1 review112 dot-2633; parent union 2 slice kia). Hiển thị audit: 184 cấu hình cột audit (CreateTime 49, LastModifyTime 48, CreatorCode 44, LastModifierCode 43; khóa dot-2626 + dot-2632). Triage dot-2632 đối chiếu lưới gốc 31/31 page chưa đủ 4 cột theo đếm cũ: page đủ 4 cột **41/68**, một phần **8/68**, không cột trực tiếp **19/68**, 0 chưa phân loại. Schema đọc: `...auditShape` spread 39 chỗ trong
client khai **85/100**, SubmitForm **48/48**, còn **15 action** (0 SubmitForm + 3 DeleteForm + 12 khác). Hiển thị audit: 184 cấu hình cột audit (CreateTime 49, LastModifyTime 48, CreatorCode 44, LastModifierCode 43; khóa dot-2626 + dot-2632). Triage dot-2632 đối chiếu lưới gốc 31/31 page chưa đủ 4 cột theo đếm cũ: page đủ 4 cột **41/68**, một phần **8/68**, không cột trực tiếp **19/68**, 0 chưa phân loại. Schema đọc: `...auditShape` spread 39 chỗ trong
client khai **82/100**, SubmitForm **48/48**, còn **18 action** (0 SubmitForm + 3 DeleteForm + 15 khác). Hiển thị audit: 184 cấu hình cột audit (CreateTime 49, LastModifyTime 48, CreatorCode 44, LastModifierCode 43; khóa dot-2626 + dot-2632). Triage dot-2632 đối chiếu lưới gốc 31/31 page chưa đủ 4 cột theo đếm cũ: page đủ 4 cột **41/68**, một phần **8/68**, không cột trực tiếp **19/68**, 0 chưa phân loại. Schema đọc: `...auditShape` spread 39 chỗ trong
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

Chưa đo được trong repo: ghi live đảo ngược từng entity
(48 SubmitForm) chứng minh server đóng
CreatorCode/LastModifierCode/CreateTime/LastModifyTime từ
identity phiên và bỏ qua audit client khai — web-check hiện
cấm ghi nên tử số này không khai từ quét code.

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

## Hàng đợi đo được cho các vòng sau

- X-02 slice views-fields: đã đóng 184/184 nêu đích danh
  (24 actionable dot-2627 + 22 SHARED/DEAD/BLOCKED
  dot-2631); còn lại là parent xác nhận phạm vi + live-check
  web-checker, không còn hàng đợi view chưa nêu.
- X-21 slice a11y: triage 28 file đã đóng dot-2628 (5 sửa
  failField + 23 phân loại chỉ tìm kiếm/lọc/chọn, 17/40),
  verify lại 23/23 dot-2632 không form validate gắn ô sót;
  Shell aside thuộc parent; live 136 lượt thuộc web-checker.
- X-23 slice audit-display: triage 31/31 đã đóng dot-2632
  (41 đủ/8 một phần/19 không); còn strict + ghi live đảo
  ngược ở hàng đợi validation-audit dưới đây.
- X-22/X-23 slice validation-audit: SubmitForm strict đã
  48/48 (dot-2630); dot-2633 review112 slice1 đóng 8 action
  DeleteForm/DeptWard/Staff relation/Export (strict 83/100),
  còn 17 action ghi khác thuộc 2 slice còn lại review112;
  mỗi họ đóng xong tử số strict tăng đúng số action của họ
  và lock test dot-2626 phải cập nhật số đếm.
  48/48 (dot-2630), quan hệ/dự án/mật khẩu strict 10
  action (dot-2634, 85/100); còn 3 DeleteForm và 12 action ghi khác
  48/48 (dot-2630), họ thuốc/ủy quyền 7 action dot-2635
  (82/100 riêng slice3); còn 3 DeleteForm và 15 action ghi khác
  theo từng họ; mỗi họ đóng xong tử số strict tăng đúng số
  action của họ và lock test dot-2626 phải cập nhật số đếm.

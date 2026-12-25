# Mẫu số con đo được X-02/X-21/X-22/X-23 — web-base-hosp (review109, dot-2626; X-02 cập nhật review110 dot-2627 + review111 dot-2631)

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
| X-22 validation | 100 action ghi allowlist; 48 `*SubmitForm` | validator nối dispatch 100/100; strict allowlist cắt audit/identity 54/100, trong đó SubmitForm 27/48 | 46 action chưa bằng chứng strict (21 SubmitForm + 3 DeleteForm + 22 khác); rule từng field/FK live chưa đo hết |
| X-23 audit | 100 action ghi; 68 page cột audit | strict cắt audit client 54/100; cột audit đủ 4: 37/68 page, một phần 6/68, không cột trực tiếp 25/68; `auditShape` 39 schema | 46 action như X-22; 31 page chưa đủ 4 cột cần đối chiếu lưới gốc; ghi live đảo ngược từng entity chưa đo trong repo |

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
tầng một. Hỗ trợ đếm: 124 export `validate*` trong 76 file
`src/`, 42 file `src/lib/*submit*.ts`, 15 lock test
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
lệnh) = **54/100** action ghi; riêng SubmitForm **27/48**.
Còn **46 action** chưa có bằng chứng strict (validator tầng
một vẫn có; một phần có thể đã cắt một phần trường — cần audit
từng họ mới kết luận, không khẳng định cả 46 đều rò audit):

- 21 SubmitForm: `Organize_SubmitForm`, `Department_SubmitForm`, `Staff_SubmitForm`, `Role_SubmitForm`, `User_SubmitForm`, `Module_SubmitForm`, `ModuleButton_SubmitForm`, `Application_SubmitForm`, `ItemsData_SubmitForm`, `Registor_SubmitForm`, `SysMedicine_SubmitForm`, `MedicineSupplier_SubmitForm`, `PharmacyDepartment_OpenMedicineSubmitForm`, `PharmacyDepartment_SubmitForm`, `AntibioticType_SubmitForm_AntibioticType`, `ChargeCategory_SubmitForm`, `SysChargeItem_SubmitForm`, `SysMedicineAuthority_SubmitForm`, `RehabChargeClassification_SubmitForm`, `RehabChargeItem_SubmitForm`, `RehabChargeItemComparison_SubmitForm`.
- 3 DeleteForm: `SysMedicineUsage_DeleteForm`, `SysMedicalOrderFrequency_DeleteForm`, `RehabChargeItemComparison_DeleteForm` (DeleteForm strict hiện 11/14).
- 22 action ghi khác: `Department_UpdateDeptWard`, `Staff_UpdateStaffConsult`, `Staff_UpdateStaffDuty`, `Staff_UpdateStaffWard`, `Staff_OutpatientExport`, `Role_SubmitRoleUser`, `User_SubmitPersonalPassword`, `User_UpdateUserRole`, `User_SubmitUserStaff`, `User_SubmitUserYfbm`, `Project_InsertProjectMx`, `Project_UpdateProjectMx`, `Project_DeleteMl`, `Project_InsertMl`, `Project_UpdateMl`, `CommonLibrary_Sync`, `SysMedicineFormulation_SubmitUsage`, `SysMedicine_SubmitEmpowermentPharmacyDepartment`, `SysMedicine_SubmitKssForm`, `AntibioticType_DeleteData`, `ChargeCategory_UpdateZt`, `SysMedicineAuthorityRelation_UpdateAuthority`.

Tiêu chí promote X-22: 46/46 action còn lại đạt strict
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
client khai **54/100**, SubmitForm **27/48**, còn **46 action**
(21 SubmitForm + 3 DeleteForm + 22 khác, danh sách ở mục
X-22) chưa bằng chứng strict. Hiển thị audit: 180 cấu hình
cột audit trong page config (CreateTime 48, LastModifyTime
47, CreatorCode 43, LastModifierCode 42; quét lại tại base
này, khóa ở lock test dot-2626), page đủ 4
cột audit **37/68**, một phần **6/68**, không cột audit trực
tiếp **25/68** — 31 page chưa đủ 4 cột cần đối chiếu cột lưới
gốc từng page (một phần đúng gốc không có đủ cột, không tự
thêm cột). Schema đọc: `...auditShape` spread 39 chỗ trong
`src/lib/base-api.ts`.

Chưa đo được trong repo: ghi live đảo ngược từng entity
(48 SubmitForm) chứng minh server đóng
CreatorCode/LastModifierCode/CreateTime/LastModifyTime từ
identity phiên và bỏ qua audit client khai — web-check hiện
cấm ghi nên tử số này không khai từ quét code.

Tiêu chí promote X-23: strict 100/100 action ghi như X-22;
31/31 page chưa đủ 4 cột được phân loại đối chiếu lưới gốc
(thêm cột thiếu thật hoặc ghi lý do đúng gốc); probe ghi đảo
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
  failField + 23 phân loại chỉ tìm kiếm/lọc/chọn, 17/40);
  Shell aside thuộc parent; live 136 lượt thuộc web-checker.
- X-22/X-23 slice validation-audit: 21 SubmitForm chưa strict
  theo từng họ (như các vòng trước), kèm 3 DeleteForm và 22
  action ghi khác; mỗi họ đóng xong tử số strict tăng đúng số
  action của họ và lock test dot-2626 phải cập nhật số đếm.

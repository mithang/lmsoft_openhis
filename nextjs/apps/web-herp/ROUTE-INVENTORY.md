# ROUTE INVENTORY — Herp / Vật tư & Kho (Next.js đợt 3, phạm vi hạn chế)

- **Ngày lập:** 2026-12-11
- **Nguồn đối chiếu:** `~/workspace/openhis-core/Newtouch.HIS.Herp` — web Herp
  (`Newtouch.Herp.Web`, port .NET 5236 — **đang SHED, chỉ đọc**),
  Herp.API (`Newtouch.Herp.API`, port 5336 — **đang SHED, chỉ đọc**),
  BaseAPI (`HIS.BaseAPI`, port 7001),
  `Newtouch.Herp.Web/appsettings.json` (`AppId: Herp`, `AppName: Herp Vật tư`,
  `Top_OrganizeId: 6d5752a7-234a-403e-aa1c-df8b45d3469f`,
  `Is_CheckChkCode: false`, `LoginFailedTimesLimit_Count: 3`,
  `EnableMultipleLoginLimit: true`, `MultipleLoginLimit_Count: 10`,
  `MainDB: UnionDb`, `HerpDb: NewtouchHIS_herp`, `BaseDb: NewtouchHIS_Base`).
- **Số liệu đo thật từ repo (sửa plan §2):** plan ghi “35 controllers, 115 views”
  cho `Newtouch.Herp.Web`. Đếm thật:
  - **35 controllers ✓** (30 area + 5 root: ClientsData, Error, Home, Login, Report;
    `ControllerBase.cs` không tính vì không phải `*Controller.cs`) — khớp plan về số lượng.
  - **116 file `.cshtml` — plan ghi 115 là sai**: 98 file trang (83 `Areas/*` + 5
    `Views/Home` + 1 `Views/Login` + 2 `Views/Report` + 7 file trang còn lại ở
    `Areas/*/Views` — chi tiết: 94 `Areas/` + 22 `Views/`) + 18 partial/layout/cấu hình
    (file `_*.cshtml`, `Shared/*`, `_ViewImports/_ViewStart`).
  - **333 action** public routable (đếm bằng regex `public [override|new|virtual|async]
    (Task<)?(IActionResult|JsonResult|ActionResult)`, sau khi loại comment; gồm cả
    action kế thừa `Index`/`Form` từ `ControllerBase` mà regex không bắt được ở
    controller con — đã cộng tay 5 action kế thừa đó vào SHELL, xem §1).
  - **2 controller Herp.API** (`Auth`, `Default` scaffold) — xem §4.
- **Nguyên tắc:** không bịa route. Route nào chưa có dữ liệu thật thì ghi rõ
  trạng thái chặn + điều kiện mở khóa, không mock số liệu, không trang trống.

## 0. Trạng thái dùng chung

| Ký hiệu | Nghĩa | Điều kiện mở khóa |
|---|---|---|
| DONE | Làm được thật, đã verify live qua BFF → BaseAPI .NET | — |
| SHELL | UI shell Next.js đã có (đủ loading/empty/error/success, không nút giả); dữ liệu thật chưa về được | Theo từng dòng dưới |
| BLOCKED-JWT | Dữ liệu cần JWT BaseAPI hoặc token AuthCenter; BFF không tự mint JWT, không đoán credential | User quyết “internal-client credential source” (chờ từ 2026-10-27) + chạy lại AuthCenter 8015/8016 |
| BLOCKED-NO-API | Dữ liệu nằm ở DB `NewtouchHIS_herp` / `NewtouchHIS_Base` qua domain service/repo của Herp Web .NET 5236, không có endpoint API nào cho BFF gọi | Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint vào Herp.API 5336 |
| HARD-BAN | Bản .NET gốc cũng không làm được / cấm làm | Không mở |

**Phân loại tổng (333 action): DONE 7, SHELL 62, BLOCKED-JWT 0, BLOCKED-NO-API 259, HARD-BAN 5.** (dot-93: UALogin DONE, xem Lưu ý 3)
Cách đếm SHELL: 57 action tự viết có `return View(...)` (trừ 6 action DONE/HARD-BAN trong số đó:
Test/Index, Report×2, Error/HttpError, Home/About, Home/Index) + 5 action `Index`/`Form` kế thừa
từ `ControllerBase` (Purchase Index/Form, ProductCrkfs Index, ProductType Index, ProductUnit Index).
Home/Default tính 1 lần trong SHELL (dashboard Next) dù `Default()` trả View — số KPI của nó
(GetPsiByKf/GetRkCountByLx/GetPendingCount) là số thật từ DmnService, không phải số demo cứng,
nhưng BFF không gọi được nên dashboard chỉ hiển thị khung + BLOCKED-NO-API.
Home: DONE 2 (Index, About) + SHELL 3 (Default, UserOrgChoose, KfChange) + NO-API 8, tổng 13.

**Đã verify live ở Phase 0 + P1/P2/đợt 2 (cùng đường BaseAPI):**
`POST /api/login/CheckPwd` → 200, `code 10000`, `userId b245a633-1976-4dae-9153-58afed9d2b70`,
`account 000000`; sai mật khẩu → `code 40004` “Mật khẩu không đúng, vui lòng nhập lại”.
`GetMediUsageList` / `GetDrugFormulationUsageList` (AllowAnonymous) dùng được.
`GetMenuList`, `GetUserInfo`, `OrgList`, `GetsysDepartList`, `GetSysUserPage` không JWT → 401 “Xác thực token thất bại”.
**AppId BFF của portal này là `Herp`** (đọc trong `Newtouch.Herp.Web/appsettings.json`,
`BusinessConfig.AppId`) — CheckPwd với AppId=`Herp` chưa từng verify trước vòng này, sẽ verify ở E2E vòng này (login đúng 1 lần).

**Lưu ý:** Herp không có luồng nghiệp vụ nào dùng tới `GetMediUsageList` /
`GetDrugFormulationUsageList`. Hai endpoint này chỉ dùng ở dashboard làm
**dữ liệu tham chiếu thật** chứng minh BFF → BaseAPI còn sống (theo mẫu
web-sample / web-mrqc / web-sso), ghi rõ nhãn — không phải số liệu kho.

**Lưu ý 2 — dữ liệu kho đọc ở đâu:** toàn bộ controller nghiệp vụ Herp
(`Purchase`, `Storage`, `PurchasingPlan`, `PurchasingOrder`, `Product*`, `Supplier`,
`Warehouse`, `ProfitAndLoss`, `StockInventory`, `StockCarryOver`, `PSIStatistics`,
`PriceAdjustment`, `Licence`, `ReturnedMaterials`, `ApplyBill`, `OutOrInStorageBill`,
`DeliveryQuery`) đọc trực tiếp qua domain service / repository SqlSugar của Herp Web
(vd `PurchaseDmnService`, `StorageManageDmnService`, `ProductDmnService`, `WzProductRepo`,
`KfKcxxRepo`, `GysSupplierRepo`…) vào DB `NewtouchHIS_herp` (`HerpDb`) và một phần
`NewtouchHIS_Base` (`BaseDb`, vd `wz_crkfs`, `Sys_Organize`). Không controller nào trong
số đó gọi BaseAPI hay Herp.API. Vì vậy dữ liệu kho là **BLOCKED-NO-API**, không phải
BLOCKED-JWT — kể cả khi có JWT BaseAPI thì BFF vẫn không có đường nào lấy được tồn kho.
Herp.API 5336 cũng không cứu được: chỉ có `Auth/GetToken` (+ `GetTokenbyProxy`) và
`Default/Query` scaffold (xem §4) — không có endpoint nghiệp vụ kho nào.

**Lưu ý 3 — UALogin:** Herp có action `Login/UALogin` thật (đọc `OperatorModel` từ Redis
theo `access_token` rồi đổi phiên, giống HOSP/MRMS/OR — `LoginController.cs:91`, NX16-001:
`RedisHelper.GetString(access_token)`, từ chối `SIDELINED`, kiểm tra UserId/UserCode).
Ghi chú cũ "nhận phiên SSO về Next.js vẫn BLOCKED-JWT (cần `GetUserInfo` + JWT)" là
**sai** — đã đính chính ở dot-93: portal Next.js NHẬN phiên SSO qua BFF
`GET /api/auth/sso-adopt?next=...` (đọc Redis `OHIS:<token>` theo đúng hợp đồng UA +
mẫu HOSP NX2-002, theo mẫu dot-84 + fix deep link dot-91: middleware rewrite kèm
header `x-adopt-next`). Portal vẫn đăng nhập được bằng form riêng qua BFF CheckPwd.

**Lưu ý 4 — đổi mật khẩu:** Herp **không có action đổi mật khẩu nào**
(grep `RevisePassword` trong `Newtouch.HIS.Herp/` = 0 kết quả). Không port form
đổi mật khẩu, không bịa đường đổi mật khẩu.

**Lưu ý 5 — K27-D1 (LOOP-1000, deferred, data decision):** giá trị kho tiếng Trung
trong Base DB (`wz_crkfs`, 7 giá trị — ProductCrkfs cjk=22) chưa dịch; không tự dịch
bừa, không hiển thị giá trị đó trong portal mới. Trang `/vat-tu/phuong-thuc` ghi rõ.

**Lưu ý 6 — K38-D2 (LOOP-1000):** `/SystemManage/SystemManage/Notice` trả http=-1 vì
`Notice(...)` là private method — view `Notice.cshtml` là orphan view (không có action
public nào trả về trực tiếp). Trang `/he-thong` ghi đúng trạng thái này.

**Lưu ý 7 — K16-01 (LOOP-1000, deferred):** route `/ProductUnit` từng cho kết quả không
ổn định theo từng carrier process; URL sai `/ProdUnit` không có action. Portal mới dùng
route `/vat-tu/don-vi` (không phụ thuộc routing .NET) nên không bị ảnh hưởng.

## 1. Route inventory theo controller

Cột “Trạng thái” tóm tắt phân loại của controller; cột “Action” liệt kê đủ tên action
(theo thứ tự xuất hiện trong file) để đối chiếu.

### ApplyBill — area `BillManage` (5 action) → Next `/chung-tu`
- **Trạng thái:** SHELL 1 (Query → /chung-tu) + NO-API 4
- **Action:** `Query`, `ApplyBillInfoQuery`, `ApplyBillInfoQueryV2`, `ApplyBillDetailBySldhQuery`, `ApplyBillDetailQuery`

### OutOrInStorageBill — area `BillManage` (12 action) → Next `/chung-tu`
- **Trạng thái:** SHELL 3 (Approval/Query/MyTemporaryCrkdj → /chung-tu/duyet, /chung-tu, /chung-tu/tam-luu) + NO-API 9
- **Action:** `Approval`, `SubmitReceiptApproval`, `UpdateFph`, `BackToTemporary`, `Query`, `SelectReceiptMainInfo`, `SelectReceipDetailInfo`, `QueryCommonAuditState`, `QueryCrkmxByDeliveryNo`, `MyTemporaryCrkdj`, `DeleteTemporaryCrkdj`, `QueryTemporaryCrkmx`

### PurchasingOrder — area `BillManage` (15 action) → Next `/mua-hang/don-hang`
- **Trạng thái:** SHELL 5 (Generating/Audit/PurchaseOrderQuery/PurchaseView/PurchaseDetailView → /mua-hang/don-hang) + NO-API 10
- **Action:** `GeneratingPurchaseOrder`, `SubmitGeneratingPurchaseOrder`, `PurchaseOrderQuery`, `PurchasingOrderInfoQuery`, `CgOrderDetailGroupByCgdhQuery`, `CgOrderDetailNoCgdhQuery`, `TempPurchasingOrderInfoQuery`, `AuditPurchaseOrder`, `SubmitAuditPurchasingOrder`, `PurchaseView`, `PurchaseDetailView`, `SelectCgOrderView`, `SelectCgOrderDetail`, `SelectCgOrderDetailImport`, `UpdateFph`

### PurchasingPlan — area `BillManage` (16 action) → Next `/mua-hang/ke-hoach`
- **Trạng thái:** SHELL 4 (Fill/Audit/PurchasingPlanQuery/PurchasingPlan → /mua-hang/ke-hoach) + NO-API 12
- **Action:** `FillPurchasingPlan`, `GetNewPurchasingPlanBillNo`, `SubmitFillPurchasingPlan`, `CheckIsTemporaryBill`, `AuditPurchasingPlan`, `SubmitAuditPurchasingPlan`, `PurchasingPlanQuery`, `GetPurchasingPlanInfo`, `GetAdoptPurchasingPlanInfo`, `GetAuditPurchasingPlanInfo`, `GetPurchasingPlanDetail`, `GetWaitingPurchasePlanDetail`, `GetAdoptWaitingPurchasePlanInfo`, `CancelPurchasingPlan`, `SubmitPurchasingPlan`, `PurchasingPlan`

### Test — area `BillManage` (1 action) → Next `—`
- **Trạng thái:** HARD-BAN 1 (view stub 1 dòng, không nghiệp vụ)
- **Action:** `Index`

### DeliveryQuery — area `DeliveryManage` (3 action) → Next `/chung-tu`
- **Trạng thái:** SHELL 1 (Index kế thừa → /chung-tu) + NO-API 2
- **Action:** `Index`, `InStorageDeliveryQuery`, `OutStorageDeliveryQuery`

### Department — area `DepartmentManage` (4 action) → Next `/he-thong`
- **Trạng thái:** SHELL 2 (Index/Form → /he-thong, danh mục khoa) + NO-API 2
- **Action:** `Index`, `Form`, `DepartmentQuery`, `CurrentUserDepartmentQuery`

### Licence — area `LicenceManage` (21 action) → Next `/nha-cung-cap/giay-phep`
- **Trạng thái:** SHELL 5 (Form/LicenceType/LicenceTypeForm/LicenceBelonged/LicenceBelongedForm → /nha-cung-cap/giay-phep) + NO-API 16
- **Action:** `Form`, `GetLicenceGridJson`, `DeleteLicForm`, `GetLicenceFormJson`, `SubmitLicenceForm`, `GetFileUrl`, `LicenceType`, `LicenceTypeForm`, `GetLicenceTypeGridJson`, `DeleteLicenceType`, `GetLicenceTypeFormJson`, `SubmitLicenceTypeForm`, `GetlicenceType`, `LicenceBelonged`, `LicenceBelongedForm`, `GetLicenceBelongedGridJson`, `DeleteLicenceBelonged`, `GetLicenceBelongedFormJson`, `GetLicenceBelongedForSelect`, `SubmitLicenceBelongedForm`, `Getbelonged`

### PriceAdjustment — area `ProductManage` (11 action) → Next `/dieu-chinh-gia`
- **Trạng thái:** SHELL 4 (Request/Approval/History/ProfitAndLossQuery → /dieu-chinh-gia) + NO-API 7
- **Action:** `PriceAdjustmentRequest`, `PriceAdjustmentApproval`, `PriceAdjustmentHistory`, `PriceAdjustmentProfitAndLossQuery`, `SubmitPriceAdjustmentRequest`, `SelectAdjustPriceApprovalList`, `AdjustPriceApproval`, `AdjustPriceExecute`, `SelectAdjustPriceHistoryList`, `GetPriceAdjustmentProfitLoss`, `GetCurrentUserKfList`

### Product — area `ProductManage` (13 action) → Next `/vat-tu`
- **Trạng thái:** SHELL 1 (Form; Index kế thừa → /vat-tu) + NO-API 12
- **Action:** `Form`, `GetProductGridJson`, `DeleteForm`, `GetFormJson`, `GetProductUnitGridJson`, `DeleteProductUnit`, `SubmitUnit`, `SubmitForm`, `GetProductCode`, `CheckProductCode`, `GetProductbyType`, `ProductDetailQuery`, `ProductUnitsQuery`

### ProductCrkfs — area `ProductManage` (4 action) → Next `/vat-tu/phuong-thuc`
- **Trạng thái:** SHELL 1 (Index kế thừa → /vat-tu/phuong-thuc) + NO-API 3 — K27-D1: wz_crkfs còn tiếng Trung trong Base DB
- **Action:** `GetCrkfsGridJson`, `DeleteForm`, `GetFormJson`, `SubmitForm`

### ProductSfxm — area `ProductManage` (8 action) → Next `/vat-tu/chi-phi`
- **Trạng thái:** SHELL 2 (Index/Form → /vat-tu/chi-phi) + NO-API 6
- **Action:** `Index`, `Form`, `GetProductSfxmGridJson`, `GetProductSfxmFormJson`, `GetAllSfdl`, `GetSfmxBySfdl`, `SubmitForm`, `DeleteForm`

### ProductType — area `ProductManage` (5 action) → Next `/vat-tu/loai`
- **Trạng thái:** SHELL 1 (Index kế thừa → /vat-tu/loai) + NO-API 4
- **Action:** `GetTypeGridJson`, `DeleteForm`, `GetFormJson`, `SubmitForm`, `GetPatientTreeSelectJson`

### ProductUnit — area `ProductManage` (5 action) → Next `/vat-tu/don-vi`
- **Trạng thái:** SHELL 1 (Index kế thừa → /vat-tu/don-vi) + NO-API 4
- **Action:** `GetUnitGridJson`, `GetProductUnitSelectJson`, `DeleteForm`, `GetFormJson`, `SubmitForm`

### Purchase — area `PurchaseManage` (56 action) → Next `/mua-hang`
- **Trạng thái:** SHELL 22 (Index/Form/PurchaseView/Bill/Delivery/ReIndex/ReForm/BillForm/DeliveryForm/BillPay/BillPayForm/LocationIndex/LocationForm/QueryYY151–164 → /mua-hang + 6 trang con) + NO-API 32 + HARD-BAN 2 (PurchaseUploadWriteTest, PurchaseUploadSureTest — hook kiểm thử upload)
- **Action:** `Index`, `Form`, `PurchaseView`, `Bill`, `Delivery`, `ReIndex`, `ReForm`, `BillForm`, `DeliveryForm`, `BillPay`, `BillPayForm`, `LocationIndex`, `LocationForm`, `QueryYY151`, `QueryYY154`, `QueryYY157`, `QueryYY152`, `QueryYY159`, `QueryYY160`, `QueryYY161`, `QueryYY162`, `QueryYY164`, `GetPurchaseGridJson`, `QueryPurchasebyId`, `QueryPurchaseDetailbyId`, `PurchaseDelete`, `PurchaseStateUpdate`, `PurchaseUpload`, `PurchaseUploadWriteTest`, `PurchaseUploadSureTest`, `SubmitPurchase`, `SubmitAndUploadPurchase`, `GetBillGridJson`, `BillAccept`, `GetDeliveryGridJson`, `DeliveryAccept`, `QueryPurchaseStorebyId`, `GetBillPayGridJson`, `BillPayAccept`, `QueryLocation`, `GetLocationGridJson`, `QueryLocationbyId`, `SubmitLocation`, `LocationUpload`, `LocationDelete`, `GetGridJsonYY154`, `GetGridJsonYY155`, `GetGridJsonYY151`, `GetGridJsonYY152`, `GetGridJsonYY157`, `GetGridJsonYY158`, `GetGridJsonYY159`, `GetGridJsonYY160`, `GetGridJsonYY161`, `GetGridJsonYY162`, `GetGridJsonYY164`

### ReturnedMaterials — area `PurchaseManage` (8 action) → Next `/mua-hang/tra-hang`
- **Trạng thái:** SHELL 0 (không có view riêng; dùng chung form Purchase) + NO-API 8 → /mua-hang/tra-hang
- **Action:** `SubmitPurchase`, `SubmitAndUploadPurchase`, `GetPurchaseGridJson`, `QueryPurchaseReturnbyId`, `QueryPurchaseReturnDetailbyId`, `PurchaseReturnDelete`, `PurchaseStateUpdate`, `PurchaseUpload`

### PSIStatistics — area `StorageManage` (2 action) → Next `/kho/thong-ke`
- **Trạng thái:** SHELL 1 (Index → /kho/thong-ke) + NO-API 1
- **Action:** `Index`, `PSIStatisticsInfoList`

### ProfitAndLoss — area `StorageManage` (12 action) → Next `/lai-lo`
- **Trạng thái:** SHELL 3 (Syyy/SyyyForm/QueryProfitAndLoss → /lai-lo) + NO-API 9
- **Action:** `Syyy`, `GetSyyyGridJson`, `SyyyForm`, `DeleteSyyyForm`, `GetSyyyFormJson`, `SubmitSyyyForm`, `GetLossProfitReasonListByType`, `QueryProfitAndLoss`, `SelectLossAndProditInfoList`, `GenerateDjh`, `GetZRRList`, `LossAndProfitSubmit`

### StockCarryOver — area `StorageManage` (6 action) → Next `/kho/ket-chuyen`
- **Trạng thái:** SHELL 1 (Index → /kho/ket-chuyen) + NO-API 5
- **Action:** `Index`, `GetlsjzDateTime`, `GetJzJssjDateTime`, `QueryLastCarryTime`, `SelectCarryOverDetail`, `CarryOverProduct`

### StockInventory — area `StorageManage` (9 action) → Next `/kho/kiem-ke`
- **Trạng thái:** SHELL 2 (InventoryAction/InventoryQuery; Index kế thừa → /kho/kiem-ke) + NO-API 7
- **Action:** `InventoryAction`, `InventoryQuery`, `GetPdsj`, `StartInventory`, `QueryInventoryInfoList`, `QueryInventoryInfoListNoPc`, `SaveInventory`, `CancelInventory`, `EndInventory`

### Storage — area `StorageManage` (44 action) → Next `/kho/ton-kho`
- **Trạng thái:** SHELL 14 (WarehouseStorageQuery/ExpiredStorageQuery/InStorage/InStorageInlineEdit/OutStorage/OutStorageInlineEdit/DirectDelivery/DirectDeliveryInlineEdit/DeliveryOfReturn/DeliveryOfReturnInlineEdit/DeliveryToDepartment/DeliveryToDepartmentInlineEdit/DepartmentApply/ApplyOutStock → 7 trang /kho/*) + NO-API 30
- **Action:** `DepartmentStockListQuery`, `StockQueryByWarehouse`, `ProductJurisdiction`, `DepartmentStockListQueryByPage`, `QueryStockListByGys`, `WarehouseStorageQuery`, `GetWarehouseStorage`, `GetWarehouseStorageDetail`, `UpdateKcxxZt`, `ProductBatchQuery`, `GetSupplierList`, `ExpiredStorageQuery`, `GetExpiredStorageDetail`, `InStorage`, `InStorageInlineEdit`, `GenerateRkdh`, `GetStorageIOMode`, `SaveInStorageInfo`, `TemporaryStorageInStorageInfo`, `OutStorage`, `OutStorageInlineEdit`, `GetNewCkdh`, `GetFphAndGys`, `SaveOutStorageInfo`, `DirectDelivery`, `DirectDeliveryInlineEdit`, `GetNewZjckdh`, `GetBrothersOrChildren`, `SaveDirectDelivery`, `DeliveryOfReturn`, `DeliveryOfReturnInlineEdit`, `GetNewNbthdh`, `SaveDeliveryOfReturn`, `GetParentOrBrothers`, `DeliveryToDepartment`, `DeliveryToDepartmentInlineEdit`, `GetNewCkzksdh`, `GetDeptByKf`, `SaveDeliveryToDepartment`, `DepartmentApply`, `GetNewKsSldh`, `SubmitDepartmentApply`, `ApplyOutStock`, `SubmitApplyOutStock`

### Supplier — area `SupplierManage` (10 action) → Next `/nha-cung-cap`
- **Trạng thái:** SHELL 1 (Index kế thừa → /nha-cung-cap) + NO-API 9
- **Action:** `GetSupplierGridJson`, `GetSupplierSelectJson`, `DeleteForm`, `GetFormJson`, `GetSupplierContactsGridJson`, `SubmitForm`, `SubmitContacts`, `DeleteContacts`, `GetProducers`, `GetSuppliers`

### SysConfig — area `SystemManage` (4 action) → Next `/he-thong`
- **Trạng thái:** SHELL 0 — 4 action đều redirect về SystemManage/SysConfig (Notice) → /he-thong
- **Action:** `Index`, `Form`, `TemplateIndex`, `TemplateForm`

### SysLog — area `SystemManage` (1 action) → Next `/he-thong`
- **Trạng thái:** SHELL 0 — redirect về SystemManage/SysLog (Notice) → /he-thong
- **Action:** `Index`

### SysModule — area `SystemManage` (3 action) → Next `/he-thong`
- **Trạng thái:** SHELL 0 — redirect về SystemManage/SysModule (Notice) → /he-thong
- **Action:** `Index`, `Form`, `SyncForm`

### SysRole — area `SystemManage` (2 action) → Next `/he-thong`
- **Trạng thái:** SHELL 0 — redirect về SystemManage/SysRole (Notice) → /he-thong
- **Action:** `Index`, `Form`

### SysStaff — area `SystemManage` (1 action) → Next `/he-thong`
- **Trạng thái:** SHELL 0 — redirect về SystemManage/SysStaff (Notice) → /he-thong
- **Action:** `Selector`

### SysUser — area `SystemManage` (4 action) → Next `/he-thong`
- **Trạng thái:** SHELL 0 — redirect về SystemManage/SysUser (Notice); danh sách thật qua /nguoi-dung (probe JWT) → /he-thong, /nguoi-dung
- **Action:** `Index`, `PersonalInfo`, `Roles`, `Selector`

### SystemManage — area `SystemManage` (7 action) → Next `/he-thong`
- **Trạng thái:** SHELL 1 (Index → /he-thong; 6 action còn lại trả Notice — K38-D2: Notice là private, view Notice.cshtml là orphan view)
- **Action:** `Index`, `SysConfig`, `SysLog`, `SysModule`, `SysRole`, `SysStaff`, `SysUser`

### Warehouse — area `WarehouseManage` (18 action) → Next `/kho-hang`
- **Trạng thái:** SHELL 3 (ProductUnit/SynceProduct/WarehouseProductQuery; Index kế thừa → /kho-hang) + NO-API 15
- **Action:** `DeleteForm`, `GetWarehouseGridJson`, `GetFormJson`, `GetDeptmentSelecotrTree`, `GetStaffSelecotrTree`, `GetPatientTreeSelectJson`, `SubmitForm`, `SynceProduct`, `GettbwzGridJson`, `ControlWz`, `FreshWhAndwzRelList`, `ProductUnit`, `GetKfWzUnit`, `GetUnitByProId`, `UpdateKfWzUnit`, `GetBmWzLb`, `WarehouseProductQuery`, `GetWarehouseProducts`

### ClientsData — area `(root)` (3 action) → Next `—`
- **Trạng thái:** BLOCKED-NO-API 3 — đọc Sys_Module/Sys_Organize qua DmnService (Base DB), không qua BaseAPI (theo quyết phân loại của P2 SSO)
- **Action:** `GetModuleDataJson`, `GetClientsDataJson`, `GetAsyncClientsDataJson`

### Error — area `(root)` (3 action) → Next `—`
- **Trạng thái:** DONE 3 (error.tsx / not-found.tsx)
- **Action:** `HttpError`, `NotFound`, `Forbidden`

### Home — area `(root)` (13 action) → Next `/`
- **Trạng thái:** DONE 2 (Index → /, About → /gioi-thieu) + SHELL 3 (Default → / dashboard; UserOrgChoose/KfChange → /chon-co-so) + NO-API 8 (SwithOrg/SwithKf/GetNeedDealDiv/GetPendingCount/GetPsiByKf/GetRkCountByLx/getmesquery/SyncSysConfigParams)
- **Action:** `Index`, `Default`, `UserOrgChoose`, `SwithOrg`, `About`, `KfChange`, `SwithKf`, `GetNeedDealDiv`, `GetPendingCount`, `GetPsiByKf`, `GetRkCountByLx`, `getmesquery`, `SyncSysConfigParams`

### Login — area `(root)` (2 action) → Next `/login`
- **Trạng thái:** DONE 2 (Index → /login, BFF CheckPwd AppId Herp; UALogin → DONE dot-93, nhận phiên SSO qua BFF `/api/auth/sso-adopt?next=...`, theo mẫu dot-84 + fix deep link dot-91)
- **Action:** `UALogin`, `Index`

### Report — area `(root)` (2 action) → Next `/bao-cao`
- **Trạng thái:** HARD-BAN 2 — 13 báo cáo SSRS (.rdl) không có bản .NET Core
- **Action:** `Index`, `PrintReport`

## 2. Trang Next.js đã làm (38 route page)


| Route Next.js | Gốc .NET | Trạng thái |
|---|---|---|
| `/login` | Login/Index | DONE — BFF CheckPwd AppId Herp |
| `/` | Home/Index + Default | SHELL — dashboard: dữ liệu tham chiếu thật + khung tồn kho BLOCKED-NO-API |
| `/gioi-thieu` | Home/About | DONE — trang tĩnh |
| `/chon-co-so` | Home/UserOrgChoose + KfChange + SwithOrg | SHELL — đơn cơ sở, kho hiện tại chưa tra được tên (BLOCKED-JWT OrgList) |
| `/mua-hang/ke-hoach` | PurchasingPlan/* | SHELL — BLOCKED-NO-API |
| `/mua-hang/don-hang` | PurchasingOrder/* | SHELL — BLOCKED-NO-API |
| `/mua-hang` | Purchase/Index + Form + PurchaseView | SHELL — BLOCKED-NO-API |
| `/mua-hang/hoa-don` | Purchase/Bill* | SHELL — BLOCKED-NO-API |
| `/mua-hang/giao-hang` | Purchase/Delivery* | SHELL — BLOCKED-NO-API |
| `/mua-hang/thanh-toan` | Purchase/BillPay* | SHELL — BLOCKED-NO-API |
| `/mua-hang/tra-hang` | ReturnedMaterials/* + Purchase/Re* | SHELL — BLOCKED-NO-API |
| `/mua-hang/tra-cuu` | Purchase/QueryYY151–164 | SHELL — BLOCKED-NO-API |
| `/kho/nhap-kho` | Storage/InStorage* | SHELL — BLOCKED-NO-API |
| `/kho/xuat-kho` | Storage/OutStorage* | SHELL — BLOCKED-NO-API |
| `/kho/xuat-truc-tiep` | Storage/DirectDelivery* | SHELL — BLOCKED-NO-API |
| `/kho/tra-ve` | Storage/DeliveryOfReturn* | SHELL — BLOCKED-NO-API |
| `/kho/cap-phat` | Storage/DeliveryToDepartment* + DepartmentApply* | SHELL — BLOCKED-NO-API |
| `/kho/ton-kho` | Storage/WarehouseStorageQuery* + StockQueryByWarehouse | SHELL — BLOCKED-NO-API + form StockSearch → BFF /api/herp/stock (503) |
| `/kho/kiem-ke` | StockInventory/* | SHELL — BLOCKED-NO-API |
| `/kho/ket-chuyen` | StockCarryOver/* | SHELL — BLOCKED-NO-API |
| `/kho/thong-ke` | PSIStatistics/* | SHELL — BLOCKED-NO-API |
| `/kho/het-han` | Storage/ExpiredStorageQuery* | SHELL — BLOCKED-NO-API |
| `/chung-tu` | OutOrInStorageBill/Query + ApplyBill/Query | SHELL — BLOCKED-NO-API |
| `/chung-tu/duyet` | OutOrInStorageBill/Approval* | SHELL — BLOCKED-NO-API |
| `/chung-tu/tam-luu` | OutOrInStorageBill/MyTemporaryCrkdj* | SHELL — BLOCKED-NO-API |
| `/vat-tu` | Product/Index + Form | SHELL — BLOCKED-NO-API |
| `/vat-tu/loai` | ProductType/* | SHELL — BLOCKED-NO-API |
| `/vat-tu/don-vi` | ProductUnit/* | SHELL — BLOCKED-NO-API |
| `/vat-tu/phuong-thuc` | ProductCrkfs/* | SHELL — BLOCKED-NO-API (K27-D1) |
| `/vat-tu/chi-phi` | ProductSfxm/* | SHELL — BLOCKED-NO-API |
| `/nha-cung-cap` | Supplier/* | SHELL — BLOCKED-NO-API |
| `/nha-cung-cap/giay-phep` | Licence/* | SHELL — BLOCKED-NO-API |
| `/dieu-chinh-gia` | PriceAdjustment/* | SHELL — BLOCKED-NO-API |
| `/lai-lo` | ProfitAndLoss/* | SHELL — BLOCKED-NO-API |
| `/kho-hang` | Warehouse/* | SHELL — BLOCKED-NO-API |
| `/bao-cao` | Report/Index + PrintReport | HARD-BAN — SSRS .rdl, không bản .NET Core |
| `/he-thong` | SystemManage/* + Sys* redirect | SHELL — BLOCKED-NO-API (Notice orphan, K38-D2) |
| `/nguoi-dung` | SysUser/* (redirect Notice) + GetSysUserPage probe | SHELL — BLOCKED-JWT (probe live) |

## 3. Endpoint BaseAPI dùng tới (26 endpoint đã biết từ Phase 0/P1/P2)


| Endpoint | Trạng thái |
|---|---|
| `POST api/login/CheckPwd` | DONE — login BFF (AppId Herp) |
| `POST api/system/GetMediUsageList` | DONE — dữ liệu tham chiếu thật |
| `POST api/system/GetDrugFormulationUsageList` | DONE — dữ liệu tham chiếu thật |
| `POST api/login/BuildLoginStatusOpr`, `GetUserInfo` | BLOCKED-JWT |
| `POST api/organize/OrgList`, `GetsysDepartList` | BLOCKED-JWT |
| `POST api/sysuser/GetSysUserPage` | BLOCKED-JWT |
| `POST api/system/GetMenuList` (+ 16 endpoint JWT khác đã liệt kê ở P2) | BLOCKED-JWT |

## 4. Herp.API 5336 (đang SHED, chỉ đọc)


| Controller / endpoint | Trạng thái | Ghi chú |
|---|---|---|
| `POST api/Auth/GetToken` | BLOCKED-NO-API | Kiểm tra credential thật qua BaseAPI CheckPwd (Account + Password md5), chỉ cấp token khi đúng; sai/khóa → 40004, không cấp, không ghi Redis. Token GUID thô, TTL 20 phút trượt (ITokenStore). API đang SHED nên BFF không gọi được. |
| `POST api/Auth/GetTokenbyProxy` | BLOCKED-NO-API | Không cần Password, bắt buộc UserId + AppId + OrganizeId, kiểm tra ủy quyền qua `xt_accessregistor` (Base DB). Quirk gốc: code vẫn SUCCESS ngay cả khi không được ủy quyền (chỉ khác sub_msg, token null) — client phải kiểm tra `data.token`. |
| `api/Default` (Query/Get/Post/Put/Delete) | BLOCKED-NO-API | Scaffold mặc định, không phải dữ liệu kho. |

## 5. BFF đã làm


| Route BFF | Nguồn .NET | Trạng thái |
|---|---|---|
| `POST /api/auth/login` | `POST {BASE_API_URL}/api/login/CheckPwd` (`AppId=Herp`, password MD5 ở server) | Session BFF httpOnly sliding 30 phút; sai mật khẩu trả đúng 40004 (đã verify ở Phase 0/P1 qua cùng BaseAPI; AppId `Herp` verify ở E2E vòng này) |
| `POST /api/auth/logout`, `GET /api/auth/session` | Session BFF local | DONE |
| `GET /api/connection-status` | Probe live OrgList / GetsysDepartList / GetSysUserPage / GetMenuList | 200 khi đã login; 4/4 blocked 401 thật |
| `GET /api/drug-usage`, `/api/drug-formulations` | `GetMediUsageList`, `GetDrugFormulationUsageList` (AllowAnonymous) | Dữ liệu tham chiếu thật trên dashboard |
| `GET /api/herp/stock` | `StorageController.WarehouseStorageQuery` (Herp Web 5236) | Trả 503 BLOCKED-NO-API (không danh sách giả); không cookie → 401 |

## 6. Blocker còn tồn


1. **BLOCKED-JWT** — chờ user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).
2. **BLOCKED-NO-API** — chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint kho vào Herp.API 5336.
3. **HARD-BAN** — báo cáo SSRS + trang Test stub + hook kiểm thử upload: không làm lại.
4. **K27-D1 / K16-01 / K38-D2** — deferred từ LOOP-1000, xem §0 lưu ý 5–7.

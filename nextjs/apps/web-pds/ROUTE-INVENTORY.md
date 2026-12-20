# ROUTE INVENTORY — PDS / Dược (Next.js đợt 3, phạm vi hạn chế)

- **Ngày lập:** 2026-12-11
- **Nguồn đối chiếu:** `~/workspace/openhis-core/Newtouch.HIS.PDS` — web PDS
  (`Newtouch.PDS.Web`, port .NET 5237 — **đang SHED, chỉ đọc**),
  PDS.API (`Newtouch.PDS.API`, port 5337 — **đang SHED, chỉ đọc**),
  framework web dùng chung (`NewtouchHIS.Framework.Web` — các `*BaseController`),
  BaseAPI (`HIS.BaseAPI`, port 7001), Sett.API (`Sett.API`, port 7002),
  `Newtouch.PDS.Web/appsettings.json` (`AppId: PDS`,
  `Top_OrganizeId: 6d5752a7-234a-403e-aa1c-df8b45d3469f`,
  `Is_CheckChkCode: false`, `LoginFailedTimesLimit_Count: 3`,
  `EnableMultipleLoginLimit: true`, `MultipleLoginLimit_Count: 10`).
- **Số liệu đo thật từ repo (sửa plan §2):** plan ghi “46 controllers, 184 views”
  cho `Newtouch.PDS.Web`. Đếm thật:
  - **46 controllers ✓** (19 root + 6 `Controllers/Base` + 2 `Areas/BillManage` + 8
    `Areas/OutOrInStoredManage` + 1 `Areas/PurchaseManage` + 9 `Areas/ReportManage`
    + 1 `Areas/StorageManage`) — khớp plan về số lượng.
  - **185 file `.cshtml` — plan ghi 184 là sai**: 121 `Views/` + 64 `Areas/`
    (166 file trang không bắt đầu `_` + 19 partial/layout bắt đầu `_`).
  - **536 action** public routable: 449 action tự viết (444 + 5 `override`
    `Index` mà grep thường bỏ sót) + 77 action `Index`/`Form` kế thừa từ
    `BaseController` (42 controller kế thừa, trừ `Login`/`Report`/`SystemManager`/
    `testPrint`) + 4 action kế thừa từ `LoginBaseController` (`GetAuthCode`,
    `CheckLogin`, `OutLogin`, `GetUALoginAddres`) + 6 action trả `object`/`List`
    kế thừa từ `ClientsDataBaseController` (`GetMenuList`, `GetItemDetailsList`,
    `GetCataloguesComparisonList`, `GetEnumList`, `GetsysNationalityList`,
    `GetsysNationList`).
  - **PDS.API: 12 controller, 32 endpoint** (xem §5).
- **Nguyên tắc:** không bịa route. Route nào chưa có dữ liệu thật thì ghi rõ
  trạng thái chặn + điều kiện mở khóa, không mock số liệu, không trang trống.

## 0. Trạng thái dùng chung

| Ký hiệu | Nghĩa | Điều kiện mở khóa |
|---|---|---|
| DONE | Làm được thật, đã verify live qua BFF → BaseAPI .NET | — |
| SHELL | UI shell Next.js đã có (đủ loading/empty/error/success, không nút giả); dữ liệu thật chưa về được | Theo từng dòng dưới |
| BLOCKED-JWT | Dữ liệu cần JWT BaseAPI / token Sett.API / token PDS.API; BFF không tự mint JWT, không đoán credential | User quyết “internal-client credential source” (chờ từ 2026-10-27) + chạy lại AuthCenter 8015/8016 (token Sett.API: quyết F-API-01) |
| BLOCKED-NO-API | Dữ liệu nằm ở DB `NewtouchHIS_PDS` / `NewtouchHIS_Base` qua domain service/repo của PDS Web .NET 5237, không có endpoint API nào cho BFF gọi | Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337 |
| HARD-BAN | Bản .NET gốc cũng không làm được / cấm làm | Không mở |

**Đã verify live ở Phase 0 + P1 (cùng đường BaseAPI):**
`POST /api/login/CheckPwd` → 200, `code 10000`, `userId b245a633-1976-4dae-9153-58afed9d2b70`,
`account 000000`; sai mật khẩu → `code 40004` “Mật khẩu không đúng, vui lòng nhập lại”.
`GetMediUsageList` / `GetDrugFormulationUsageList` (AllowAnonymous) dùng được.
`GetMenuList`, `GetUserInfo`, `OrgList`, `GetsysDepartList`, `GetSysUserPage` không JWT → 401 “Xác thực token thất bại”.
**AppId BFF của portal này là `PDS`** (đọc trong `Newtouch.PDS.Web/appsettings.json`,
`BusinessConfig.AppId`) — CheckPwd với AppId=`PDS` chưa từng verify trước vòng này,
sẽ verify ở E2E vòng này (login đúng 1 lần).

**Lưu ý 1 — dữ liệu dược đọc ở đâu:** gần như toàn bộ controller nghiệp vụ PDS
(`DrugStorage`, `OutPatientPharmacy`, `HospitalizationPharmacy`, `Medicine`,
`PharmacyDrugStorage`, `Purchase` các area, `YpckQuery`...) đọc trực tiếp qua domain
service / repository SqlSugar của PDS Web (`DrugStorageApp`, `DrugStorageDmnService`,
`PurchaseRepo`, `PurchaseBillRepo`, `PharmacyDrugStorageDmnService`...) vào DB
`NewtouchHIS_PDS`. Không controller nào trong số đó gọi BaseAPI. Vì vậy dữ liệu dược
là **BLOCKED-NO-API**, không phải BLOCKED-JWT — kể cả khi có JWT BaseAPI thì BFF vẫn
không có đường nào lấy được tồn kho / phiếu nhập / đơn thuốc.

**Lưu ý 2 — PDS hardcode `[NewtouchHIS_Base]`:** `HomeController.cs:83,150,366` truy vấn
trực tiếp `[NewtouchHIS_Base].[dbo].[Sys_Organize]`; `PDS.API HospitalizationController`
join `NewtouchHIS_Base.dbo.V_C_xt_yp`. Trên STG PDS đọc demo DB — **BFF KHÔNG bao giờ
ghi/đọc trực tiếp DB, và tuyệt đối không làm write test trên demo DB.**

**Lưu ý 3 — phát thuốc ngoại trú là ngoại lệ BLOCKED-JWT:** `OutPatientPharmacyController`
(61 action) gọi Sett.API qua `SiteSettAPIHelper` (19 chỗ):
`WaitingDispenseMedicineQuery`, `GetpyParListBycfnm`, `GetcfInfoBycfnm`, `Updatefyzt`,
`GetfyMainInfoList`, `GetfyDetailInfoList`, `GetfyQueryDetailInfoList`, `GettyMainInfoList`,
`GettyDetailInfoList`. Token Sett.API do `SiteSettAPIHelper.GetToken()` cấp qua
`GetTokenFromApi` (F-API-01 localhost-trust — chờ user quyết) và cache Redis 19 phút.
9 action trong số đó gọi Sett.API thật (còn lại là code đã comment dùng token — xem §1.7).
Đọc thật qua BFF `POST /api/pds/outpatient-pharmacy` (dot-163); ghi phát thuốc chờ quyết F-API-01. GET /api/pds/dispense trùng (0 caller UI) đã gỡ dot-2020.

**Lưu ý 4 — UALogin:** PDS **có** action `Login/UALogin` thật (khác SSO — SSO không có).
Nó đọc `OperatorModel` từ Redis theo `access_token` rồi đổi phiên.
`LoginController.cs:185-191` ghi chú: PDS cố ý KHÔNG override `GetUALoginAddres` vì
appsettings PDS không có key `{appId}_UALoginAddress` — gọi sẽ HTTP 500.
**dot-88 DONE:** portal Next.js nhận phiên SSO đã đăng nhập qua route
`GET /api/auth/sso-adopt?next=...` + middleware rewrite khi có cookie SSO — đọc Redis
`OHIS:<token>` (đúng hợp đồng UA + mẫu NX2-002, theo mẫu dot-84), mint session BFF từ
OperatorModel đầy đủ, giữ deep link qua `?next=`. Token hết hạn/bị đá/Redis lỗi → về
form login. GetUserInfo (JWT) KHÔNG dùng được — probe live dot-84: token sống vẫn 40001
(lỗi điều kiện ngược GetUserDataCache).

**Lưu ý 5 — đổi mật khẩu:** PDS **không có form đổi mật khẩu riêng** — chỉ có
`SysUserExDmnService.RevisePassword` được `Base/UserController.cs:169` gọi (quản trị đổi
mật khẩu người khác). Không port form đổi mật khẩu, không bịa đường đổi mật khẩu.

**Lưu ý 6 — Home/Default KHÔNG hard-ban (khác OR/MRQC):** `Views/Home/Default.cshtml` là
dashboard thật của PDS (số liệu từ `HomePageStatisticsApp.AssembleNeedDealHtml()` — mục
chờ xử lý, trong đó có `Duyệt điều chỉnh giá` → `/DrugStorage/PriceAdjustmentApproval`).
Dashboard Next.js `/` giữ khung bảng cảnh báo + phát thuốc, không copy số khi chưa mở khóa.

**Lưu ý 7 — xt_sfdl / G40 — DEFERRED, chờ user quyết, không tự quyết:** điều tra F43 cho
thấy `xt_sfdl` chỉ có ở Base DB (58 dòng), PDS repo 0 consumer; `xt_sfdl_lx` có 47 dòng,
0 dòng template `*` → relation-sync NRE bị `catch{continue}` nuốt → false success. Các
phương án A–F (đề xuất C+D+E) đang chờ user quyết — vòng này không động vào `xt_sfdl`,
không tự chọn phương án, không sửa quan hệ đồng bộ.

**Lưu ý 8 — PDS-07 menu cleanup script — DEFERRED, cần phê duyệt riêng:** script dọn menu
thừa ghi vào demo DB — **không chạy** ở vòng này (ghi demo DB).

**Lưu ý 9 — LOOP-1000 deferred:** K26-D1 (header trang `PriceAdjustmentApproval` bị clip
trên code user đã sửa) và K37-D1 (lưới chi tiết kiểm kê bị squeeze trên mobile, cần fix
JS-level) — ghi rõ ở trang `/duyet-gia` và `/kiem-ke`, không tự sửa ở vòng này.

## 1. `ApplyBillController` (`Areas/BillManage/Controllers/ApplyBillController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Query` | /don-hang | **SHELL** | Trang `.cshtml` gốc (`Query`) → shell Next.js. |
| 2 | `ApplyMainInfoSearch` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `ApplyDetailSearch` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `ApplyOutStock` | /don-hang | **SHELL** | Trang `.cshtml` gốc (`ApplyOutStock`) → shell Next.js. |
| 5 | `ApplyOutStockDetailSearch` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 6 | `Abandonzt` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 7 | `SubmitApplyOutStock` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `Index` (kế thừa `BaseController`) | /don-hang | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 9 | `Form` (kế thừa `BaseController`) | /don-hang | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 2. `OutOrInStorageBillController` (`Areas/BillManage/Controllers/OutOrInStorageBillController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Approval` | /chung-tu-nhap-xuat | **SHELL** | Trang `.cshtml` gốc (`Approval`) → shell Next.js. |
| 2 | `DrugPreparation` | /chung-tu-nhap-xuat | **SHELL** | Trang `.cshtml` gốc (`DrugPreparation`) → shell Next.js. |
| 3 | `OutOrder` | /chung-tu-nhap-xuat | **SHELL** | Trang `.cshtml` gốc (`OutOrder`) → shell Next.js. |
| 4 | `SubmitReceiptApproval` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `SubmitReceiptApprovalBatch` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 6 | `Query` | /chung-tu-nhap-xuat | **SHELL** | Trang `.cshtml` gốc (`Query`) → shell Next.js. |
| 7 | `QueryOutOrInStorageBillDetail` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `SelectDrupreparationInfoMX` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 9 | `Index` (kế thừa `BaseController`) | /chung-tu-nhap-xuat | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 10 | `Form` (kế thừa `BaseController`) | /chung-tu-nhap-xuat | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 3. `ApplyController` (`Areas/OutOrInStoredManage/Controllers/ApplyController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `SubmitApply` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `Index` (kế thừa `BaseController`) | /don-hang | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 3 | `Form` (kế thừa `BaseController`) | /don-hang | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 4. `DeliveryDirectController` (`Areas/OutOrInStoredManage/Controllers/DeliveryDirectController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `From` | /xuat-kho | **SHELL** | Trang `.cshtml` gốc (`From`) → shell Next.js. |
| 2 | `SubmitDeliveryDirect` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `GetRkFphData` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `GetRkFphMxData` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `Index` (kế thừa `BaseController`) | /xuat-kho | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 6 | `Form` (kế thừa `BaseController`) | /xuat-kho | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 5. `DeliveryToDepartmentController` (`Areas/OutOrInStoredManage/Controllers/DeliveryToDepartmentController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `SubmitDeliveryToDepartment` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `Index` (kế thừa `BaseController`) | /cap-phat-khoa | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 3 | `Form` (kế thừa `BaseController`) | /cap-phat-khoa | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 6. `InStorageController` (`Areas/OutOrInStoredManage/Controllers/InStorageController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `SubmitInStorage` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `Index` (kế thừa `BaseController`) | /nhap-kho | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 3 | `Form` (kế thừa `BaseController`) | /nhap-kho | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 7. `PurchaseController` (`Areas/OutOrInStoredManage/Controllers/PurchaseController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Index` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`Index`) → shell Next.js. |
| 2 | `Form` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`Form`) → shell Next.js. |
| 3 | `PurchaseAdd` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`PurchaseAdd`) → shell Next.js. **Lưu ý: action trả `View()` nhưng không có file `.cshtml` cùng tên trong repo** — trang gốc thiếu view. |
| 4 | `PurchaseView` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`PurchaseView`) → shell Next.js. |
| 5 | `BillView` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`BillView`) → shell Next.js. |
| 6 | `Bill` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`Bill`) → shell Next.js. |
| 7 | `BillForm` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`BillForm`) → shell Next.js. |
| 8 | `Delivery` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`Delivery`) → shell Next.js. |
| 9 | `PurchasePlan` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`PurchasePlan`) → shell Next.js. |
| 10 | `PurchasePlanFrom` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`PurchasePlanFrom`) → shell Next.js. |
| 11 | `PurchaseApproval` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`PurchaseApproval`) → shell Next.js. |
| 12 | `GetPurchaseGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 13 | `QueryPurchasebyId` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 14 | `QueryPurchaseDetailbyId` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 15 | `PurchaseDelete` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 16 | `PurchaseStateUpdate` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 17 | `PurchaseUpload` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 18 | `PurchaseUploadWriteTest` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 19 | `PurchaseUploadSureTest` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 20 | `SubmitPurchase` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 21 | `SubmitAndUploadPurchase` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 22 | `QueryPurchaseStorebyId` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 23 | `UpdateFph` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 24 | `GetBillStoreGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 25 | `QueryBillStorebyId` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 26 | `GetBillGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 27 | `BillDetailInsert` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 28 | `BillAccept` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 29 | `GetDeliveryGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 30 | `DeliveryAccept` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 31 | `PurchaseReturnUpload` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |

## 8. `ReturnInwardController` (`Areas/OutOrInStoredManage/Controllers/ReturnInwardController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `SubmitReturnInward` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `Index` (kế thừa `BaseController`) | /tra-kho | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 3 | `Form` (kế thừa `BaseController`) | /tra-kho | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 9. `ReturnInwardToGysController` (`Areas/OutOrInStoredManage/Controllers/ReturnInwardToGysController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `SubmitReturnInwardToGys` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `Index` (kế thừa `BaseController`) | /tra-nha-cung-cap | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 3 | `Form` (kế thừa `BaseController`) | /tra-nha-cung-cap | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 10. `TransferController` (`Areas/OutOrInStoredManage/Controllers/TransferController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Apply` | /chuyen-kho | **SHELL** | Trang `.cshtml` gốc (`Apply`) → shell Next.js. |
| 2 | `GenerateNewDjh` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `GetYfbmList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `SubmitApply` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `Warehousing` | /chuyen-kho | **SHELL** | Trang `.cshtml` gốc (`Warehousing`) → shell Next.js. |
| 6 | `RequestInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 7 | `RequestMedicineInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `ExecHandOutMedicineByReq` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 9 | `DrugStockSearch` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 10 | `Index` (kế thừa `BaseController`) | /chuyen-kho | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 11 | `Form` (kế thừa `BaseController`) | /chuyen-kho | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 11. `PurchaseController` (`Areas/PurchaseManage/Controllers/PurchaseController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Index` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `LocationIndex` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`LocationIndex`) → shell Next.js. |
| 3 | `LocationForm` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`LocationForm`) → shell Next.js. |
| 4 | `QueryLocation` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `GetLocationGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 6 | `QueryLocationbyId` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 7 | `SubmitLocation` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `LocationUpload` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 9 | `LocationDelete` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 10 | `Form` (kế thừa `BaseController`) | /mua-thuoc | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 12. `GqYpcxController` (`Areas/ReportManage/Controllers/GqYpcxController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GqYpcx` | /thuoc-qua-han | **SHELL** | Trang `.cshtml` gốc (`GqYpcx`) → shell Next.js. |
| 2 | `IteamSumQuery` | /thuoc-qua-han | **SHELL** | Trang `.cshtml` gốc (`IteamSumQuery`) → shell Next.js. |
| 3 | `Index` (kế thừa `BaseController`) | /thuoc-qua-han | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 4 | `Form` (kế thừa `BaseController`) | /thuoc-qua-han | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 13. `JsYpcxController` (`Areas/ReportManage/Controllers/JsYpcxController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `QxIndex` | /thuoc-sap-het-han | **SHELL** | Trang `.cshtml` gốc (`QxIndex`) → shell Next.js. |
| 2 | `YPCKMXIndex` | /thuoc-sap-het-han | **SHELL** | Trang `.cshtml` gốc (`YPCKMXIndex`) → shell Next.js. |
| 3 | `GetDlList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `Index` (kế thừa `BaseController`) | /thuoc-sap-het-han | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 5 | `Form` (kế thừa `BaseController`) | /thuoc-sap-het-han | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 14. `KsYpckQueryController` (`Areas/ReportManage/Controllers/KsYpckQueryController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `KsYpckQuery` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`KsYpckQuery`) → shell Next.js. |
| 2 | `Index` (kế thừa `BaseController`) | /bao-cao | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 3 | `Form` (kế thừa `BaseController`) | /bao-cao | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 15. `OutpatientController` (`Areas/ReportManage/Controllers/OutpatientController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `DrugDeliveryStatistics` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`DrugDeliveryStatistics`) → shell Next.js. |
| 2 | `GetDrugDeliveryList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `GetMaterialList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `Index` (kế thừa `BaseController`) | /bao-cao | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 5 | `Form` (kế thừa `BaseController`) | /bao-cao | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 16. `PurchaseController` (`Areas/ReportManage/Controllers/PurchaseController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Index` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`Index`) → shell Next.js. |
| 2 | `PurchaseBillDetailQuery` | /mua-thuoc | **SHELL** | Trang `.cshtml` gốc (`PurchaseBillDetailQuery`) → shell Next.js. |
| 3 | `Form` (kế thừa `BaseController`) | /mua-thuoc | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 17. `YpckQueryController` (`Areas/ReportManage/Controllers/YpckQueryController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `YpckQuery` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`YpckQuery`) → shell Next.js. |
| 2 | `AntibioticQuery` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`AntibioticQuery`) → shell Next.js. |
| 3 | `OutpatientPrescription` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`OutpatientPrescription`) → shell Next.js. |
| 4 | `HospitalPrescription` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`HospitalPrescription`) → shell Next.js. |
| 5 | `DrugSubtotal` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`DrugSubtotal`) → shell Next.js. |
| 6 | `AntibioticCFQuery` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`AntibioticCFQuery`) → shell Next.js. |
| 7 | `CFQuantity` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`CFQuantity`) → shell Next.js. |
| 8 | `YPDrugUsage` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`YPDrugUsage`) → shell Next.js. |
| 9 | `YPInOutBound` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`YPInOutBound`) → shell Next.js. |
| 10 | `GetSysDepartmentList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 11 | `GetSysStaffList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 12 | `YPDrugComparisonTable` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`YPDrugComparisonTable`) → shell Next.js. |
| 13 | `YprkQuery` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`YprkQuery`) → shell Next.js. |
| 14 | `YpckQueryNew` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`YpckQueryNew`) → shell Next.js. |
| 15 | `Index` (kế thừa `BaseController`) | /bao-cao | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 16 | `Form` (kế thừa `BaseController`) | /bao-cao | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 18. `YpfyController` (`Areas/ReportManage/Controllers/YpfyController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Index` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `ypfyQuery` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`ypfyQuery`) → shell Next.js. |
| 3 | `GetMedicineClassification` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `Form` (kế thừa `BaseController`) | /bao-cao | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 19. `ZyfytjController` (`Areas/ReportManage/Controllers/ZyfytjController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `QxIndex` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`QxIndex`) → shell Next.js. |
| 2 | `Index` (kế thừa `BaseController`) | /bao-cao | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 3 | `Form` (kế thừa `BaseController`) | /bao-cao | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 20. `yfController` (`Areas/ReportManage/Controllers/yfController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Index` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `PharmacyMonthlyQuery` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`PharmacyMonthlyQuery`) → shell Next.js. |
| 3 | `Form` (kế thừa `BaseController`) | /bao-cao | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 21. `DrugStockSearchController` (`Areas/StorageManage/Controllers/DrugStockSearchController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `DrugAndStockSearch` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `DrugAndStockSearch` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `DrugAndStockSearchByFph` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `DrugAndStockSearchByPage` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `StockGroupByBatchSearch` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 6 | `StockGroupByBatchSearchByFph` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 7 | `StockGroupByBatchSearchByPage` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `StockQuery` | /tra-cuu-ton-kho | **SHELL** | Trang `.cshtml` gốc (`StockQuery`) → shell Next.js. |
| 9 | `UpdateKcxxZt` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 10 | `ExpiredDrugsView` | /tra-cuu-ton-kho | **SHELL** | Trang `.cshtml` gốc (`ExpiredDrugsView`) → shell Next.js. |
| 11 | `ExpiredDrugsQuery` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 12 | `GetCrkMxAll` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 13 | `GetCrkDjh` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 14 | `ExpiredDateManage` | /tra-cuu-ton-kho | **SHELL** | Trang `.cshtml` gốc (`ExpiredDateManage`) → shell Next.js. |
| 15 | `ExpiredDateForm` | /tra-cuu-ton-kho | **SHELL** | Trang `.cshtml` gốc (`ExpiredDateForm`) → shell Next.js. |
| 16 | `GetStockExpiredSearchByPage` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 17 | `UpdateExpired` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 18 | `Index` (kế thừa `BaseController`) | /tra-cuu-ton-kho | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 19 | `Form` (kế thừa `BaseController`) | /tra-cuu-ton-kho | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 22. `AntibioticTypeController` (`Controllers/AntibioticTypeController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `AntibioticTypeQuery` | /khang-sinh | **SHELL** | Trang `.cshtml` gốc (`AntibioticTypeQuery`) → shell Next.js. |
| 2 | `AntibioticTypeSettingForm` | /khang-sinh | **SHELL** | Trang `.cshtml` gốc (`AntibioticTypeSettingForm`) → shell Next.js. |
| 3 | `SelectGridList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `submitForm_AntibioticType` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `DeleteData` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 6 | `GetById` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 7 | `GetSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `Index` (kế thừa `BaseController`) | /khang-sinh | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 9 | `Form` (kế thừa `BaseController`) | /khang-sinh | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 23. `ModuleController` (`Controllers/Base/ModuleController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GetTreeSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `GetTreeGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `GetFormJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `SubmitForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `DeleteForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 6 | `Organizes` | /he-thong | **SHELL** | Trang `.cshtml` gốc (`Organizes`) → shell Next.js. |
| 7 | `UpdateAuthOrganizeList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `AuthAllOrganize` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 9 | `AuthCancelAllOrganize` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 10 | `Index` (kế thừa `BaseController`) | /he-thong | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 11 | `Form` (kế thừa `BaseController`) | /he-thong | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 24. `OrganizeController` (`Controllers/Base/OrganizeController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GetChildTreeSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `GetAuthOrganizeList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `Index` (kế thừa `BaseController`) | /he-thong | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 4 | `Form` (kế thừa `BaseController`) | /he-thong | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 25. `RoleAuthorizeController` (`Controllers/Base/RoleAuthorizeController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GetPermissionTree` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `Index` (kế thừa `BaseController`) | /he-thong | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 3 | `Form` (kế thừa `BaseController`) | /he-thong | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 26. `RoleController` (`Controllers/Base/RoleController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GetGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `GetFormJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `SubmitForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `DeleteForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `submitRoleUser` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 6 | `Index` (kế thừa `BaseController`) | /he-thong | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 7 | `Form` (kế thừa `BaseController`) | /he-thong | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 27. `StaffController` (`Controllers/Base/StaffController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Selector` | /he-thong | **SHELL** | Trang `.cshtml` gốc (`Selector`) → shell Next.js. |
| 2 | `GetStaffSelecotrTree` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `Index` (kế thừa `BaseController`) | /he-thong | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 4 | `Form` (kế thừa `BaseController`) | /he-thong | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 28. `UserController` (`Controllers/Base/UserController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Selector` | /he-thong | **SHELL** | Trang `.cshtml` gốc (`Selector`) → shell Next.js. |
| 2 | `GetSysUserSelectorTree` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `PersonalInfo` | /he-thong | **SHELL** | Trang `.cshtml` gốc (`PersonalInfo`) → shell Next.js. |
| 4 | `SubmitPersonalPassword` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `Index` (kế thừa `BaseController`) | /he-thong | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 6 | `Form` (kế thừa `BaseController`) | /he-thong | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 29. `ClientsDataController` (`Controllers/ClientsDataController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GetClientsDataJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `Index` (kế thừa `BaseController`) | — | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 3 | `Form` (kế thừa `BaseController`) | — | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |
| 4 | `GetMenuList` (kế thừa `ClientsDataBaseController`) | BFF `GET /api/menu` | **DONE (dot-107 #59)** | Menu thật theo AppId PDS: BFF `GET /api/menu` qua BaseAPI `GetMenuListbyAppId` bằng JWT theo user thật (GetUserToken, caller His.NextJS) — thay stub P2 cũ (503 BLOCKED-JWT qua `getMenuList`); probe-gate dot-107 2026-12-13: code 10000, 93 node / 11 nhóm gốc / 0 node mồ côi, tất cả zt=1. Component `RealMenu.tsx` (copy mẫu dot-54) nhóm theo workspace (4 nhóm); chỉ HospAdmin thấy menu thật, user thường giữ menu tĩnh tới #62. `Shell.tsx` chưa nối `<RealMenu />` — parent nối lúc merge. Menu theo vai trò (`GetMenuList`) vẫn BLOCKED — cần #62. |
| 5 | `GetItemDetailsList` (kế thừa `ClientsDataBaseController`) | — | **BLOCKED-NO-API** | Từ điển client qua domain service của PDS Web — không có endpoint API. |
| 6 | `GetCataloguesComparisonList` (kế thừa `ClientsDataBaseController`) | — | **BLOCKED-NO-API** | Như trên. |
| 7 | `GetEnumList` (kế thừa `ClientsDataBaseController`) | — | **BLOCKED-NO-API** | Như trên. |
| 8 | `GetsysNationalityList` (kế thừa `ClientsDataBaseController`) | — | **BLOCKED-NO-API** | Như trên. |
| 9 | `GetsysNationList` (kế thừa `ClientsDataBaseController`) | — | **BLOCKED-NO-API** | Như trên. |

## 30. `ComController` (`Controllers/ComController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GetSelectItemsDetailListByItemCode` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `Index` (kế thừa `BaseController`) | — | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 3 | `Form` (kế thừa `BaseController`) | — | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 31. `DictionariesController` (`Controllers/DictionariesController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `syyy` | /tu-dien | **SHELL** | Trang `.cshtml` gốc (`syyy`) → shell Next.js. |
| 2 | `syyyForm` | /tu-dien | **SHELL** | Trang `.cshtml` gốc (`syyyForm`) → shell Next.js. |
| 3 | `GetPagintionGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `GetSyyyFormJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `SubmitSyyyForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 6 | `DeleteSyyyForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 7 | `FypzIndex` | /tu-dien | **SHELL** | Trang `.cshtml` gốc (`FypzIndex`) → shell Next.js. |
| 8 | `FypzForm` | /tu-dien | **SHELL** | Trang `.cshtml` gốc (`FypzForm`) → shell Next.js. |
| 9 | `GetFypzPagintionGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 10 | `GetFypzFormJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 11 | `SubmitFypzForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 12 | `DeleteFypzForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 13 | `GetCodeSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 14 | `GetYFYKCodeSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 15 | `KsFypzIndex` | /tu-dien | **SHELL** | Trang `.cshtml` gốc (`KsFypzIndex`) → shell Next.js. |
| 16 | `KsFypzForm` | /tu-dien | **SHELL** | Trang `.cshtml` gốc (`KsFypzForm`) → shell Next.js. |
| 17 | `GetKsFypzGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 18 | `GetKsFypzFormJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 19 | `SubmitKsFypzForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 20 | `DeleteKsFypzForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 21 | `GetKsCodeSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 22 | `Index` (kế thừa `BaseController`) | /tu-dien | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 23 | `Form` (kế thừa `BaseController`) | /tu-dien | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 32. `DrugStorageController` (`Controllers/DrugStorageController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `InStorage` | /ton-kho | **SHELL** | Trang `.cshtml` gốc (`InStorage`) → shell Next.js. |
| 2 | `initialRKDH` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `SelectDepartmentMedicineList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `SaveInStorageInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `OutStorage` | /ton-kho | **SHELL** | Trang `.cshtml` gốc (`OutStorage`) → shell Next.js. |
| 6 | `initialCKDH` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 7 | `SelectMedicineListByFPH` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `SelectDepartmentMedicineList2` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 9 | `SaveOutStorageInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 10 | `PriceAdjustmentRequest` | /duyet-gia | **SHELL** | Trang `.cshtml` gốc (`PriceAdjustmentRequest`) → shell Next.js. |
| 11 | `PriceAdjustmentApproval` | /duyet-gia | **SHELL** | Trang `.cshtml` gốc (`PriceAdjustmentApproval`) → shell Next.js. |
| 12 | `PriceAdjustmentHistory` | /duyet-gia | **SHELL** | Trang `.cshtml` gốc (`PriceAdjustmentHistory`) → shell Next.js. |
| 13 | `SelectAdjustPriceMedicineInfoList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 14 | `SubmitRequuest` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 15 | `SelectMedicineAdjustPriceApprovalInfoList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 16 | `MedicineAdjustPriceApproval` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 17 | `SelectMedicineAdjustPriceHistoryInfoList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 18 | `GetpcInfoList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 19 | `HandOutMedicine` | /cap-phat-khoa | **SHELL** | Trang `.cshtml` gốc (`HandOutMedicine`) → shell Next.js. |
| 20 | `HandOutMedicineInfo` | /cap-phat-khoa | **SHELL** | Trang `.cshtml` gốc (`HandOutMedicineInfo`) → shell Next.js. |
| 21 | `HandOutMedicineByRequest` | /cap-phat-khoa | **SHELL** | Trang `.cshtml` gốc (`HandOutMedicineByRequest`) → shell Next.js. |
| 22 | `ApplyDelivery` | /cap-phat-khoa | **SHELL** | Trang `.cshtml` gốc (`ApplyDelivery`) → shell Next.js. |
| 23 | `PreViewInfo` | /nhap-kho | **SHELL** | Trang `.cshtml` gốc (`PreViewInfo`) → shell Next.js. |
| 24 | `ConfirmationOfReturn` | /tra-nha-cung-cap | **SHELL** | Trang `.cshtml` gốc (`ConfirmationOfReturn`) → shell Next.js. |
| 25 | `HandOutMedicineToks` | /cap-phat-khoa | **SHELL** | Trang `.cshtml` gốc (`HandOutMedicineToks`) → shell Next.js. |
| 26 | `InitDjh` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 27 | `ExecHandOutMedicine` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 28 | `DispensingMedicineToKs` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 29 | `QueryHandOutMeidicineList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 30 | `RequestInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 31 | `ExecHandOutMedicineByReq` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 32 | `RequestMedicineInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 33 | `Abandonzt` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 34 | `HandOutMedicinesrmList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 35 | `MedicinesrmSlevelList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 36 | `GetTheLowerYfbmCodeList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 37 | `GetTheLowerKsCodeList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 38 | `CheckRkbmOwnMedicine` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 39 | `StockCarryDown` | /ton-kho | **SHELL** | Trang `.cshtml` gốc (`StockCarryDown`) → shell Next.js. |
| 40 | `GetlsjzDateTime` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 41 | `GetJzJssjDateTime` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 42 | `QueryLastCarryTime` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 43 | `CarryOverMedicine` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 44 | `SelectCarryDownMedicineList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 45 | `PSIStatistics2018` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`PSIStatistics2018`) → shell Next.js. |
| 46 | `PSIStatisticsInfoList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 47 | `ExcelExportChooseColumns` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`ExcelExportChooseColumns`) → shell Next.js. |
| 48 | `ExcelGet` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 49 | `GetValidMedicinesrmList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 50 | `BriefInStorage` | /nhap-kho | **SHELL** | Trang `.cshtml` gốc (`BriefInStorage`) → shell Next.js. |
| 51 | `DirectDeliveryBatch` | /xuat-kho | **SHELL** | Trang `.cshtml` gốc (`DirectDeliveryBatch`) → shell Next.js. |
| 52 | `GetCrkfs` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 53 | `GetDirectDeliveryDrugsList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 54 | `DirectDeliveryBatchSubmit` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 55 | `Index` (kế thừa `BaseController`) | /ton-kho | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 56 | `Form` (kế thừa `BaseController`) | /ton-kho | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 33. `HomeController` (`Controllers/HomeController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Index` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `UserOrgChoose` | /chon-co-so | **SHELL** | PDS CÓ view `UserOrgChoose.cshtml` riêng (khác 7 portal còn lại thiếu). Đơn cơ sở — 1 org. |
| 3 | `SwithOrg` | — | **BLOCKED-JWT** | Đổi org cần operator đầy đủ (`BuildLoginStatusOpr` + JWT). Đơn cơ sở nên không có nhu cầu thực. |
| 4 | `SetUserPharmacyForm` | /chon-co-so | **SHELL** | Trang `.cshtml` gốc (`SetUserPharmacyForm`) → shell Next.js. |
| 5 | `Default` | / (mục dashboard) | **SHELL** | Dashboard thật của PDS (số liệu từ `HomePageStatisticsApp`: chờ xử lý, duyệt điều chỉnh giá…) — shell Next.js ở `/` (mục cảnh báo + phát thuốc), không copy số khi chưa mở khóa. |
| 6 | `GetNeedDealDiv` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 7 | `About` | /gioi-thieu | **DONE** | Trang tĩnh `Views/Home/About.cshtml` — không có dữ liệu động. |
| 8 | `GetPendingCount` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 9 | `GetFyCountVoByYfbm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 10 | `GetFyCountBydl` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 11 | `SetUserPharmacy` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 12 | `getmesquery` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 13 | `SyncSysConfigParams` | — | **BLOCKED-JWT** | Đồng bộ `Sys_Config` theo org — cần operator + JWT. |
| 14 | `Form` (kế thừa `BaseController`) | / | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 34. `HospitalizationPharmacyController` (`Controllers/HospitalizationPharmacyController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `DispenseIndex` | /phat-thuoc-noi-tru | **SHELL** | Trang `.cshtml` gốc (`DispenseIndex`) → shell Next.js. |
| 2 | `QueryIndex` | /phat-thuoc-noi-tru | **SHELL** | Trang `.cshtml` gốc (`QueryIndex`) → shell Next.js. |
| 3 | `DeptMedicineApplySend` | /phat-thuoc-noi-tru | **SHELL** | Trang `.cshtml` gốc (`DeptMedicineApplySend`) → shell Next.js. |
| 4 | `DeptMedicineApplyReturn` | /phat-thuoc-noi-tru | **SHELL** | Trang `.cshtml` gốc (`DeptMedicineApplyReturn`) → shell Next.js. |
| 5 | `PrescriptionDetailFrom` | /phat-thuoc-noi-tru | **SHELL** | Trang `.cshtml` gốc (`PrescriptionDetailFrom`) → shell Next.js. |
| 6 | `DispensePatientInfoQuery` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 7 | `GetDispenseDrugDetail` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `DeleteYzxx` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 9 | `CancelArrangement` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 10 | `DispensingDrugs` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 11 | `DispenseApplySendInfoQuery` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 12 | `GetDeptApplySendList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 13 | `ApplyNoSendDrugs` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 14 | `ApplyNoReturnDrugs` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 15 | `GetDeptApplyReturnList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 16 | `KcApplyNoReturnDrugsConfirm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 17 | `KcApplyNoReturnDrugs` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 18 | `GetYPSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 19 | `GetBQSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 20 | `GetZYFYCXDBGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 21 | `GetZYFYCXDBGridJsonV2` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 22 | `RepercussionIndex` | /phat-thuoc-noi-tru | **SHELL** | Trang `.cshtml` gốc (`RepercussionIndex`) → shell Next.js. |
| 23 | `RepercussionIndex2021` | /phat-thuoc-noi-tru | **SHELL** | Trang `.cshtml` gốc (`RepercussionIndex2021`) → shell Next.js. |
| 24 | `GetZYTYBRGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 25 | `GetZytybrGridJsonV2` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 26 | `GetReturnDrugDetail` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 27 | `GetReturnDrugDetailNoBatch` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 28 | `GetReturnDrugDetailV2` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 29 | `GetReturnDrugDetailNoBatchV2` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 30 | `GetZyTyApplyNo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 31 | `ExecuteReturnDrug` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 32 | `ExecuteReturnDrugV2` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 33 | `QueryIndexV2` | /phat-thuoc-noi-tru | **SHELL** | Trang `.cshtml` gốc (`QueryIndexV2`) → shell Next.js. |
| 34 | `FybdIndex` | /phat-thuoc-noi-tru | **SHELL** | Trang `.cshtml` gốc (`FybdIndex`) → shell Next.js. |
| 35 | `GetFybdBrxxTree` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 36 | `GetFybdList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 37 | `GetFybdComboboxList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 38 | `PrescriptionPadQuery` | /phat-thuoc-noi-tru | **SHELL** | Trang `.cshtml` gốc (`PrescriptionPadQuery`) → shell Next.js. |
| 39 | `GetZycfGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 40 | `GetZycfGridDetailJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 41 | `Index` (kế thừa `BaseController`) | /phat-thuoc-noi-tru | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 42 | `Form` (kế thừa `BaseController`) | /phat-thuoc-noi-tru | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 35. `LoginController` (`Controllers/LoginController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Index` | /login | **DONE** | Form đăng nhập → BFF `POST /api/auth/login` → BaseAPI `CheckPwd` (AllowAnonymous, AppId `PDS`). Session BFF httpOnly, sliding 30 phút (chỉ danh tính đã verify — không bịa vai trò/khoa vì `BuildLoginStatusOpr` cần JWT). Không captcha. |
| 2 | `UALogin` | `GET /api/auth/sso-adopt?next=...` + middleware rewrite khi có cookie SSO | **DONE (dot-88)** | Nhận phiên SSO đã đăng nhập: đọc Redis `OHIS:<token>` (đúng hợp đồng UA + mẫu NX2-002, theo mẫu dot-84), mint session BFF từ OperatorModel đầy đủ, giữ deep link qua `?next=`. Token hết hạn/bị đá/Redis lỗi → về form login. GetUserInfo (JWT) KHÔNG dùng được — probe live dot-84 token sống vẫn 40001. |
| 3 | `GetAuthCode` (kế thừa `LoginBaseController`) | — | **HARD-BAN** | Captcha đang TẮT (`Is_CheckChkCode=false` ở appsettings PDS); code .NET trả 404 khi tắt. Không bật lại captcha trong portal mới. |
| 4 | `CheckLogin` (kế thừa `LoginBaseController`) | BFF `POST /api/auth/login` | **DONE** | Xem `Index` #1. Gốc còn gọi `BuildLoginStatusOpr` sau CheckPwd — bước này BLOCKED-JWT nên BFF bỏ qua, ghi rõ trong session. |
| 5 | `OutLogin` (kế thừa `LoginBaseController`) | BFF `POST /api/auth/logout` + nút Đăng xuất | **DONE** | Xóa session BFF + cookie. Chỉ hết phiên portal này; phiên SSO .NET 5208 của các portal khác giữ nguyên. |
| 6 | `GetUALoginAddres` (kế thừa `LoginBaseController`) | — | **BLOCKED-JWT** | Trả địa chỉ `Login/UALogin?access_token=...` của portal đích — nhưng appsettings PDS không có key `{appId}_UALoginAddress` nên gọi sẽ HTTP 500 (xem LoginController.cs:185-191). Cần token SSO đang sống + `GetUserInfo` (JWT). |

## 36. `MedicineController` (`Controllers/MedicineController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `SysMedicine` | /danh-muc-he-thong | **SHELL** | Trang `.cshtml` gốc (`SysMedicine`) → shell Next.js. |
| 2 | `MedicineInfo` | /danh-muc-thuoc | **SHELL** | Trang `.cshtml` gốc (`MedicineInfo`) → shell Next.js. |
| 3 | `ExpiredDrugs` | /thuoc-qua-han | **SHELL** | Trang `.cshtml` gốc (`ExpiredDrugs`) → shell Next.js. |
| 4 | `GetypGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `SyncDeptDrug` | /danh-muc-he-thong | **SHELL** | Trang `.cshtml` gốc (`SyncDeptDrug`) → shell Next.js. |
| 6 | `PriceAdjustmentProfitAndLossQuery` | /duyet-gia | **SHELL** | Trang `.cshtml` gốc (`PriceAdjustmentProfitAndLossQuery`) → shell Next.js. |
| 7 | `RequestOfReturn` | /tra-kho | **SHELL** | Trang `.cshtml` gốc (`RequestOfReturn`) → shell Next.js. |
| 8 | `FreshList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 9 | `GettbypGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 10 | `ControlMedicine` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 11 | `ExecHandOutMedicine` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 12 | `MedicineSupplierList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 13 | `GetMedicineTSSXList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 14 | `GetMeidicineSHBMList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 15 | `ReportLossAndProfit` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`ReportLossAndProfit`) → shell Next.js. |
| 16 | `initialSYDH` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 17 | `GetLossProfitReasonListByType` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 18 | `GetZRRList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 19 | `SelectLossAndProfitMedicineList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 20 | `SubmitReportLossAndProfit` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 21 | `SaveReportLossAndProfit` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 22 | `ReportLossAndProfitQuery` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`ReportLossAndProfitQuery`) → shell Next.js. |
| 23 | `SelectLossAndProditInfoList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 24 | `InventoryQureyInfoList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 25 | `ComputePjzeAndLjze` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 26 | `InventoryQureyReport` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`InventoryQureyReport`) → shell Next.js. |
| 27 | `SelectPriceAdjustmentProfitLossList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 28 | `ExcelGet` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 29 | `GetExpiredDrugsGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 30 | `Index` (kế thừa `BaseController`) | /danh-muc-thuoc | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 31 | `Form` (kế thừa `BaseController`) | /danh-muc-thuoc | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 37. `MedicineStorageIOModeController` (`Controllers/MedicineStorageIOModeController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `MedicineStorageIOModeList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `Index` (kế thừa `BaseController`) | /phuong-thuc-xuat-nhap | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 3 | `Form` (kế thừa `BaseController`) | /phuong-thuc-xuat-nhap | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 38. `OutPatientPharmacyController` (`Controllers/OutPatientPharmacyController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `DrugArrangement` | /phat-thuoc-ngoai-tru | **SHELL** | Trang `.cshtml` gốc (`DrugArrangement`) → shell Next.js. |
| 2 | `DrugSearch` | /tra-cuu-ton-kho | **SHELL** | Trang `.cshtml` gốc (`DrugSearch`) → shell Next.js. |
| 3 | `MzPrescriptionQuery` | /phat-thuoc-ngoai-tru | **SHELL** | Trang `.cshtml` gốc (`MzPrescriptionQuery`) → shell Next.js. |
| 4 | `Loadconfig` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `SubmitConfig` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 6 | `RePrintMedicineDoc` | /phat-thuoc-ngoai-tru | **SHELL** | Trang `.cshtml` gốc (`RePrintMedicineDoc`) → shell Next.js. |
| 7 | `fyInfoSearch` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `initPYY` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 9 | `loadpyhj` | /phat-thuoc-ngoai-tru | **BLOCKED-JWT** | Gọi Sett.API qua `SiteSettAPIHelper` — cần token Sett.API (`GetTokenFromApi`, F-API-01 chờ user quyết). Đọc thật qua BFF `POST /api/pds/outpatient-pharmacy` (dot-163; ghi Updatefyzt chờ F-API-01; dot-2020 gỡ GET /api/pds/dispense trùng 0 caller). |
| 10 | `PyInfoSearch` | /phat-thuoc-ngoai-tru | **BLOCKED-JWT** | Gọi Sett.API qua `SiteSettAPIHelper` — cần token Sett.API (`GetTokenFromApi`, F-API-01 chờ user quyết). Đọc thật qua BFF `POST /api/pds/outpatient-pharmacy` (dot-163; ghi Updatefyzt chờ F-API-01; dot-2020 gỡ GET /api/pds/dispense trùng 0 caller). |
| 11 | `pyDeailInfoSearch` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 12 | `SetPyInfo` | /phat-thuoc-ngoai-tru | **BLOCKED-JWT** | Gọi Sett.API qua `SiteSettAPIHelper` — cần token Sett.API (`GetTokenFromApi`, F-API-01 chờ user quyết). Đọc thật qua BFF `POST /api/pds/outpatient-pharmacy` (dot-163; ghi Updatefyzt chờ F-API-01; dot-2020 gỡ GET /api/pds/dispense trùng 0 caller). |
| 13 | `DrugArrangementQuery` | /phat-thuoc-ngoai-tru | **SHELL** | Trang `.cshtml` gốc (`DrugArrangementQuery`) → shell Next.js. |
| 14 | `OutpatientDrugArrangementForzenQuery` | /phat-thuoc-ngoai-tru | **SHELL** | Trang `.cshtml` gốc (`OutpatientDrugArrangementForzenQuery`) → shell Next.js. |
| 15 | `QueryCfs` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 16 | `WaitingDispenseMedicineQuery` | /phat-thuoc-ngoai-tru | **BLOCKED-JWT** | Gọi Sett.API qua `SiteSettAPIHelper` — cần token Sett.API (`GetTokenFromApi`, F-API-01 chờ user quyết). Đọc thật qua BFF `POST /api/pds/outpatient-pharmacy` (dot-163; ghi Updatefyzt chờ F-API-01; dot-2020 gỡ GET /api/pds/dispense trùng 0 caller). |
| 17 | `GetCfInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 18 | `GetCfInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 19 | `QueryCfmx` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 20 | `QueryCfmx` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 21 | `GetXmAndSfsj` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 22 | `RpDetailQuery` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 23 | `QueryDrugArrangementRpByPage` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 24 | `QueryDrugArrangementRp` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 25 | `QueryDrugArrangementRpDetail` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 26 | `DrugArrangementReturn` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 27 | `DrugArrangement2018` | /phat-thuoc-ngoai-tru | **SHELL** | Trang `.cshtml` gốc (`DrugArrangement2018`) → shell Next.js. |
| 28 | `DrugArrangement2019` | /phat-thuoc-ngoai-tru | **SHELL** | Trang `.cshtml` gốc (`DrugArrangement2019`) → shell Next.js. |
| 29 | `DrugArrangementV2` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 30 | `SearchFyInfo` | /phat-thuoc-ngoai-tru | **BLOCKED-JWT** | Gọi Sett.API qua `SiteSettAPIHelper` — cần token Sett.API (`GetTokenFromApi`, F-API-01 chờ user quyết). Đọc thật qua BFF `POST /api/pds/outpatient-pharmacy` (dot-163; ghi Updatefyzt chờ F-API-01; dot-2020 gỡ GET /api/pds/dispense trùng 0 caller). |
| 31 | `SearchFyDetail` | /phat-thuoc-ngoai-tru | **BLOCKED-JWT** | Gọi Sett.API qua `SiteSettAPIHelper` — cần token Sett.API (`GetTokenFromApi`, F-API-01 chờ user quyết). Đọc thật qua BFF `POST /api/pds/outpatient-pharmacy` (dot-163; ghi Updatefyzt chờ F-API-01; dot-2020 gỡ GET /api/pds/dispense trùng 0 caller). |
| 32 | `DrugDelivery2018` | /phat-thuoc-ngoai-tru | **SHELL** | Trang `.cshtml` gốc (`DrugDelivery2018`) → shell Next.js. |
| 33 | `ChooseCf` | /phat-thuoc-ngoai-tru | **SHELL** | Trang `.cshtml` gốc (`ChooseCf`) → shell Next.js. |
| 34 | `GetFyXmAndSfsj` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 35 | `GetCfXX` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 36 | `GetFyCfInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 37 | `QueryFyCfmx` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 38 | `QueryFyCfmxV2` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 39 | `QueryFyCfmxV2_new` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 40 | `SearchCfList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 41 | `SearchRefundeRpDetail` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 42 | `SearchCfmx` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 43 | `ExecAllDeliveryDrug` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 44 | `SearchFyDetailInDrug` | /phat-thuoc-ngoai-tru | **BLOCKED-JWT** | Gọi Sett.API qua `SiteSettAPIHelper` — cần token Sett.API (`GetTokenFromApi`, F-API-01 chờ user quyết). Đọc thật qua BFF `POST /api/pds/outpatient-pharmacy` (dot-163; ghi Updatefyzt chờ F-API-01; dot-2020 gỡ GET /api/pds/dispense trùng 0 caller). |
| 45 | `GetFybz` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 46 | `SearchCfs` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 47 | `DrugRepercussion` | /phat-thuoc-ngoai-tru | **SHELL** | Trang `.cshtml` gốc (`DrugRepercussion`) → shell Next.js. |
| 48 | `SearchTyInfo` | /phat-thuoc-ngoai-tru | **BLOCKED-JWT** | Gọi Sett.API qua `SiteSettAPIHelper` — cần token Sett.API (`GetTokenFromApi`, F-API-01 chờ user quyết). Đọc thật qua BFF `POST /api/pds/outpatient-pharmacy` (dot-163; ghi Updatefyzt chờ F-API-01; dot-2020 gỡ GET /api/pds/dispense trùng 0 caller). |
| 49 | `SearchTyDetail` | /phat-thuoc-ngoai-tru | **BLOCKED-JWT** | Gọi Sett.API qua `SiteSettAPIHelper` — cần token Sett.API (`GetTokenFromApi`, F-API-01 chờ user quyết). Đọc thật qua BFF `POST /api/pds/outpatient-pharmacy` (dot-163; ghi Updatefyzt chờ F-API-01; dot-2020 gỡ GET /api/pds/dispense trùng 0 caller). |
| 50 | `SearchFyCfList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 51 | `ExecReturnStorage` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 52 | `PrescriptionDetailFrom` | /phat-thuoc-ngoai-tru | **SHELL** | Trang `.cshtml` gốc (`PrescriptionDetailFrom`) → shell Next.js. |
| 53 | `GetMzcfGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 54 | `GetMzcfGridDetailJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 55 | `GetTheLowerKsCodeList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 56 | `ElectronicPrescription` | /phat-thuoc-ngoai-tru | **SHELL** | Trang `.cshtml` gốc (`ElectronicPrescription`) → shell Next.js. |
| 57 | `GetElectronicPrescription` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 58 | `GetElectronicPrescriptionCfInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 59 | `QueryElectronicPrescriptionCfmx` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 60 | `GetCQjzdjInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 61 | `UpdateCfYsshyj` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 62 | `Index` (kế thừa `BaseController`) | /phat-thuoc-ngoai-tru | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 63 | `Form` (kế thừa `BaseController`) | /phat-thuoc-ngoai-tru | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 39. `PharmacyController` (`Controllers/PharmacyController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `RequisitionForm` | /linh-thuoc | **SHELL** | Trang `.cshtml` gốc (`RequisitionForm`) → shell Next.js. |
| 2 | `RequisitionGetNewDjh` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `RequisitionFybmSele` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `RequisitionSrmSele` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `SubmitRequisition` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 6 | `RequisitionSearchIndex` | /linh-thuoc | **SHELL** | Trang `.cshtml` gốc (`RequisitionSearchIndex`) → shell Next.js. |
| 7 | `RequisitionGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `RequisitionDetailList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 9 | `GetYpKcslAndYpdw` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 10 | `Index` (kế thừa `BaseController`) | /linh-thuoc | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 11 | `Form` (kế thừa `BaseController`) | /linh-thuoc | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 40. `PharmacyDepartmentController` (`Controllers/PharmacyDepartmentController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GetGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `GetFormJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `submitForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `Index` (kế thừa `BaseController`) | /kho-duoc | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 5 | `Form` (kế thừa `BaseController`) | /kho-duoc | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 41. `PharmacyDrugStorageController` (`Controllers/PharmacyDrugStorageController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `ReceiptQueryV2` | /duoc-khoa | **SHELL** | Trang `.cshtml` gốc (`ReceiptQueryV2`) → shell Next.js. |
| 2 | `SelectReceiptMainInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `SelectReceiptMainInfoV2` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `SelectDrupreparationInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `SelectReceipDetailInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 6 | `ReceiptApproval` | /duoc-khoa | **SHELL** | Trang `.cshtml` gốc (`ReceiptApproval`) → shell Next.js. |
| 7 | `SubmitReceiptApproval` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `SubmitDrupreparation` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 9 | `SelectStockTotal` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 10 | `SelectStockDetail` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 11 | `StockInventoryV2` | /duoc-khoa | **SHELL** | Trang `.cshtml` gốc (`StockInventoryV2`) → shell Next.js. |
| 12 | `StockInventoryV3` | /kiem-ke | **SHELL** | Trang `.cshtml` gốc (`StockInventoryV3`) → shell Next.js. **Lưu ý: action trả `View()` nhưng không có file `.cshtml` cùng tên trong repo** — trang gốc thiếu view. |
| 13 | `InventoryQuery` | /duoc-khoa | **SHELL** | Trang `.cshtml` gốc (`InventoryQuery`) → shell Next.js. |
| 14 | `InventoryQueryV2` | /duoc-khoa | **SHELL** | Trang `.cshtml` gốc (`InventoryQueryV2`) → shell Next.js. |
| 15 | `InventoryAction` | /duoc-khoa | **SHELL** | Trang `.cshtml` gốc (`InventoryAction`) → shell Next.js. |
| 16 | `InventoryActionV2` | /duoc-khoa | **SHELL** | Trang `.cshtml` gốc (`InventoryActionV2`) → shell Next.js. |
| 17 | `GetPDDateDropdownList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 18 | `GetMedicineCategoryList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 19 | `StartInventory` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 20 | `SelectInventoryInfoList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 21 | `InventoryInfoQuery` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 22 | `GetYfbmYpComplexYpSlandDw` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 23 | `SaveInventoryInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 24 | `SaveInventoryZsmInfo` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 25 | `EndInventory` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 26 | `CancelInventory` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 27 | `GetAccountList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 28 | `GetLastCarryTime` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 29 | `GetLastAccountPeriod` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 30 | `CarryOverMedicine` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 31 | `SelectCarryOverMedicineList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 32 | `GetAccountPeriodDropDownList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 33 | `GetMedicineFormulationList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 34 | `GetMedicineCategoryList2` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 35 | `PSIStatisticsInfoList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 36 | `PharmacyDepartmentList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 37 | `UpdateFph` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 38 | `Index` (kế thừa `BaseController`) | /duoc-khoa | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 39 | `Form` (kế thừa `BaseController`) | /duoc-khoa | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 42. `PharmacyWindowController` (`Controllers/PharmacyWindowController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GetWindowsInformation` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 2 | `GetFormJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `submitForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `PharmacyDepartmentList` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `Index` (kế thừa `BaseController`) | /quay-thuoc | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 6 | `Form` (kế thừa `BaseController`) | /quay-thuoc | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 43. `ReportController` (`Controllers/ReportController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `PrintReport` | /bao-cao | **SHELL** | Trang `.cshtml` gốc (`PrintReport`) → shell Next.js. |

## 44. `SysMedicineController` (`Controllers/SysMedicineController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `SysMedicineAdd` | /danh-muc-he-thong | **SHELL** | Trang `.cshtml` gốc (`SysMedicineAdd`) → shell Next.js. |
| 2 | `GetGridJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 3 | `GetFloatingYPXXJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 4 | `GetYbName` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 5 | `GetFloatingYPXNHXXJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 6 | `submitForm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 7 | `GetFormJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 8 | `GetPcSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 9 | `GetKssById` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 10 | `GetAllYfbm` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 11 | `GetEmpowermentPharmacyDepartment` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 12 | `GetItemDetailsByCode` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 13 | `GetUsageFloat` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 14 | `GetListSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 15 | `GetSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 16 | `GetTreeSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 17 | `GetypjxListSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 18 | `GetypdwListSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 19 | `GettsypbzSelectJson` | — | **BLOCKED-NO-API** | Đọc/ghi qua domain service / repo → DB PDS nội bộ — domain service / repo của PDS Web 5237 (chỉ PDS Web 5237 đọc được). |
| 20 | `Index` (kế thừa `BaseController`) | /danh-muc-he-thong | **SHELL** | Trang danh sách mặc định của controller — shell Next.js ở trang của controller. |
| 21 | `Form` (kế thừa `BaseController`) | /danh-muc-he-thong | **SHELL** | Form thêm/sửa mặc định — shell Next.js ở trang của controller (submit hiện chặn thật, không lưu giả). |

## 45. `SystemManagerController` (`Controllers/SystemManagerController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Index` | /he-thong | **BLOCKED-NO-API** | Trả `View()` nhưng **không có file view nào** cho SystemManager trong repo — trang chết ở bản gốc. |

## 46. `testPrintController` (`Controllers/testPrintController.cs`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Index` | — | **HARD-BAN** | Trang in thử của vendor (`Views/testPrint/Index.cshtml`), không phải nghiệp vụ. |

## 47. PDS.API — `Newtouch.PDS.API` (port 5337, đang SHED)

Tất cả endpoint đều `[DefaultAuthorize]` — cần token Redis do `POST api/Auth/GetToken`
cấp (cần app đăng ký + `Authorized()` qua `AccessIdentity` — cùng quyết credential app
nội bộ đang chờ). `GetTokenbyProxy` giữ quirk gốc: code vẫn SUCCESS ngay cả khi
`Authorized()` trả false (chỉ khác `sub_msg`) — client phải kiểm tra `data.token` null.
`StockController.cs:22` ghi chú: không token vẫn qua khi có `Timestamp` (lỗ hổng anon 5337)
— BFF không khai thác lỗ hổng này, vẫn ghi BLOCKED và không gọi PDS.API khi chưa có token.

| # | Controller / Endpoint | Trạng thái | Ghi chú |
|---|---|---|---|
| 1 | Auth — `POST api/Auth/GetToken`, `GetTokenbyProxy` | **BLOCKED-JWT** | Cấp token Redis — cần app đăng ký + Authorized(). Không tự gọi khi chưa có credential. |
| 2 | ClinicTfOperate — `UpdateCfByTf` | **BLOCKED-NO-API** | Cập nhật đơn thuốc theo toa — cần token PDS.API + dữ liệu PDS. |
| 3 | DeptPharmacyDrugs — `GetDeptPharmacyDrugs` | **BLOCKED-NO-API** | Thuốc của dược khoa — cần token PDS.API. |
| 4 | Home — `Index` | **BLOCKED-NO-API** | Trang mặc định API — không phải dữ liệu dược. |
| 5 | Hospitalization — `ZYTYInterface` | **BLOCKED-NO-API** | Trả thuốc nội trú — join `NewtouchHIS_Base.dbo.V_C_xt_yp`; cần token PDS.API. |
| 6 | Outpatient — `SupplementPatientBaseInfo` | **BLOCKED-NO-API** | Bổ sung thông tin bệnh nhân ngoại trú — cần token PDS.API. |
| 7 | PharmacyDepartment — `EmpowermentPharmacyDepartmentQuery` | **DONE (dot-73 #82)** | Bộ phận nhà thuốc theo ypId — BFF `/api/pds/pharmacy-departments` + trang `/tra-cuu-bo-phan-nha-thuoc` (probe ep6/ep9: ypId 980 → 2 dòng). `EmpowermentPharmacyDepartment` / `EmpowermentPharmacyDepartmentAndRemoveOld` (ghi) vẫn BLOCKED — chờ quyết #1. dot-105 #107 xác minh lại: probe ypId 822 (Aspirin) → 3 dòng, 999999 → []; nhãn mzzybz theo form vendor + test `pds-pharmacy-dept.test.ts`; adopt trình duyệt chờ parent verify (coordinator không có mật khẩu demo). dot-106 #112: tab (a) "Nhà thuốc cấp phát" trên chi tiết thuốc `/tra-cuu-ton-kho` (bấm "Xem") tái dùng đúng BFF này + bảng AppTable với nhãn mzzybz (sửa lỗi hiển thị số thô còn lại ở StockSearch) + test `pds-drug-detail-360.test.ts`. |
| 8 | ResourcesOperate — `OutpatientBook` / `OutpatientBookModify` / `OutpatientCancelPartBook` / `OutpatientCancelAllBook` / `OutpatientCancelDjYpReturn` / `OutpatientCommit` / `OutpatientPartReturnBeforeDispensingMedicine` / `OutpatientCancelArrangement` / `HospitalizatiionReturnDispensingMedicine` (9) | **BLOCKED-NO-API** | Đặt / hủy / trả thuốc ngoại trú + nội trú — cần token PDS.API. |
| 9 | Stock — `Query` | **DONE (dot-73 #82)** | Tồn kho thuốc — BFF `/api/pds/stock` + trang `/tra-cuu-ton-kho` (app-token AuthCenter; probe ep1/ep12: kho 18 → 216/300 dòng; KHÔNG có lô/hạn dùng nên không lọc "sắp hết hạn", không có lịch sử nhập/xuất lô). `PrepareMedicine` / `WithdrawalPreparation` / `PrepareMedicineReturn` / `WithdrawalPreparationReturn` (ghi) vẫn BLOCKED — chờ quyết #1. BFF `/api/pds/inventory` 503 chết đã gỡ dot-2009 (0 caller; `/ton-kho` parity thật dot-162). dot-106 #112: tab (b) "Tồn kho theo nhà thuốc" trên chi tiết thuốc CHƯA MỞ ĐƯỢC — GetAppToken target "PDS" → 40004 (chưa có friend row His.NextJS→PDS, probe-gate G2); tab chỉ hiện thông báo chờ quyết #106 trung thực, KHÔNG gọi Stock/query, KHÔNG hiện số 0 giả (probe G3 cross-aud chỉ để kiểm chứng: Aspirin kysl 150 tại 00000019, 0 tại 00000020, mồ côi 00001949 → []; kscl luôn 0 nên khi mở khóa chỉ hiện kysl/djsl). |
| 10 | Test — `TestMultithreadTrans` / `TestEFDbTransaction` | **HARD-BAN** | Endpoint test transaction — không phải nghiệp vụ, không gọi. |
| 11 | Values — `Get` / `Get(id)` / `Post` / `Put` / `Delete` (scaffold) | **HARD-BAN** | Controller scaffold mặc định — không phải dữ liệu dược. |
| 12 | Zyypyz — `Yzzx` | **BLOCKED-NO-API** | Thực hiện y lệnh thuốc nội trú — cần token PDS.API. |

## 48. Tổng kết phân loại (536 action Web + 32 endpoint PDS.API)

- **DONE: 4** (Login/Index, CheckLogin, OutLogin, Home/About) + 3 endpoint BFF AllowAnonymous (`CheckPwd`, `GetMediUsageList`, `GetDrugFormulationUsageList`) + 2 endpoint PDS.API dot-73 #82 (`Stock/query`, `PharmacyDepartment/EmpowermentPharmacyDepartmentQuery`).
- **SHELL: 202** trang Next.js (32 route: `/`, `/login`, `/chon-co-so`, `/gioi-thieu` + 28 trang shell dược — xem `src/app/`).
- **BLOCKED-JWT: 14** action Web (9 gọi Sett.API + UALogin + GetUALoginAddres + SwithOrg + SyncSysConfigParams + GetMenuList) + 2 endpoint Auth PDS.API.
- **BLOCKED-NO-API: 314** action Web + 8 nhóm endpoint PDS.API (25 endpoint; 2 endpoint đã DONE ở dot-73 #82).
- **HARD-BAN: 2** (`testPrint/Index`, `GetAuthCode`) + Test/Values PDS.API (7 endpoint scaffold/test).
- **Tổng: 536 action Web** — khớp 449 tự viết + 77 kế thừa Index/Form + 4 kế thừa Login + 6 kế thừa ClientsData.

## 49. Việc còn lại / deferred (không tự quyết)

- #112 chi tiết thuốc 360° (dot-106): tab (a) "Nhà thuốc cấp phát" DONE (tái dùng BFF `/api/pds/pharmacy-departments`); tab (b) "Tồn kho theo nhà thuốc" CHỜ QUYẾT friend row His.NextJS→PDS (#106) — khi có quyết, tab (b) gọi Stock/query lặp theo từng yfbmCode của tab (a), hiện kysl + djsl, cờ "Hết hàng" khi kysl = 0, thuốc mồ côi → [] kèm ghi chú "chưa có trong danh mục chuẩn".
- xt_sfdl options A–F / G40 — chờ user quyết (xem §0 lưu ý 7).
- PDS-07 menu cleanup script — cần phê duyệt riêng, không chạy (xem §0 lưu ý 8).
- K26-D1 (header `PriceAdjustmentApproval` clip) + K37-D1 (lưới kiểm kê squeeze mobile) — deferred (xem §0 lưu ý 9).
- `SubmitMR` không có transaction (D-G20-SUBMITMR-TX-001) — khi mở khóa phải giữ đúng hành vi gốc, không tự thêm transaction lén.
- `Home/SwithOrgSuccessOprBeforeSave` là hook của base nhị phân FrameworkBase.MultiOrg đã mất — không action nào gọi nữa; mẫu đơn-org chỉ success khi đổi về đúng org hiện tại.
- 2 action trả `View()` nhưng không có file `.cshtml` cùng tên: `Purchase/PurchaseAdd` (OutOrInStoredManage) và `PharmacyDrugStorage/StockInventoryV3` — trang gốc thiếu view, shell Next.js vẫn có trang với ghi chú này.
- `Home/Default` là dashboard thật (không hard-ban) nhưng số liệu chờ mở khóa — không copy số nào sang dashboard mới.

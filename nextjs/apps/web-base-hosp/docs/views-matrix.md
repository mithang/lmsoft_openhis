# X-02 — Matrix views .cshtml HOSP.Web (web-base-hosp, review83, dot-2546)

Base kiểm kê: V2.2 `090dc0349`. Nguồn gốc:
`Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web` — đúng **184** file `.cshtml`
(131 Views + 53 Areas; 66 Index / 51 Form / 16 partial / 8 Details;
51 file còn lại gồm 8 Details + 43 view tên riêng). Mỗi view đúng
một dòng trong bảng dưới, đường dẫn tương đối repo đầy đủ.

Quy trình 6 bước (Planning → Review → Development → Testing →
Review → Publishing): nghiên cứu gốc trước khi map — legacy path suy
từ vị trí view theo route `Program.cs`
(`{controller}/{action}`, `{area}/{controller}/{action}`),
đối chiếu bảng redirect đã chứng minh
`src/lib/legacy-route-redirects.ts` (dot-2537), ma trận verify386
(trạng thái từng action), và page thật trong `src/app`. Senior
self-approve: không suy diễn route cho view không action; view mồ
côi/chết ở gốc ghi DEAD-AT-ORIGIN thay vì bịa đích, BHYT ActiveX
ghi BLOCKED. Chỉ docs + lock test, không sửa `src`, không xóa
Web MVC (cổng 100 vòng review 100% + parent verify).

Phân loại (tổng 184): PASS-REDIRECT 126 + PARTIAL-ROUTE 25 +
DETAILS 7 + SHARED 16 + DEAD-AT-ORIGIN 9 + BLOCKED 1 = 184.

- **PASS-REDIRECT**: view có action PASS trong verify386 và dòng
  redirect legacy tương ứng; đích là page Next thật. Gồm
  `Views/Department/Details.cshtml` (Details duy nhất đã PASS).
- **PARTIAL-ROUTE**: đã có page Next tương đương nhưng action còn
  PARTIAL (nhiều dòng thuộc nhóm 56 route kế thừa chờ user ký dù
  view thật tồn tại — matrix này làm rõ điểm đó, không tự nâng).
- **DETAILS**: 7 view Details còn lại, chi tiết gộp form Sửa/modal
  ở Next, thuộc Details-superset/nhóm 56 chờ parent/user ký.
- **SHARED**: layout/partial/imports/error dùng chung, tương đương
  Shell/layout/BaseCrudClient/component hoặc trang lỗi Next,
  không có route riêng.
- **DEAD-AT-ORIGIN**: Demo/DataMedicalInsurance (STUB/MISSING chờ
  user xác nhận bỏ) + 6 view mồ côi không action tương ứng ở gốc
  (grep controller tại base trên).
- **BLOCKED**: `_YibaoCommonView` ActiveX BHYT Windows-only.

Residual X-02: matrix này chốt kiểm kê + đích route, chưa đối
chiếu từng field/label/validation của từng view (việc của các
slice họ chức năng); PARTIAL/DETAILS/DEAD/BLOCKED giữ nguyên chờ
quyết định đã trình, không tự promote.

| View gốc (tương đối repo) | Loại | Đích Next | Ghi chú / matrixId |
|---|---|---|---|
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/AccessManage/Views/Registor/Form.cshtml` | PARTIAL-ROUTE | `/he-thong/dang-ky-truy-cap` | A163 PARTIAL, lưới 502 vendor DDL xt_accessregistor |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/AccessManage/Views/Registor/Index.cshtml` | PARTIAL-ROUTE | `/he-thong/dang-ky-truy-cap` | A426 PARTIAL nhóm 56 kế thừa, view thật |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/AccessManage/Views/_ViewImports.cshtml` | SHARED | — | imports Razor, Next dùng tsconfig/import React |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/PharmacyDrugStorage/Views/SysMedicineClassification/Form.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/phan-loai-thuoc` | A472 PASS, redirect legacy /PharmacyDrugStorage/SysMedicineClassification/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/PharmacyDrugStorage/Views/SysMedicineClassification/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/phan-loai-thuoc` | A471 PASS, redirect legacy /PharmacyDrugStorage/SysMedicineClassification/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/PharmacyDrugStorage/Views/SysMedicineFormulation/CorrelationUsage.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/dang-bao-che` | A297 PASS, redirect legacy /PharmacyDrugStorage/SysMedicineFormulation/CorrelationUsage |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/PharmacyDrugStorage/Views/SysMedicineFormulation/Form.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/dang-bao-che` | A475 PASS, redirect legacy /PharmacyDrugStorage/SysMedicineFormulation/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/PharmacyDrugStorage/Views/SysMedicineFormulation/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/dang-bao-che` | A474 PASS, redirect legacy /PharmacyDrugStorage/SysMedicineFormulation/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/PharmacyDrugStorage/Views/SysMedicineStorageIOMode/Form.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` | A478 PASS, redirect legacy /PharmacyDrugStorage/SysMedicineStorageIOMode/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/PharmacyDrugStorage/Views/SysMedicineStorageIOMode/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` | A477 PASS, redirect legacy /PharmacyDrugStorage/SysMedicineStorageIOMode/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/PharmacyDrugStorage/Views/SysMedicineUnit/Form.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/don-vi-thuoc` | A481 PASS, redirect legacy /PharmacyDrugStorage/SysMedicineUnit/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/PharmacyDrugStorage/Views/SysMedicineUnit/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/don-vi-thuoc` | A480 PASS, redirect legacy /PharmacyDrugStorage/SysMedicineUnit/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/PharmacyDrugStorage/Views/SysMedicineUsage/Form.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/cach-dung-thuoc` | A313 PASS, redirect legacy /PharmacyDrugStorage/SysMedicineUsage/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/PharmacyDrugStorage/Views/SysMedicineUsage/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/cach-dung-thuoc` | A316 PASS, redirect legacy /PharmacyDrugStorage/SysMedicineUsage/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/PharmacyDrugStorage/Views/_ViewImports.cshtml` | SHARED | — | imports Razor, Next dùng tsconfig/import React |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/ProductManage/Views/ProductCrkfs/Form.cshtml` | PASS-REDIRECT | `/san-pham/phuong-thuc-nhap-xuat` | A415 PASS, redirect legacy /ProductManage/ProductCrkfs/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/ProductManage/Views/ProductCrkfs/Index.cshtml` | PASS-REDIRECT | `/san-pham/phuong-thuc-nhap-xuat` | A414 PASS, redirect legacy /ProductManage/ProductCrkfs/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/ProductManage/Views/ProductType/Form.cshtml` | PASS-REDIRECT | `/san-pham/loai-san-pham` | A418 PASS, redirect legacy /ProductManage/ProductType/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/ProductManage/Views/ProductType/Index.cshtml` | PASS-REDIRECT | `/san-pham/loai-san-pham` | A417 PASS, redirect legacy /ProductManage/ProductType/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/ProductManage/Views/ProductUnit/Form.cshtml` | PASS-REDIRECT | `/san-pham/don-vi-san-pham` | A421 PASS, redirect legacy /ProductManage/ProductUnit/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/ProductManage/Views/ProductUnit/Index.cshtml` | PASS-REDIRECT | `/san-pham/don-vi-san-pham` | A420 PASS, redirect legacy /ProductManage/ProductUnit/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/ProductManage/Views/_ViewImports.cshtml` | SHARED | — | imports Razor, Next dùng tsconfig/import React |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Settlement/Views/GzybBaseInfo/Index.cshtml` | PASS-REDIRECT | `/thanh-toan/co-so-bao-hiem-y-te` | A073 PASS, redirect legacy /Settlement/GzybBaseInfo/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Settlement/Views/GzybBaseInfo/MedicalInsuranceCatalogue.cshtml` | PASS-REDIRECT | `/thanh-toan/co-so-bao-hiem-y-te` | A074 PASS, redirect legacy /Settlement/GzybBaseInfo/MedicalInsuranceCatalogue |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Settlement/Views/SysDiagnosis/Form.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/chan-doan` | A456 PASS, redirect legacy /Settlement/SysDiagnosis/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Settlement/Views/SysDiagnosis/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/chan-doan` | A455 PASS, redirect legacy /Settlement/SysDiagnosis/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Settlement/Views/SysTCMSyndrome/Form.cshtml` | PARTIAL-ROUTE | `/du-lieu-co-ban/chung-hau-dong-y` | A490/A491 PARTIAL mirror Areas/Views, Sửa chưa chứng minh 0 dòng |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Settlement/Views/SysTCMSyndrome/Index.cshtml` | PARTIAL-ROUTE | `/du-lieu-co-ban/chung-hau-dong-y` | A490/A491 PARTIAL mirror Areas/Views, Sửa chưa chứng minh 0 dòng |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Settlement/Views/_ViewImports.cshtml` | SHARED | — | imports Razor, Next dùng tsconfig/import React |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Application/Form.cshtml` | PASS-REDIRECT | `/to-chuc/ung-dung` | A363 PASS, redirect legacy /Sys/Application/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Application/Index.cshtml` | PASS-REDIRECT | `/to-chuc/ung-dung` | A362 PASS, redirect legacy /Sys/Application/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Application/Organizes.cshtml` | PASS-REDIRECT | `/to-chuc/ung-dung` | A012 PASS, redirect legacy /Sys/Application/Organizes |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Combination/CatalogComparison.cshtml` | PARTIAL-ROUTE | `/to-chuc/to-hop` | A021 PARTIAL, đối chiếu BHYT YiBao ngoài chưa tích hợp |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Combination/Index.cshtml` | PASS-REDIRECT | `/to-chuc/to-hop` | A029 PASS, redirect legacy /Sys/Combination/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Combination/materialIndex.cshtml` | PASS-REDIRECT | `/to-chuc/to-hop` | A033 PASS, redirect legacy /Sys/Combination/materialIndex |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Combination/projectIndex.cshtml` | PASS-REDIRECT | `/to-chuc/to-hop` | A034 PASS, redirect legacy /Sys/Combination/projectIndex |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Duty/Form.cshtml` | PASS-REDIRECT | `/to-chuc/chuc-vu` | A384 PASS, redirect legacy /Sys/Duty/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Duty/Index.cshtml` | PASS-REDIRECT | `/to-chuc/chuc-vu` | A383 PASS, redirect legacy /Sys/Duty/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/ItemsData/Form.cshtml` | PASS-REDIRECT | `/tu-dien` | A387 PASS, redirect legacy /Sys/ItemsData/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/ItemsData/Index.cshtml` | PASS-REDIRECT | `/tu-dien` | A386 PASS, redirect legacy /Sys/ItemsData/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/ItemsType/Form.cshtml` | PASS-REDIRECT | `/tu-dien/loai-tu-dien` | A390 PASS, redirect legacy /Sys/ItemsType/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/ItemsType/Index.cshtml` | PASS-REDIRECT | `/tu-dien/loai-tu-dien` | A389 PASS, redirect legacy /Sys/ItemsType/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Organize/Applications.cshtml` | DEAD-AT-ORIGIN | — | không action Applications trong OrganizeController, view mồ côi ở gốc |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Organize/Details.cshtml` | DETAILS | `/to-chuc` | A407 PARTIAL Details-superset/56, mirror Areas |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Organize/Form.cshtml` | PASS-REDIRECT | `/to-chuc` | A406 PASS, redirect legacy /Sys/Organize/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/Organize/Index.cshtml` | PASS-REDIRECT | `/to-chuc` | A405 PASS, redirect legacy /Sys/Organize/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/SysGlobalConfig/Form.cshtml` | PARTIAL-ROUTE | `/he-thong/cau-hinh-toan-cuc` | A459 PARTIAL nhóm 56 kế thừa, view thật |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/SysGlobalConfig/Index.cshtml` | PARTIAL-ROUTE | `/he-thong/cau-hinh-toan-cuc` | A458 PARTIAL nhóm 56 kế thừa, view thật |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/SysNation/Form.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/dan-toc` | A485 PASS, redirect legacy /Sys/SysNation/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/SysNation/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/dan-toc` | A484 PASS, redirect legacy /Sys/SysNation/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/SysNationality/Form.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/quoc-tich` | A488 PASS, redirect legacy /Sys/SysNationality/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/SysNationality/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/quoc-tich` | A487 PASS, redirect legacy /Sys/SysNationality/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Areas/Sys/Views/_ViewImports.cshtml` | SHARED | — | imports Razor, Next dùng tsconfig/import React |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/AntibioticType/AntibioticTypeQuerry.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/loai-khang-sinh` | A001 PASS, redirect legacy /AntibioticType/AntibioticTypeQuerry |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/AntibioticType/AntibioticTypeSettingForm.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/loai-khang-sinh` | A002 PASS, redirect legacy /AntibioticType/AntibioticTypeSettingForm |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ChargeCategory/Form.cshtml` | PASS-REDIRECT | `/thanh-toan/phan-loai-phi` | A366 PASS, redirect legacy /ChargeCategory/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ChargeCategory/Index.cshtml` | PASS-REDIRECT | `/thanh-toan/phan-loai-phi` | A365 PASS, redirect legacy /ChargeCategory/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/ChargeCategoryBase/Form.cshtml` | DEAD-AT-ORIGIN | — | view lồng không controller/action tương ứng, mồ côi ở gốc |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/ChargeItemForm.cshtml` | PASS-REDIRECT | `/he-thong/thu-vien-chung` | A035 PASS, redirect legacy /CommonLibrary/ChargeItemForm |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/Index.cshtml` | PARTIAL-ROUTE | `/he-thong/thu-vien-chung` | A370 PARTIAL nhóm 56 kế thừa, view thật |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/SysCommonChargeCategoryForm.cshtml` | PASS-REDIRECT | `/he-thong/thu-vien-chung` | A041 PASS, redirect legacy /CommonLibrary/SysCommonChargeCategoryForm |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/SysCommonMedicineAdd.cshtml` | PASS-REDIRECT | `/he-thong/thu-vien-chung` | A042 PASS, redirect legacy /CommonLibrary/SysCommonMedicineAdd |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/SysCommonStuffAdd.cshtml` | PASS-REDIRECT | `/he-thong/thu-vien-chung` | A043 PASS, redirect legacy /CommonLibrary/SysCommonStuffAdd |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/SysMedicalOrderFrequencyForm.cshtml` | PASS-REDIRECT | `/he-thong/thu-vien-chung` | A044 PASS, redirect legacy /CommonLibrary/SysMedicalOrderFrequencyForm |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Consult/ExpertForm.cshtml` | PASS-REDIRECT | `/he-thong/tu-van` | A047 PASS, redirect legacy /Consult/ExpertForm |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Consult/Index.cshtml` | PASS-REDIRECT | `/he-thong/tu-van` | A051 PASS, redirect legacy /Consult/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Consult/NormalForm.cshtml` | PASS-REDIRECT | `/he-thong/tu-van` | A053 PASS, redirect legacy /Consult/NormalForm |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/DataMedicalInsurance/Index.cshtml` | DEAD-AT-ORIGIN | — | A054 STUB, trang chết ở gốc nút không handler, chờ user xác nhận bỏ |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Demo/Form.cshtml` | DEAD-AT-ORIGIN | — | A378 MISSING, controller rỗng view mồ côi, chờ user xác nhận bỏ |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Demo/Index.cshtml` | DEAD-AT-ORIGIN | — | A377 MISSING, controller rỗng view mồ côi, chờ user xác nhận bỏ |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Department/Details.cshtml` | PASS-REDIRECT | `/to-chuc/khoa-phong` | A382 PASS, redirect legacy /Department/Details |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Department/Form.cshtml` | PASS-REDIRECT | `/to-chuc/khoa-phong` | A381 PASS, redirect legacy /Department/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Department/Index.cshtml` | PASS-REDIRECT | `/to-chuc/khoa-phong` | A380 PASS, redirect legacy /Department/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Department/WardInfo.cshtml` | PASS-REDIRECT | `/to-chuc/khoa-phong` | A062 PASS, redirect legacy /Department/WardInfo |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Duty/Index.cshtml` | PASS-REDIRECT | `/to-chuc/chuc-vu` | A383 PASS, redirect legacy /Duty/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Home/About.cshtml` | PASS-REDIRECT | `/gioi-thieu` | A076 PASS, redirect legacy /Home/About |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Home/Default.cshtml` | PASS-REDIRECT | `/` | A077 PASS, redirect legacy /Home/Default |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Home/Index.cshtml` | PASS-REDIRECT | `/` | A080 PASS, redirect legacy /Home/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Home/Notice.cshtml` | PARTIAL-ROUTE | `/thong-bao` | A081 PARTIAL, nguồn MsgQueue khác Notice gốc |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Home/UserOrgChoose.cshtml` | PASS-REDIRECT | `/chon-co-so` | A083 PASS, redirect legacy /Home/UserOrgChoose |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ItemsData/Form.cshtml` | PASS-REDIRECT | `/tu-dien` | A387 PASS, redirect legacy /ItemsData/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ItemsData/Index.cshtml` | PASS-REDIRECT | `/tu-dien` | A386 PASS, redirect legacy /ItemsData/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ItemsType/Form.cshtml` | PASS-REDIRECT | `/tu-dien/loai-tu-dien` | A390 PASS, redirect legacy /ItemsType/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ItemsType/Index.cshtml` | PASS-REDIRECT | `/tu-dien/loai-tu-dien` | A389 PASS, redirect legacy /ItemsType/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Login/Index.cshtml` | PASS-REDIRECT | `/login` | A094 PASS, redirect legacy /Login/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/MedicineSupplier/Form.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/nha-cung-cap-thuoc` | A397 PASS, redirect legacy /MedicineSupplier/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/MedicineSupplier/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/nha-cung-cap-thuoc` | A396 PASS, redirect legacy /MedicineSupplier/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Module/Details.cshtml` | DETAILS | `/to-chuc/menu` | A401 PARTIAL Details view thật chỉ-đọc, chờ ký |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Module/Form.cshtml` | PASS-REDIRECT | `/to-chuc/menu` | A400 PASS, redirect legacy /Module/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Module/Index.cshtml` | PASS-REDIRECT | `/to-chuc/menu` | A399 PASS, redirect legacy /Module/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Module/Organizes.cshtml` | DEAD-AT-ORIGIN | — | không action Organizes trong ModuleController, view mồ côi ở gốc |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ModuleButton/CloneButton.cshtml` | DEAD-AT-ORIGIN | — | không action CloneButton, view mồ côi ở gốc |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ModuleButton/Details.cshtml` | DETAILS | `/to-chuc/nut-chuc-nang` | A404 PARTIAL Details-superset/56 |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ModuleButton/Form.cshtml` | PARTIAL-ROUTE | `/to-chuc/nut-chuc-nang` | A403 PARTIAL nhóm 56 kế thừa, view thật |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ModuleButton/Index.cshtml` | PASS-REDIRECT | `/to-chuc/nut-chuc-nang` | A402 PASS, redirect legacy /ModuleButton/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ModuleButton/Organizes.cshtml` | PARTIAL-ROUTE | `/to-chuc/nut-chuc-nang` | A111 PARTIAL, residual zt=1 |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Organize/Details.cshtml` | DETAILS | `/to-chuc` | A407 PARTIAL Details-superset/56 |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Organize/Form.cshtml` | PASS-REDIRECT | `/to-chuc` | A406 PASS, redirect legacy /Organize/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Organize/Index.cshtml` | PASS-REDIRECT | `/to-chuc` | A405 PASS, redirect legacy /Organize/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/PharmacyDepartment/Form.cshtml` | PARTIAL-ROUTE | `/du-lieu-co-ban/khoa-duoc` | A409 PARTIAL nhóm 56, view thật, live PASS chờ ký |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/PharmacyDepartment/Index.cshtml` | PARTIAL-ROUTE | `/du-lieu-co-ban/khoa-duoc` | A408 PARTIAL nhóm 56, view thật, live PASS chờ ký |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/PharmacyDepartment/OpenMadicineForm.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/khoa-duoc` | A128 PASS, redirect legacy /PharmacyDepartment/OpenMadicineForm |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/PharmacyDepartment/OpenMedicineIndex.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/khoa-duoc` | A129 PASS, redirect legacy /PharmacyDepartment/OpenMedicineIndex |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/PharmacyWindow/Form.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/cua-so-phat-thuoc` | A412 PASS, redirect legacy /PharmacyWindow/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/PharmacyWindow/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/cua-so-phat-thuoc` | A411 PASS, redirect legacy /PharmacyWindow/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/RehabChargeClassification/Form.cshtml` | PASS-REDIRECT | `/phuc-hoi/phan-loai-phi` | A169 PASS, redirect legacy /RehabChargeClassification/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/RehabChargeClassification/Index.cshtml` | PARTIAL-ROUTE | `/phuc-hoi/phan-loai-phi` | A428 PARTIAL nhóm 56 kế thừa, view thật |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/RehabChargeItem/Form.cshtml` | PARTIAL-ROUTE | `/phuc-hoi/hang-muc-phi` | A174 PARTIAL |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/RehabChargeItem/Index.cshtml` | PARTIAL-ROUTE | `/phuc-hoi/hang-muc-phi` | A430 PARTIAL nhóm 56 kế thừa, view thật |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/RehabChargeItemComparison/Form.cshtml` | PARTIAL-ROUTE | `/phuc-hoi/doi-chieu-hang-muc` | A180 PARTIAL |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/RehabChargeItemComparison/Index.cshtml` | PARTIAL-ROUTE | `/phuc-hoi/doi-chieu-hang-muc` | A185 PARTIAL nhóm 56, view thật |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ReportManagement/Form.cshtml` | PASS-REDIRECT | `/he-thong/bao-cao` | A187 PASS, redirect legacy /ReportManagement/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ReportManagement/Index.cshtml` | PASS-REDIRECT | `/he-thong/bao-cao` | A191 PASS, redirect legacy /ReportManagement/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/ReportManagement/MianForm.cshtml` | PASS-REDIRECT | `/he-thong/bao-cao` | A192 PASS, redirect legacy /ReportManagement/MianForm |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Role/Details.cshtml` | DETAILS | `/to-chuc/vai-tro` | A436 PARTIAL Details-superset/56 |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Role/Form.cshtml` | PASS-REDIRECT | `/to-chuc/vai-tro` | A435 PASS, redirect legacy /Role/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Role/Index.cshtml` | PASS-REDIRECT | `/to-chuc/vai-tro` | A434 PASS, redirect legacy /Role/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Role/Users.cshtml` | DEAD-AT-ORIGIN | — | không action Users, gốc dùng User/Selector, Next selector ở vai-tro |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Shared/Error.cshtml` | SHARED | src/app/error.tsx + not-found.tsx + forbidden | trang lỗi Next dot-2532, không route riêng |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Shared/_BottomButtonsView.cshtml` | SHARED | — | nút cuối form, Next button component |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Shared/_Form.cshtml` | SHARED | — | khung form modal, Next form/modal component |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Shared/_Index.cshtml` | SHARED | — | khung danh sách jqGrid, Next BaseCrudClient |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Shared/_Layout.cshtml` | SHARED | — | layout gốc, Next Shell + layout.tsx |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Shared/_LayoutIndex.cshtml` | SHARED | — | layout danh sách, Next Shell + BaseCrudClient |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Shared/_MiddleButtonsView.cshtml` | SHARED | — | nút giữa form, Next button component |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Shared/_OrganizeIdDDLToolbarSearchView.cshtml` | SHARED | — | lọc tổ chức, Next org-scope/selector component |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Shared/_YibaoCommonView.cshtml` | BLOCKED | — | ActiveX BHYT Windows-only, nhóm BHYT ngoài chờ user/vendor |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Shared/_crossDomain.cshtml` | SHARED | — | iframe cross-domain gốc, Next không dùng, SSO cookie adopt |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Staff/ConsultInfo.cshtml` | PASS-REDIRECT | `/to-chuc/nhan-vien` | A205 PASS, redirect legacy /Staff/ConsultInfo |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Staff/Details.cshtml` | DETAILS | `/to-chuc/nhan-vien` | A442 PARTIAL Details-superset/56 |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Staff/Duties.cshtml` | PASS-REDIRECT | `/to-chuc/nhan-vien` | A206 PASS, redirect legacy /Staff/Duties |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Staff/ExcelExportChooseColumns.cshtml` | PASS-REDIRECT | `/to-chuc/nhan-vien` | A207 PASS, redirect legacy /Staff/ExcelExportChooseColumns |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Staff/Form.cshtml` | PASS-REDIRECT | `/to-chuc/nhan-vien` | A441 PASS, redirect legacy /Staff/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Staff/Index.cshtml` | PASS-REDIRECT | `/to-chuc/nhan-vien` | A440 PASS, redirect legacy /Staff/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Staff/Selector.cshtml` | PASS-REDIRECT | `/to-chuc/nhan-vien` | A216 PASS, redirect legacy /Staff/Selector |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Staff/WardInfo.cshtml` | PASS-REDIRECT | `/to-chuc/nhan-vien` | A221 PASS, redirect legacy /Staff/WardInfo |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysAgriInsuranceChargeCategory/Form.cshtml` | PASS-REDIRECT | `/thanh-toan/phan-loai-bao-hiem-nong-nghiep` | A444 PASS, redirect legacy /SysAgriInsuranceChargeCategory/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysAgriInsuranceChargeCategory/Index.cshtml` | PASS-REDIRECT | `/thanh-toan/phan-loai-bao-hiem-nong-nghiep` | A443 PASS, redirect legacy /SysAgriInsuranceChargeCategory/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysChargeCategoryTypeRelation/Form.cshtml` | PASS-REDIRECT | `/thanh-toan/quan-he-phan-loai-phi` | A447 PASS, redirect legacy /SysChargeCategoryTypeRelation/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysChargeCategoryTypeRelation/Index.cshtml` | PASS-REDIRECT | `/thanh-toan/quan-he-phan-loai-phi` | A446 PASS, redirect legacy /SysChargeCategoryTypeRelation/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysChargeClassification/Form.cshtml` | PARTIAL-ROUTE | `/thanh-toan/danh-muc-phan-loai-phi` | A450 PARTIAL nhóm 56 kế thừa, view thật |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysChargeClassification/Index.cshtml` | PARTIAL-ROUTE | `/thanh-toan/danh-muc-phan-loai-phi` | A449 PARTIAL nhóm 56 kế thừa, view thật |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysChargeItem/Form.cshtml` | PASS-REDIRECT | `/thanh-toan/hang-muc-phi` | A453 PASS, redirect legacy /SysChargeItem/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysChargeItem/Index.cshtml` | PASS-REDIRECT | `/thanh-toan/hang-muc-phi` | A452 PASS, redirect legacy /SysChargeItem/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysChargeItem/ybbxblForm.cshtml` | DEAD-AT-ORIGIN | — | không action ybbxblForm, chỉ Getybbxbldata JSON A236 |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysDiagnosis/Form.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/chan-doan` | A456 PASS, redirect legacy /SysDiagnosis/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysDiagnosis/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/chan-doan` | A455 PASS, redirect legacy /SysDiagnosis/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysDiagnosis/Surgery.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/chan-doan` | A246 PASS, redirect legacy /SysDiagnosis/Surgery |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysDiagnosis/SurgeryFrom.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/chan-doan` | A247 PASS, redirect legacy /SysDiagnosis/SurgeryFrom |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicalOrderFrequency/Form.cshtml` | PASS-REDIRECT | `/thanh-toan/tan-suat-y-lenh` | A254 PASS, redirect legacy /SysMedicalOrderFrequency/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicalOrderFrequency/Index.cshtml` | PASS-REDIRECT | `/thanh-toan/tan-suat-y-lenh` | A257 PASS, redirect legacy /SysMedicalOrderFrequency/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicalRecordChargeCategory/Form.cshtml` | PASS-REDIRECT | `/thanh-toan/phan-loai-phi-benh-an` | A463 PASS, redirect legacy /SysMedicalRecordChargeCategory/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicalRecordChargeCategory/Index.cshtml` | PASS-REDIRECT | `/thanh-toan/phan-loai-phi-benh-an` | A462 PASS, redirect legacy /SysMedicalRecordChargeCategory/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicine/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/thuoc` | A465 PASS, redirect legacy /SysMedicine/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicine/SysMedicineAdd.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/thuoc` | A276 PASS, redirect legacy /SysMedicine/SysMedicineAdd |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicineAuthority/Form.cshtml` | PARTIAL-ROUTE | `/thanh-toan/uy-quyen-thuoc` | A468 PARTIAL nhóm 56 kế thừa, view thật |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicineAuthority/Index.cshtml` | PASS-REDIRECT | `/thanh-toan/uy-quyen-thuoc` | A281 PASS, redirect legacy /SysMedicineAuthority/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicineAuthorityRelation/Form.cshtml` | PASS-REDIRECT | `/thanh-toan/quan-he-uy-quyen-thuoc` | A283 PASS, redirect legacy /SysMedicineAuthorityRelation/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicineAuthorityRelation/Index.cshtml` | PASS-REDIRECT | `/thanh-toan/quan-he-uy-quyen-thuoc` | A288 PASS, redirect legacy /SysMedicineAuthorityRelation/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicineClassification/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/phan-loai-thuoc` | A471 PASS, redirect legacy /SysMedicineClassification/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicineElectronicPrescription/Index.cshtml` | PARTIAL-ROUTE | `/du-lieu-co-ban/don-thuoc-dien-tu` | A296 PARTIAL, đồng bộ YiBao cục bộ chưa tích hợp |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicineFormulation/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/dang-bao-che` | A474 PASS, redirect legacy /SysMedicineFormulation/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicineUnit/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/don-vi-thuoc` | A480 PASS, redirect legacy /SysMedicineUnit/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysMedicineUsage/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/cach-dung-thuoc` | A316 PASS, redirect legacy /SysMedicineUsage/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysNation/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/dan-toc` | A484 PASS, redirect legacy /SysNation/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysNationality/Index.cshtml` | PASS-REDIRECT | `/du-lieu-co-ban/quoc-tich` | A487 PASS, redirect legacy /SysNationality/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysTCMSyndrome/Form.cshtml` | PARTIAL-ROUTE | `/du-lieu-co-ban/chung-hau-dong-y` | A490/A491 PARTIAL mirror Areas/Views, Sửa chưa chứng minh 0 dòng |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysTCMSyndrome/Index.cshtml` | PARTIAL-ROUTE | `/du-lieu-co-ban/chung-hau-dong-y` | A490/A491 PARTIAL mirror Areas/Views, Sửa chưa chứng minh 0 dòng |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysWardBed/Form.cshtml` | PASS-REDIRECT | `/thanh-toan/giuong-benh` | A328 PASS, redirect legacy /SysWardBed/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysWardBed/Index.cshtml` | PASS-REDIRECT | `/thanh-toan/giuong-benh` | A332 PASS, redirect legacy /SysWardBed/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysWardRoom/Form.cshtml` | PASS-REDIRECT | `/thanh-toan/phong-benh` | A495 PASS, redirect legacy /SysWardRoom/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/SysWardRoom/Index.cshtml` | PASS-REDIRECT | `/thanh-toan/phong-benh` | A494 PASS, redirect legacy /SysWardRoom/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/User/CorrelationPharmacy.cshtml` | PASS-REDIRECT | `/to-chuc/nguoi-dung` | A338 PASS, redirect legacy /User/CorrelationPharmacy |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/User/Details.cshtml` | DETAILS | `/to-chuc/nguoi-dung` | A499 PARTIAL Details view thật, chờ ký |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/User/Form.cshtml` | PASS-REDIRECT | `/to-chuc/nguoi-dung` | A498 PASS, redirect legacy /User/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/User/Index.cshtml` | PASS-REDIRECT | `/to-chuc/nguoi-dung` | A497 PASS, redirect legacy /User/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/User/PersonalInfo.cshtml` | PASS-REDIRECT | `/to-chuc/nguoi-dung` | A345 PASS, redirect legacy /User/PersonalInfo |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/User/RevisePassword.cshtml` | PARTIAL-ROUTE | `/to-chuc/nguoi-dung` | A346 PARTIAL |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/User/Roles.cshtml` | PASS-REDIRECT | `/to-chuc/nguoi-dung` | A347 PASS, redirect legacy /User/Roles |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/User/Selector.cshtml` | PASS-REDIRECT | `/to-chuc/nguoi-dung` | A348 PASS, redirect legacy /User/Selector |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Ward/Form.cshtml` | PASS-REDIRECT | `/thanh-toan/khu-phong` | A501 PASS, redirect legacy /Ward/Form |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/Ward/Index.cshtml` | PASS-REDIRECT | `/thanh-toan/khu-phong` | A500 PASS, redirect legacy /Ward/Index |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/_ViewImports.cshtml` | SHARED | — | imports Razor, Next dùng tsconfig/import React |
| `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/_ViewStart.cshtml` | SHARED | — | layout mặc định Razor, Next src/app/layout.tsx |

Lock: `tests/unit/dot2546-basehosp-review83-views-inventory.test.ts`
(recount .cshtml thật từ filesystem gốc 184/131/53/66/51/16/8;
tập view trong bảng bằng đúng tập trên đĩa; PASS-REDIRECT khớp 1-1
LEGACY_ROUTE_REDIRECTS; đích route là page.tsx thật; bucket cộng
đủ 184). Thêm/xóa view gốc hoặc đổi bảng redirect/page mà không
cập nhật matrix này thì test FAIL có chủ đích.

## X-02 họ Staff (review87, dot-2560)

Họ nhiều view nhất (8 view, ngang họ User), đích chung
`/to-chuc/nhan-vien`. Đối chiếu field/label/validation từng view
gốc với trang Next; lock
`tests/unit/dot2560-basehosp-review87-staff-views-fields.test.ts`
quét .cshtml thật. Quy trình 6 bước; senior tự approve: placeholder
là gợi ý nhập nguyên văn gốc, không trùng nhãn (pattern form admin
HIS hiện đại), required fail-closed giữ nguyên, không replicate
mặc định fail-open của gốc.

| View | Field/label/validation gốc | Next | Kết luận |
|---|---|---|---|
| `Staff/Index.cshtml` | DDL tổ chức + keyword placeholder "Họ tên/Mã nhân viên/Điện thoại"; cột gh/Name/Gender/gjybdm/zc/kflb/MobilePhone/staffNames/OrganizeName/DepartmentName/Description/zt/audit/px, DepartmentCode hidden | keywordPlaceholder đúng gốc (dot-2560); cột khớp trừ residual dưới; DDL cơ sở ở panel quan hệ | PASS field, residual cột |
| `Staff/Form.cshtml` | 2 bước; required Tổ chức/Họ tên/Mã nhân viên/Loại giấy tờ/Mã đầu chữ + Gender class required; placeholder họ tên/mã nhân viên/số giấy tờ, py/px rỗng; zjlx wizard chặn !=1; dzqm jpg/png ≤10kb | required Name/gh/py/zjlx/Gender + BFF dot-2444; placeholder đúng gốc (dot-2560); dutyList cuối form; upload chặn giữ nguyên | PASS field, residual OrganizeId/Gender |
| `Staff/Details.cshtml` | Như Form rút gọn + audit Người tạo/Thời gian tạo/Người sửa/Thời gian sửa; DepartmentCode class required (Form không) | Gộp form Sửa; DepartmentCode tùy chọn như Form/BFF | DETAILS giữ nguyên, không promote |
| `Staff/Selector.cshtml` | Cây chọn, single=true chặn !=1 "Chọn tối đa một bản ghi" | Select nhân viên đơn ở panel quan hệ | PASS validation |
| `Staff/Duties.cshtml` | Cây vị trí, submit dutyList csv | Panel Vị trí nhân viên, dutyList, xác nhận xóa hết | PASS |
| `Staff/WardInfo.cshtml` | Cây khu bệnh, submit wardList csv | Panel Thông tin khu bệnh, wardList | PASS |
| `Staff/ConsultInfo.cshtml` | Cây phòng khám theo ksCode, submit zsCode csv | Panel Thông tin phòng khám, zsCode theo khoa nhân viên | PASS |
| `Staff/ExcelExportChooseColumns.cshtml` | Checkbox cột chưa tích + Chọn tất cả + Bao gồm điều kiện lọc, 16 cột gridop | StaffExportForm + STAFF_EXPORT_COLS 16 cột đúng Heading/Name gốc | PASS |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- `OrganizeId` (Tổ chức/Cơ sở) không có field form Next: BFF/API ép
  org phiên (dot-2444), chọn cơ sở con ở DDL panel quan hệ
  (dot-2412); gốc sửa thì disable OrganizeId.
- Gender gốc select mặc định Nam (không option rỗng) — Next giữ
  option rỗng + required fail-closed, tránh tạo sai giới tính lặng.
- Cột audit `CreatorCode/CreateTime/LastModifierCode/LastModifyTime`
  của Index/Details chưa hiện ở lưới Next (loại trừ kỹ thuật
  dot-1373, khóa test cũ); thêm cột cần parent cập nhật khóa cũ.
- `gjybdm` grid gốc hiện "Mã BHYT quốc gia" nhưng Next ẩn cột
  (mã nhạy cảm, dot-1383), chỉ hiện form "Mã bác sĩ quốc gia".
- `py` hiện cột và `DepartmentCode` hiện cột dù grid gốc
  không có/hidden (khóa thứ tự cột dot-1405).
- Placeholder Số giấy tờ gốc "Vui lòng nhập số giấy tờ" chưa áp:
  khai field zjh bị khóa chuỗi nguyên văn dot-1462, cập nhật khóa
  đó thuộc parent khi merge (ngoài scope test mới của slice).
- Email/MsEmail gốc text không validate (checkEamil comment) —
  Next type email chặn giá trị mới sai định dạng (dot-455),
  fail-closed hơn gốc; Birthday date input thay WdatePicker text;
  px number nguyên thay text (BFF int32 dot-2444).

## X-02 họ Department/Organize (review88, dot-2563)

Tiếp họ Staff (dot-2560): đối chiếu field/label/validation/thứ tự
11 view gốc Department + Organize (gồm mirror Areas/Sys) với đích
Next `/to-chuc/khoa-phong` + `/to-chuc`; lock
`tests/unit/dot2563-basehosp-review88-dept-organize-views-fields.test.ts`
quét .cshtml thật. Quy trình 6 bước; senior tự approve: placeholder
là gợi ý nhập nguyên văn gốc, không trùng nhãn (pattern form admin
HIS hiện đại), nhãn rõ nghĩa đã khóa test cũ giữ nguyên, required
fail-closed giữ nguyên.

| View | Field/label/validation gốc | Next | Kết luận |
|---|---|---|---|
| `Department/Index.cshtml` | DDL tổ chức + keyword "Tên/Mã"; cột Name/Code/OrganizeName/mzzybz/gjksmc/ybksbm/UploadYB/RevokeYB/zt/audit/px; nút WardInfo + BHYT YiBao 3401-3403 | keywordPlaceholder đúng gốc; đủ field cột; DeptWardClient; BHYT ngoài giữ residual | PASS field, residual thứ tự/nhãn |
| `Department/Form.cshtml` | Required Tổ chức/Tên/Mã/mzzybz/Mã đầu chữ; placeholder tên/mã, py/px rỗng; checkbox yjbz/zxks/zlks/zt; ybksbm floating Occupation | required Name/Code/py/mzzybz + BFF dot-2442; placeholder đúng gốc (dot-2563) | PASS field, residual OrganizeId |
| `Department/Details.cshtml` | Form rút gọn (không py/px/ybksbm/zxks/zlks) + audit Người tạo/Thời gian tạo, validate OrganizeId/Name/Code/mzzybz | Gộp form Sửa + cột audit lưới (A382 PASS) | PASS, không đổi trạng thái |
| `Department/WardInfo.cshtml` | Cây khu bệnh showcheck, submit wardList csv UpdateDeptWard | DeptWardClient checkbox + wardList | PASS |
| `Organize/Index.cshtml` | Keyword "Tên/Mã"; cột zt đầu, Name/Code/gjjgdm/ShortName/CategoryCode/AllowEdit/TelePhone/ybxzqhName/ybxzqhCode/WeChat/Fax/Email/Address/Description/px/audit; Sửa chặn AllowEdit off | keywordPlaceholder đúng gốc; đủ field cột; editGateAllowEdit | PASS field, residual thứ tự |
| `Organize/Form.cshtml` | Required class Cấp trên/Tên/Mã/Phân loại/Điện thoại/Địa chỉ; placeholder WeChat/Địa chỉ nguyên văn, còn lại rỗng; zt checked; Description textarea | required đúng 6 field + BFF dot-2443; placeholder WeChat/Địa chỉ + Name/Code mirror Sys (dot-2563) | PASS field |
| `Organize/Details.cshtml` | Như Form rút gọn (không gjjgdm/ybxzqh) + audit Người tạo/Thời gian tạo/Người sửa/Thời gian sửa | Gộp form Sửa + cột audit | DETAILS giữ nguyên, không promote |
| `Areas/Sys/Organize/Index.cshtml` | Mirror lưới rút gọn (không gjjgdm/AllowEdit/ybxzqh/audit code), pager, sort CreateTime desc, keyword "Tên/Mã" | Cùng đích `/to-chuc`, lưới đầy đủ hơn mirror | PASS field, residual sort |
| `Areas/Sys/Organize/Form.cshtml` | ParentId/TopOrganizeId hidden, không gjjgdm/ybxzqh; placeholder Name/Code "Vui lòng nhập tên/mã" | Placeholder Name/Code lấy từ mirror này (dot-2563) | PASS field |
| `Areas/Sys/Organize/Details.cshtml` | Mirror Details rút gọn + audit 4 nhãn | Gộp form Sửa + cột audit | DETAILS giữ nguyên, không promote |
| `Areas/Sys/Organize/Applications.cshtml` | Cây ứng dụng GetApplicationList, không submit/action riêng | Không đích riêng, DEAD-AT-ORIGIN | DEAD giữ nguyên, không bịa đích |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- `OrganizeId` (Tổ chức) của Department Form không có field Next:
  BFF/API ép org phiên (dot-2442); gốc sửa thì disable OrganizeId.
- Thứ tự: Next dùng một fields[] cho cả form và lưới nên thứ tự
  cột lệch Index gốc (Department px cuối + OrganizeName/mzzybz sớm;
  Organize zt đầu + ybxzqhName trước ybxzqhCode + WeChat trước
  Fax/Email) và thứ tự form Department lệch gốc (ParentId/mzzybz
  sau py/px); tách thứ tự form/lưới cần đổi BaseCrudClient dùng
  chung, ngoài scope slice — thứ tự hiện tại khóa bằng test dot2563.
- Nhãn lệch gốc do khóa test cũ/rõ nghĩa hơn: Department
  Name "Tên khoa/phòng" (gốc "Tên"), Code "Mã khoa" (gốc "Mã"),
  ParentId "Khoa cha" (gốc "Khoa cấp trên"), OrganizeName "Cơ sở"
  (gốc "Tên cơ sở"), `gjksmc` "Khoa BHYT" (gốc "Tên khoa quốc
  gia", khóa dot-1351/1774); Organize ParentId "Cơ sở cha" (gốc
  "Cấp trên"), Name/Code "Tên/Mã cơ sở", CategoryCode "Phân loại
  cơ sở" (gốc Form "Phân loại"), `ybxzqhCode/ybxzqhName` "Mã/Tên
  vùng BHYT" (gốc "Mã/Tên phân vùng hành chính BHYT", khóa
  dot-2443), Description "Giới thiệu" (gốc lưới "Ghi chú", form
  "Giới thiệu").
- Placeholder field bị khóa chuỗi nguyên văn cũ chưa áp rỗng như
  gốc: Department `ybksbm` (dot-1774); Organize
  gjjgdm/ybxzqhCode/ybxzqhName (dot-2443), Email (dot-455),
  Description/px (dot-1828/1836) — còn placeholder trùng nhãn,
  cập nhật khóa cũ thuộc parent khi merge.
- Email gốc text không validate — Next type email fail-closed hơn
  gốc (dot-455); px number nguyên thay text (BFF int32).
- Department zt gốc checkbox không checked sẵn, Organize zt
  checked; Next zt mặc định '1' chung BaseCrudClient cho cả hai.
- Nút BHYT YiBao Department (3401-3403) + Organize GetfixmedinsInfo
  (1201) gọi agent cục bộ 127.0.0.1:33333 — ngoài tích hợp, giữ
  residual BHYT; Next chỉ có cập nhật trạng thái tải BHYT nội bộ.
- Details Organize (cả hai bản) thuộc Details-superset/56 và
  Applications DEAD-AT-ORIGIN: giữ nguyên chờ parent/user ký,
  không tự promote.

## X-02 họ Role/User (review89, dot-2565)

Tiếp họ Staff (dot-2560) + Department/Organize (dot-2563); disjoint
dot-2562 (role-assignment submit/relations). Đối chiếu
field/label/placeholder/validation/thứ tự 12 view gốc Role + User
với đích Next `/to-chuc/vai-tro` + `/to-chuc/nguoi-dung`; lock
`tests/unit/dot2565-basehosp-review89-role-user-views-fields.test.ts`
quét .cshtml thật. Quy trình 6 bước; senior tự approve:
placeholder/keyword là gợi ý nguyên văn gốc, không trùng nhãn
(pattern form admin HIS hiện đại), nhãn rõ nghĩa đã khóa cũ giữ
nguyên, required fail-closed giữ nguyên.

| View | Field/label/validation gốc | Next | Kết luận |
|---|---|---|---|
| `Role/Index.cshtml` | Keyword "Tên/Mã"; cột Tên/Mã/Ghi chú/Hiệu lực/audit/Thứ tự | RoleClient keyword + đủ cột đúng thứ tự | PASS field |
| `Role/Form.cshtml` | Wizard 2 bước; required Tổ chức/Tên, placeholder "Vui lòng nhập tên", Mã/Thứ tự hiển thị rỗng, zt checked Hiệu lực, Ghi chú; org `*` khóa Tên/Mã | RoleClient wizard + cây quyền, placeholder đúng gốc, vai trò hệ thống khóa Tên/Mã | PASS field, residual OrganizeId |
| `Role/Details.cshtml` | Form readonly Tên/Mã/Thứ tự/Tùy chọn/Ghi chú + audit Người tạo/Thời gian tạo/Người sửa/Thời gian sửa | Gộp form Sửa + cột audit lưới | DETAILS giữ nguyên, không promote |
| `Role/Users.cshtml` | Lưới user theo vai trò, keyword Mã nhân viên/Họ tên, cột Mã nhân viên/Họ tên/Giới tính/Tên khoa/Tên cơ sở | Không action Users ở gốc; Next selector ở vai-tro | DEAD giữ nguyên, không bịa đích |
| `User/Index.cshtml` | Keyword "Họ tên/Tài khoản/Mã nhân viên/Điện thoại"; cột Tài khoản/Mã nhân viên/Họ tên/Tên cơ sở/Tên khoa/Cho phép đăng nhập/Ghi chú nhân viên/Hiệu lực/audit/Thứ tự | keywordPlaceholder đúng gốc (dot-2565); đủ field cột trong fields[] | PASS field, residual thứ tự |
| `User/Form.cshtml` | Required Tài khoản/Mật khẩu, placeholder "Vui lòng nhập tài khoản/mật khẩu", zt checked Hiệu lực, Thứ tự placeholder rỗng; sửa thì mật khẩu `******` disabled | Account/UserPassword/px placeholder đúng gốc (dot-2565), mật khẩu createOnly | PASS field, residual nhãn mật khẩu |
| `User/Details.cshtml` | Tài khoản placeholder "Vui lòng nhập tài khoản", Cho phép đăng nhập select zt, Thứ tự placeholder rỗng | Gộp form Sửa + cột Locked/px lưới | DETAILS giữ nguyên, không promote |
| `User/PersonalInfo.cshtml` | Tài khoản readonly, Mật khẩu mới/Xác nhận mật khẩu mới, 6-16 ký tự gồm chữ+số, khớp hai lần | ChangePasswordClient đúng nhãn + validatePersonalPassword | PASS field |
| `User/RevisePassword.cshtml` | Tài khoản/Họ tên readonly, placeholder "Vui lòng nhập mật khẩu mới", complexity check bị comment ở gốc | Đặt lại mật khẩu người khác không mở qua API dịch vụ | A346 PARTIAL giữ nguyên |
| `User/Roles.cshtml` | Cây vai trò showcheck GetRoleList, submit roleList UpdateUserRole | UserRelationsClient gán vai trò (dot-2562) | PASS, không đổi trạng thái |
| `User/Selector.cshtml` | Cây user theo cơ sở/khoa GetSysUserSelectorTree, single bắt đúng 1 | UserSelectorTree/UserSelectorDialog | PASS, không đổi trạng thái |
| `User/CorrelationPharmacy.cshtml` | Cây quyền dược permissionTree | Quan hệ dược trong UserRelationsClient | PASS, không đổi trạng thái |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- OrganizeId Role Form ép org phiên (Next không có field Tổ chức;
  gốc sửa thì disable OrganizeId, org `*` khóa thêm Tên/Mã — Next
  giữ khóa Tên/Mã vai trò hệ thống).
- Thứ tự cột User: Next dùng một fields[] cho cả form và lưới nên
  DepartmentName trước OrganizeName và px/zt trước audit, lệch
  User/Index gốc (Tên cơ sở trước Tên khoa, Hiệu lực trước audit,
  Thứ tự cuối); tách thứ tự cần đổi BaseCrudClient dùng chung,
  ngoài scope slice — thứ tự hiện tại khóa bằng test dot2565.
- Nhãn UserPassword "Mật khẩu ban đầu" (gốc Form "Mật khẩu") giữ
  nguyên do createOnly/rõ nghĩa + khóa test cũ; placeholder đã
  đúng gốc từ trước.
- UsersClient (danh sách đọc phía trên) placeholder "Nhập tên nhân
  viên hoặc tài khoản" khác keyword gốc User/Index; phần quản trị
  BaseCrudClient đã đúng nguyên văn gốc từ dot-2565 — đồng bộ
  UsersClient thuộc slice riêng, không sửa ngoài allowed-path.
- px number nguyên thay text gốc (BFF int32); zt mặc định '1'
  chung BaseCrudClient khớp checked gốc cả Role/User Form.
- Role/Users DEAD-AT-ORIGIN giữ nguyên; Details Role/User Details-superset/56 giữ nguyên
  chờ parent/user ký, không tự promote; RevisePassword A346
  PARTIAL giữ nguyên.

## X-02 họ Duty/Module (review90, dot-2567)

Tiếp họ Staff (dot-2560) + Department/Organize (dot-2563) +
Role/User (dot-2565). Đối chiếu field/label/placeholder/validation/
thứ tự 7 view gốc Duty + Module với đích Next `/to-chuc/chuc-vu` +
`/to-chuc/menu`; lock
`tests/unit/dot2567-basehosp-review90-duty-module-views-fields.test.ts`
quét .cshtml thật. Quy trình 6 bước; senior tự approve:
placeholder/keyword là gợi ý nguyên văn gốc, không trùng nhãn
(pattern form admin HIS hiện đại), nhãn rõ nghĩa đã khóa cũ giữ
nguyên, required fail-closed giữ nguyên.

| View | Field/label/validation gốc | Next | Kết luận |
|---|---|---|---|
| `Duty/Index.cshtml` | Keyword "Tên/Mã"; cột Tên/Mã/Mô tả/Hiệu lực/audit/Thứ tự | keywordPlaceholder đúng gốc; đủ field cột | PASS field, residual thứ tự px/zt |
| `Areas/Sys/Duty/Index.cshtml` | Mirror rút gọn: Tên/Mã/Mô tả/Thứ tự/Hiệu lực/CreateTime/LastModifyTime | Cùng đích `/to-chuc/chuc-vu`, lưới đầy đủ hơn mirror | PASS field |
| `Areas/Sys/Duty/Form.cshtml` | Required Tên/Mã, placeholder "Vui lòng nhập tên/mã", Mô tả/Thứ tự placeholder rỗng, zt checked Hiệu lực | Placeholder đúng gốc (dot-2567) | PASS field |
| `Module/Index.cshtml` | Keyword "Tên"; cột Hiệu lực/EnName/Tên/Icon/Kết nối/Mục tiêu/OrganizeId/Giới thiệu/Thứ tự/audit; Target formatter thêm subpage/toplocation | keywordPlaceholder đúng gốc; zt/Description nhãn đúng gốc (dot-2567) | PASS field, residual thứ tự/nhãn |
| `Module/Form.cshtml` | Required Tên/Mục tiêu, placeholder "Vui lòng nhập tên", EnName rỗng, px "Vui lòng nhập thứ tự", zt checked, Giới thiệu textarea, OrganizeId hidden | Placeholder đúng gốc (dot-2567), Target 4 option đúng Form | PASS field, residual OrganizeId |
| `Module/Details.cshtml` | Form rút gọn (không EnName) + audit Người tạo/Thời gian tạo/Người sửa/Thời gian sửa | Gộp form Sửa + cột audit lưới | DETAILS giữ nguyên, không promote |
| `Module/Organizes.cshtml` | Cây cơ sở showcheck, submit orgList UpdateAuthOrganizeList | Không action Organizes ở gốc; không đích riêng | DEAD giữ nguyên, không bịa đích |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- Thứ tự cột: Next dùng một fields[] cho cả form và lưới nên Duty
  px trước zt/audit (gốc Index zt trước audit, px cuối; mirror Sys
  px trước zt) và Module ParentId/Name/EnName/UrlAddress/Target/
  OrganizeId/Icon/px/zt/Description lệch Index gốc (zt đầu, EnName
  trước Name, Icon trước Kết nối, Giới thiệu trước Thứ tự); tách
  thứ tự form/lưới cần đổi BaseCrudClient dùng chung, ngoài scope
  slice — thứ tự hiện tại khóa bằng test dot2567.
- Nhãn lệch gốc do rõ nghĩa/khóa test cũ: Module ParentId "Menu
  cha" (gốc "Cấp trên"), Name "Tên menu" (gốc "Tên"), EnName "Tên
  tiếng Anh" theo lưới (gốc Form "Menu tiếng Anh"), UrlAddress
  "Địa chỉ URL" (gốc "Kết nối"), Target "Đích mở" (gốc "Mục
  tiêu", khóa dot-1579).
- Target formatter lưới gốc có thêm subpage/toplocation
  ("Trang con"/"Cửa sổ hiện tại") nhưng Form gốc chỉ 4 option
  expand/iframe/open/blank như Next — giá trị cũ subpage/
  toplocation nếu có sẽ hiện thô ở lưới Next, giữ residual.
- OrganizeId Module Form hidden ép org phiên (Next cột
  hideInForm "Chỉ cơ sở hiện tại không"); px number nguyên thay
  text gốc (BFF int32); zt mặc định '1' chung BaseCrudClient khớp
  checked gốc cả Duty/Module Form.
- Module/Organizes DEAD-AT-ORIGIN giữ nguyên; Details Module Details-superset/56 giữ nguyên
  chờ parent/user ký, không tự promote.

## X-02 họ PharmacyDrugStorage (review91, dot-2570)

Tiếp họ Staff (dot-2560) + Department/Organize (dot-2563) +
Role/User (dot-2565) + Duty/Module (dot-2567). Đối chiếu
field/label/placeholder/validation/thứ tự 15 view gốc catalog dược
(Areas/PharmacyDrugStorage/Views + mirror Views) với đích Next
`/du-lieu-co-ban/phan-loai-thuoc`, `dang-bao-che`,
`phuong-thuc-nhap-xuat`, `don-vi-thuoc`, `cach-dung-thuoc`; lock
`tests/unit/dot2570-basehosp-review91-pharmacy-catalog-views-fields.test.ts`
quét .cshtml thật. Quy trình 6 bước; senior tự approve:
placeholder/keyword là gợi ý nguyên văn gốc, không trùng nhãn
(pattern form admin HIS hiện đại), nhãn rõ nghĩa đã khóa cũ giữ
nguyên, required fail-closed giữ nguyên.

| View | Field/label/validation gốc | Next | Kết luận |
|---|---|---|---|
| `Areas/PharmacyDrugStorage/SysMedicineClassification/Index.cshtml` + `SysMedicineClassification/Index.cshtml` | Keyword "Tên/Mã/Mã đầu chữ"; cột Tên/Mã/Mã đầu chữ/Ghi chú/Hiệu lực/audit/Thứ tự | keywordPlaceholder + cột đúng gốc | PASS field |
| `Areas/PharmacyDrugStorage/SysMedicineClassification/Form.cshtml` | Required Tên/Mã/Mã đầu chữ, placeholder "Vui lòng nhập tên/mã", Mã đầu chữ/Ghi chú/Thứ tự placeholder rỗng, Ghi chú class required không dấu *, zt checked Hiệu lực | Placeholder đúng gốc (dot-2570), bz required giữ | PASS field, residual thứ tự px/zt |
| `Areas/PharmacyDrugStorage/SysMedicineFormulation/Index.cshtml` + `SysMedicineFormulation/Index.cshtml` | Keyword Areas "Tên/Mã", Views "Tên/Mã/Mã đầu chữ"; cột Tên/Mã/Mã đầu chữ/(Thứ tự/Hiệu lực Areas, Hiệu lực/audit/Thứ tự Views) | Keyword theo Views, đủ cột hai bản | PASS field, residual keyword/audit mirror |
| `Areas/PharmacyDrugStorage/SysMedicineFormulation/Form.cshtml` | Required Tên/Mã/Mã đầu chữ, placeholder "Vui lòng nhập tên/mã", còn lại rỗng, zt checked | Placeholder đúng gốc (dot-2570) | PASS field |
| `Areas/PharmacyDrugStorage/SysMedicineFormulation/CorrelationUsage.cshtml` | Cây cách dùng showcheck GetDosageTree, submitUsage jxCode | medicineDosageTree + note Cách dùng liên quan | PASS field |
| `Areas/PharmacyDrugStorage/SysMedicineStorageIOMode/Index.cshtml` | Keyword "Tên/Mã"; cột Tên/Mã/Cờ xuất/nhập kho (0 Nhập kho, khác Xuất kho)/Thứ tự/Hiệu lực/audit thời gian; nút Xóa | Đúng gốc gồm deleteAction | PASS field |
| `Areas/PharmacyDrugStorage/SysMedicineStorageIOMode/Form.cshtml` | Required Tên/Mã/Cờ xuất/nhập kho, placeholder "Vui lòng nhập tên/mã", dropdown "==Vui lòng chọn==", Thứ tự rỗng, zt checked | Placeholder + option đúng gốc (dot-2570) | PASS field |
| `Areas/PharmacyDrugStorage/SysMedicineUnit/Index.cshtml` + `SysMedicineUnit/Index.cshtml` | Keyword "Tên/Mã"; cột Tên/Mã/(Thứ tự/Hiệu lực Areas, Hiệu lực/audit/Thứ tự Views) | Đủ cột hai bản | PASS field, residual thứ tự/audit mirror |
| `Areas/PharmacyDrugStorage/SysMedicineUnit/Form.cshtml` | Required Tên/Mã, placeholder "Vui lòng nhập tên/mã", Thứ tự rỗng, zt checked | Placeholder đúng gốc (dot-2570) | PASS field |
| `Areas/PharmacyDrugStorage/SysMedicineUsage/Index.cshtml` + `SysMedicineUsage/Index.cshtml` | Keyword Areas "Tên/Mã", Views "Mã/Tên"; cột Areas Tên/Mã/Pinyin/Loại thuốc/Hiệu lực/thời gian, Views Mã cách dùng/Tên cách dùng/Loại thuốc/Hiệu lực/audit | Keyword/nhãn theo Views, py cột thêm nhãn Form "Mã đầu chữ" | PASS field, residual mirror/Pinyin |
| `Areas/PharmacyDrugStorage/SysMedicineUsage/Form.cshtml` | Required Tên/Mã/Mã đầu chữ/Loại thuốc, không thuộc tính placeholder, option "==Vui lòng chọn=="/Thuốc Tây/Thuốc Đông y, zt checked | Placeholder rỗng + option đúng gốc (dot-2570) | PASS field, residual nhãn Mã/Tên cách dùng |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- Thứ tự một fields[] cho cả form và lưới: Classification/Unit px
  trước zt ở Form/Areas Index nhưng px cuối ở Views Index;
  Formulation đã tách px form/lưới (dot-2500) nên khớp cả hai;
  Usage Form Tên trước Mã nhưng lưới Views Mã trước Tên — Next theo
  lưới Views. Tách thứ tự form/lưới toàn cục cần đổi BaseCrudClient
  dùng chung, ngoài scope slice.
- Mirror lệch nhau ở gốc: keyword Areas Formulation/Usage "Tên/Mã"
  so với Views "Tên/Mã/Mã đầu chữ"/"Mã/Tên" (Next theo Views);
  audit CreatorCode/LastModifierCode chỉ có ở Views
  Formulation/Unit (Usage Areas cũng thiếu) nhưng Next hiện đủ;
  cột py Usage nhãn "Pinyin" ở Areas Index, không có ở Views Index,
  Next nhãn "Mã đầu chữ" theo Form.
- Nhãn zt: Form gốc "Trạng thái:" + checkbox "Hiệu lực"
  (Classification/Formulation/StorageIOMode/Unit), Usage Form
  "Hiệu lực:"; Next một nhãn "Hiệu lực" khớp cột lưới gốc.
- Mã tự sinh khi Tạo mới ở Form gốc qua
  `/HOME/GetNewFieldUniqueValue` (Classification/Unit/
  StorageIOMode/Usage, fieldName xt_ypfl.ypflCode/xt_ypdw.ypdwCode/
  xt_ypcrkfs.crkfsCode/xt_ypyf.yfCode) chưa có ở Next — thuộc nhóm
  GetNewFieldUniqueValue chờ quyết định đã trình, không tự bịa;
  px number nguyên thay text gốc (BFF int32); zt mặc định '1'
  chung BaseCrudClient khớp checked gốc cả 5 Form.

## X-02 họ Charge (review92, dot-2573)

Tiếp họ Staff (dot-2560) + Department/Organize (dot-2563) +
Role/User (dot-2565) + Duty/Module (dot-2567) + PharmacyDrugStorage
(dot-2570). Đối chiếu field/label/placeholder/validation/thứ tự 11
view gốc họ Charge với đích Next `/thanh-toan/phan-loai-phi`,
`hang-muc-phi`, `danh-muc-phan-loai-phi`, `quan-he-phan-loai-phi`,
`phan-loai-phi-benh-an`; lock
`tests/unit/dot2573-basehosp-review92-charge-views-fields.test.ts`
quét .cshtml thật. Quy trình 6 bước; nghiên cứu app tương tự
(charge master Epic/Oracle Health, Bahmni/OpenMRS concept admin:
nhãn rõ + gợi ý nhập phân biệt nhãn, required nhất quán); senior tự
approve: placeholder/keyword là gợi ý nguyên văn gốc, không trùng
nhãn, nhãn rõ nghĩa đã khóa cũ giữ nguyên, required fail-closed
giữ nguyên, không thêm flow ghi mới.

| View | Field/label/validation gốc | Next | Kết luận |
|---|---|---|---|
| `ChargeCategory/Index.cshtml` | Keyword "Tên"; cột Tên/Mã/Cờ ngoại trú-nội trú/Loại nhóm lớn/Phân loại sở thuộc/Thuế suất/Hiệu lực/audit/Thứ tự | keywordPlaceholder + cột đúng gốc | PASS field |
| `ChargeCategory/Form.cshtml` | Required Tên/Mã/Mã đầu chữ/Loại nhóm lớn/Cờ ngoại trú-nội trú, placeholder "Vui lòng nhập tên/mã", Mã đầu chữ/Thứ tự rỗng, Thuế suất "Giữ tối đa 4 chữ số thập phân" | Placeholder đúng gốc (dot-2573) | PASS field |
| `SysChargeItem/Index.cshtml` | Keyword "Tên/Mã/Mã đầu chữ"; cột Đồng bộ/Tên/Quy cách/Mã/Mã BHYT/Mã BHYT quốc gia/Mã BHYT nông thôn mới/Mã đầu chữ/Tên BHYT quốc gia/Nhà sản xuất/Tính chất tự trả/Đơn giá/Nhóm thu phí lớn/Số tiền vượt giá trần/Hiệu lực/audit/Thứ tự/Có phải dữ liệu đồng bộ vật tư không | Keyword đúng gốc; cột thiếu/lệch nhãn ghi residual | PASS field, residual cột |
| `SysChargeItem/Form.cshtml` | 34 nhãn gồm Mã BHYT tỉnh/nông thôn mới, Nhóm thu phí lớn bảo hiểm nông nghiệp, Giá trần BHYT; Tên không thuộc tính placeholder, Mã "Vui lòng nhập mã", 16 ô chữ/số placeholder rỗng, Ghi chú textarea không placeholder | Placeholder đúng gốc cho field Next hiện có (dot-2573) | PASS field, residual field thiếu |
| `SysChargeItem/ybbxblForm.cshtml` | Form tỉ lệ BHYT riêng | ChargeItemYbblForm ở hang-muc-phi (đã khóa cũ) | PASS field |
| `SysChargeClassification/Index.cshtml` | Keyword "Tên phân loại/Mã phân loại"; cột Mã/Tên phân loại/Thứ tự/Hiệu lực/Sửa người dùng/Thời gian tạo | Đúng gốc | PASS field |
| `SysChargeClassification/Form.cshtml` | Mã/Tên phân loại required placeholder "Vui lòng nhập mã/tên", Pinyin/Thứ tự rỗng | Placeholder đúng gốc (dot-2573) | PASS field |
| `SysChargeCategoryTypeRelation/Index.cshtml` | Keyword "Mã loại/Mã nhóm lớn"; cột Loại/Tên loại/Mã nhóm lớn/Tên nhóm lớn/Hiệu lực/audit/Thứ tự | Keyword đúng; Tên loại/Mã nhóm lớn residual nhãn | PASS field, residual nhãn |
| `SysChargeCategoryTypeRelation/Form.cshtml` | Required Loại/Nhóm thu phí lớn, Thứ tự placeholder rỗng | Placeholder đúng gốc (dot-2573) | PASS field |
| `SysMedicalRecordChargeCategory/Index.cshtml` | Keyword "Tên/Mã/Mã đầu chữ"; cột Tên/Mã/Mã đầu chữ/Hiệu lực/audit/Thứ tự | Đúng gốc | PASS field |
| `SysMedicalRecordChargeCategory/Form.cshtml` | Required Tên/Mã/Mã đầu chữ, placeholder "Vui lòng nhập tên/mã", Mã đầu chữ/Thứ tự rỗng | Placeholder đúng gốc (dot-2573 bổ sung py/px) | PASS field |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- `xnhybdm` Mã BHYT nông thôn mới ở Form gốc comment-out (@* *@,
  cột lưới hidden) và Nhóm thu phí lớn bảo hiểm nông nghiệp
  display:none — Next không hiện là đúng gốc (khóa dot-1643), không
  phải field thiếu; cột lưới "Có phải dữ liệu đồng bộ vật tư
  không" chưa có ở Next, thêm cột cần đối chiếu DTO, ngoài scope.
- Nhãn lưới lệch nhãn Form ở gốc: SysChargeItem cột "Đồng bộ" so
  với Next "Trạng thái đồng bộ BHYT", ybdm Form "Mã BHYT tỉnh" so
  với lưới/Next "Mã BHYT", cxjje Form "Giá trần BHYT" so với
  lưới/Next "Số tiền vượt giá trần"; TypeRelation cột "Tên loại"/
  "Mã nhóm lớn" so với Form/Next "Loại"/"Nhóm thu phí lớn" +
  "Tên nhóm lớn" — Next giữ nhãn đã khóa cũ.
- Thứ tự một fields[] cho cả form và lưới: Form gốc Tổ chức đứng
  đầu (Next không hiện Tổ chức, theo operator), SysChargeItem Form
  Tên/Mã/Mã đầu chữ/Cấp phẫu thuật… so với lưới Đồng bộ/Tên/Quy
  cách/Mã…; ChargeCategory px/zt và py cuối lưới — tách thứ tự
  form/lưới toàn cục cần đổi BaseCrudClient dùng chung, ngoài scope.
- Nhãn zt Form gốc "Trạng thái:" + checkbox Hiệu lực; Next một
  nhãn "Hiệu lực" khớp cột lưới gốc. px/đơn giá/tỷ lệ number thay
  text gốc (BFF số); counts inventory test-deploy-matrix parent
  chốt khi merge cùng các slice r92 khác (slice này chỉ page họ
  Charge + test + matrix theo phạm vi giao).

## X-02 họ Medicine (review93, dot-2576)

Tiếp họ Staff (dot-2560) + Department/Organize (dot-2563) +
Role/User (dot-2565) + Duty/Module (dot-2567) + PharmacyDrugStorage
(dot-2570) + Charge (dot-2573). Đối chiếu
field/label/placeholder/keyword/required/thứ tự 9 view gốc họ
Medicine chưa phủ với đích Next `/du-lieu-co-ban/thuoc` +
`danh-muc-thuoc` (trang quản trị SysMedicine trùng lặp cùng
list/form/submit, cùng 37 placeholder),
`nha-cung-cap-thuoc`, `don-thuoc-dien-tu`,
`/thanh-toan/uy-quyen-thuoc`, `quan-he-uy-quyen-thuoc`; lock
`tests/unit/dot2576-basehosp-review93-medicine-views-fields.test.ts`
quét .cshtml thật. Quy trình 6 bước; nghiên cứu app tương tự
(Bahmni/OpenMRS drug formulary admin: thuốc = concept + dosage
form/strength/dose riêng, nhãn rõ + gợi ý nhập phân biệt nhãn,
required nhất quán); senior tự approve: placeholder/keyword là
gợi ý nguyên văn gốc, không trùng nhãn, nhãn rõ nghĩa đã khóa cũ
giữ nguyên, required fail-closed giữ nguyên, không thêm flow ghi
mới, không sửa BaseCrudClient dùng chung.

| View | Field/label/validation gốc | Next | Kết luận |
|---|---|---|---|
| `SysMedicine/Index.cshtml` | Keyword "Tên/Mã/Mã đầu chữ"; cột Mã/Tên thuốc, Mã/Tên BHYT (quốc gia), Quy cách, Tính chất tự trả, Giá bán lẻ, Đơn vị đóng gói, lẻ ngoại/nội trú, Đơn vị định giá, Tỷ lệ tự trả, Nhóm lớn, Nhà sản xuất, Mã đóng gói, Cờ ngoại/nội trú, Giá trần BHYT, Hiệu lực/audit/Thứ tự | keywordPlaceholder + cột đúng gốc | PASS field, residual nhãn lẻ/đóng gói |
| `SysMedicine/SysMedicineAdd.cshtml` | Chỉ 7 placeholder: kcyjz "Đặt giá trị theo đơn vị nhỏ nhất", zycldw/zycls "Đơn vị/Hệ số chuyển đổi nội trú", mzcldw/mzcls ngoại trú, bzdw/bzs "Đơn vị/Hệ số chuyển đổi kho thuốc"; còn lại không thuộc tính placeholder; required class ypmc/py/ypCode/ypgg/jxmc/jldw/jl/ybbz/zfxz/lsj/zycldw/mzcldw/bzdw | Placeholder đúng gốc cho 37 ô chữ/số/textarea cả hai trang thuốc (dot-2576) | PASS field, residual px/required |
| `MedicineSupplier/Index.cshtml` | Keyword "Tên/Mã/Mã đầu chữ"; cột Tên/Mã/Mã đầu chữ/Địa chỉ liên hệ/Số điện thoại liên hệ/Hiệu lực/audit/Thứ tự | Đúng gốc (nhãn Địa chỉ theo Form) | PASS field, residual nhãn Địa chỉ |
| `MedicineSupplier/Form.cshtml` | Required Tên/Mã/Địa chỉ/Số điện thoại liên hệ/Mã đầu chữ, placeholder "Vui lòng nhập tên/mã/địa chỉ/số điện thoại liên hệ", py/px rỗng, Bz textarea không placeholder, zt checked | Placeholder đúng gốc (dot-2576) | PASS field |
| `SysMedicineAuthority/Index.cshtml` | Keyword "Mã quyền/Tên quyền"; cột Mã/Tên/Loại/Nội dung quyền/Hiệu lực/audit | Đúng gốc (nhãn Mã/Tên quyền theo Form) | PASS field, residual nhãn Mã/Tên |
| `SysMedicineAuthority/Form.cshtml` | qxCode required placeholder "Vui lòng nhập mã", qxmc dấu * nhưng class không required placeholder rỗng, rel_lxcode Thuốc đặc biệt/Nhóm thu phí lớn/Kháng sinh, zt checked | Placeholder đúng gốc (dot-2576), qxmc required fail-closed giữ | PASS field, residual required gốc |
| `SysMedicineAuthorityRelation/Index.cshtml` | Keyword nhân viên "Mã nhân viên/Họ tên/Khoa phòng", keyword quyền "Mã quyền/Tên quyền"; cột Mã nhân viên/Họ tên/Khoa/Hiệu lực + Họ tên/Mã quyền/Quyền/Hiệu lực | keywordPlaceholder + lưới quyền đúng gốc | PASS field |
| `SysMedicineAuthorityRelation/Form.cshtml` | Cây quyền showcheck GetAuthorityList, keyword "Tên quyền" | Cây gán quyền medicineAuthorityAssignment, placeholder lọc "Lọc theo tên / mã quyền" trong BaseCrudClient dùng chung | PASS field, residual placeholder cây |
| `SysMedicineElectronicPrescription/Index.cshtml` | Tìm Tên thuốc/Mã BHYT quốc gia không thuộc tính placeholder, Loại thuốc 101/102, Cờ hiệu lực Tất cả/Vô hiệu/Hiệu lực; 20 cột danh mục y tế quốc gia, chỉ đọc + Đồng bộ YiBao cục bộ | searchFields placeholder rỗng đúng gốc (dot-2576), hideKeyword, note YiBao/zt | PASS field, residual oppoolFlag ẩn |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- Nhãn lưới lệch nhãn Form ở gốc: SysMedicine cột "Đơn vị lẻ
  ngoại/nội trú" so với Form/Next "Đơn vị ngoại/nội trú", bzdw
  nhãn Form nhóm "Kho thuốc" + placeholder "Đơn vị kho thuốc" so
  với lưới/Next "Đơn vị đóng gói"; MedicineSupplier cột "Địa chỉ
  liên hệ" so với Form/Next "Địa chỉ"; SysMedicineAuthority cột
  "Mã/Tên" so với Form/Next "Mã/Tên quyền" — Next giữ nhãn đã
  khóa cũ, placeholder nguyên văn gốc.
- Required dấu * lệch class required ở gốc: SysMedicineAdd ycmc/
  zxdw và SysMedicineAuthority qxmc có * nhưng class không
  required; ngược lại zycls/mzcls/bzs Next required (nhóm * Nội
  trú/Ngoại trú/Kho thuốc ở gốc, class không required) — giữ
  fail-closed hiện tại, không nới/siết thêm trong slice placeholder.
- px SysMedicine chỉ là cột lưới gốc (Form Add không có ô px)
  nhưng Next một fields[] hiện ô Thứ tự trong form (placeholder
  rỗng dot-2576); tách thứ tự/field form-lưới toàn cục cần đổi
  BaseCrudClient dùng chung, ngoài scope. Tương tự placeholder
  lọc cây gán quyền "Lọc theo tên / mã quyền" (BaseCrudClient)
  lệch keyword gốc "Tên quyền" của AuthorityRelation/Form —
  sửa cần chạm component dùng chung, ghi residual cho slice
  component/parent quyết.
- xnhybdm Mã BHYT nông thôn mới ở SysMedicineAdd/Index gốc
  comment-out/hidden và ybdj Giá trần BHYT (ô form) so với cxjje
  cột lưới — Next không hiện xnhybdm là đúng gốc; cột
  oppoolFlag ElectronicPrescription hidden ở gốc, Next không
  hiện là đúng gốc. Tổ chức do org phiên ép như các trang Base
  khác; counts inventory test-deploy-matrix parent chốt khi
  merge (slice này chỉ page họ Medicine + test + matrix).

## X-02 họ ProductManage (review101, dot-2600)

Đối chiếu field/label/placeholder/keyword/required 6 view thật
Areas/ProductManage (ProductCrkfs/ProductType/ProductUnit
Index+Form, A414-A421 PASS) với đích Next `/san-pham/*`, tiếp các
họ Staff/Department-Organize/Role-User/Duty-Module/
PharmacyDrugStorage/Charge/Medicine. Nghiên cứu app tương tự:
OpenMRS/Bahmni inventory & Odoo Inventory (danh mục vật tư/đơn vị
tính: nhãn rõ, placeholder là gợi ý hành động phân biệt nhãn,
required nhất quán) — senior tự approve: placeholder/keyword là
gợi ý nguyên văn gốc, không trùng nhãn (BaseCrudClient mặc định
`placeholder ?? label`); nhãn rõ nghĩa đã khóa cũ giữ nguyên;
required fail-closed giữ nguyên; không thêm flow ghi mới, không
sửa BaseCrudClient/base-bff dùng chung.

| View gốc | Gốc (field/label/placeholder/required) | Next | Kết luận |
|---|---|---|---|
| `ProductManage/Views/ProductCrkfs/Index.cshtml` | Keyword "Tên"; cột Tên phương thức nhập/xuất/Cờ xuất/nhập kho (Nhập kho/Xuất kho)/Hiệu lực/audit | keywordPlaceholder "Tên", cột đúng gốc | PASS field |
| `ProductManage/Views/ProductCrkfs/Form.cshtml` | Cờ* (select Nhập kho 0/Xuất kho 1), Tên phương thức* required placeholder "Vui lòng nhập tên", Tùy chọn/Hiệu lực zt checked; validate "Tên phương thức nhập/xuất là bắt buộc" | Placeholder nguyên văn (dot-2600), crkbz required default 0 | PASS field, residual nhãn Cờ |
| `ProductManage/Views/ProductType/Index.cshtml` | Keyword "Tên"; treeGrid cột Đơn vị/Ghi chú/Hiệu lực/audit (không cột px/parentId) | keywordPlaceholder "Tên", parentId hideInTable | PASS field, residual cột px/nhãn Đơn vị |
| `ProductManage/Views/ProductType/Form.cshtml` | Cấp trên (select option rỗng "==Vui lòng chọn=="), Tên loại* required placeholder "Vui lòng nhập tên", Ghi chú không placeholder, Thứ tự placeholder "Vui lòng nhập thứ tự", zt checked; validate "Tên loại là bắt buộc" | Placeholder nguyên văn + remark rỗng (dot-2600), option rỗng do BaseCrudClient | PASS field |
| `ProductManage/Views/ProductUnit/Index.cshtml` | Keyword "Tên"; cột Đơn vị/Ghi chú/Hiệu lực/audit | keywordPlaceholder "Tên" | PASS field, residual nhãn Đơn vị |
| `ProductManage/Views/ProductUnit/Form.cshtml` | Tên đơn vị* required placeholder "Vui lòng nhập tên", Ghi chú không placeholder, zt checked; validate "Tên đơn vị là bắt buộc" | Placeholder nguyên văn + remark rỗng (dot-2600) | PASS field |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- Nhãn lưới lệch nhãn Form ở gốc: ProductCrkfs cột "Cờ xuất/nhập
  kho" + "Tên phương thức nhập/xuất" so với Form "Cờ"/"Tên phương
  thức" (Next crkbz theo lưới, crkfsmc theo Form — đã khóa
  dot-2449); ProductType/ProductUnit cột name "Đơn vị" so với Form
  "Tên loại"/"Tên đơn vị" (Next theo Form). Title Index
  ProductType/ProductUnit gốc cùng "Bảo trì đơn vị vật tư" (lệch
  copy ở gốc) — Next giữ title rõ nghĩa đã khóa, không sao chép
  lỗi gốc.
- px ProductType chỉ là ô Form gốc (Index treeGrid không cột px)
  nhưng Next một fields[] hiện cột Thứ tự trong bảng; tách
  field form/lưới toàn cục cần đổi BaseCrudClient dùng chung,
  ngoài scope slice này.
- Thông điệp validate gốc từng form ("Tên phương thức nhập/xuất/
  Tên loại/Tên đơn vị là bắt buộc") do tầng BFF/submit quyết định;
  slice này không chạm base-bff/submit lib (slice khác), required
  fail-closed hiện tại giữ nguyên.

## X-02 họ Ward/SysWardRoom/SysWardBed (review103, dot-2606)

Đối chiếu field/label/placeholder/keyword/required 6 view thật
Views/Ward + Views/SysWardRoom + Views/SysWardBed Index+Form
(A328/A332, A494/A495, A500/A501 PASS) với đích Next
`/thanh-toan/khu-phong`, `phong-benh`, `giuong-benh`, tiếp các họ
Staff/Department-Organize/Role-User/Duty-Module/
PharmacyDrugStorage/Charge/Medicine/ProductManage. Nghiên cứu app
tương tự: OpenMRS/Bahmni bed management + HIS admin catalog
(khu/phòng/giường là cây vị trí: nhãn rõ, placeholder là gợi ý
hành động phân biệt nhãn, required nhất quán) — senior tự approve:
placeholder/keyword là gợi ý nguyên văn gốc, không trùng nhãn
(BaseCrudClient mặc định `placeholder ?? label`); nhãn rõ nghĩa đã
khóa cũ giữ nguyên; required fail-closed giữ nguyên; không thêm
flow ghi mới, không sửa BaseCrudClient/base-bff dùng chung.

| View gốc | Gốc (field/label/placeholder/required) | Next | Kết luận |
|---|---|---|---|
| `Views/Ward/Index.cshtml` | Keyword "Tên/Mã/Mã đầu chữ"; cột Tên/Mã/Trưởng khoa/Y tá trưởng/Kỹ thuật viên phục hồi chức năng/Mã đầu chữ/Hiệu lực/audit/Thứ tự | keywordPlaceholder đúng gốc, đủ cột | PASS field, residual thứ tự/nhãn kfzlsz_gh |
| `Views/Ward/Form.cshtml` | Tổ chức*/Tên*/Mã*/Mã đầu chữ* required, placeholder "Vui lòng nhập tên/mã", py/px/kzr_gh/hsz_gh/kfzlsz_gh placeholder rỗng, Trạng thái/Hiệu lực zt checked | Placeholder nguyên văn + rỗng (dot-2606) | PASS field, residual OrganizeId |
| `Views/SysWardRoom/Index.cshtml` | Keyword "Số phòng/Mã phòng/Mã khu bệnh"; cột Số phòng/Mã phòng/Khu bệnh/Khoa/Ghi chú/Hiệu lực/audit/Thứ tự | keywordPlaceholder + cột đúng gốc | PASS field |
| `Views/SysWardRoom/Form.cshtml` | Tổ chức*/Khu bệnh*/Số phòng*/Mã phòng* required, placeholder "Vui lòng nhập số phòng/mã", Khoa select, Ghi chú textarea không placeholder, px rỗng, zt checked, option "==Vui lòng chọn==" | Placeholder nguyên văn + bz/px rỗng (dot-2606) | PASS field, residual OrganizeId/thứ tự px-zt |
| `Views/SysWardBed/Index.cshtml` | Keyword "Mã/Tên"; cột Mã/Tên/Khu bệnh/Phòng bệnh/Loại giường bệnh/Phí giường bệnh/Phụ thu bệnh viện theo hạng/Phí điều trị phòng bệnh/Phí lọc không khí tiệt khuẩn y tế/Hiệu lực/audit | keywordPlaceholder đúng gốc; 4 cột phí hideInForm bổ sung (dot-2606) | PASS field |
| `Views/SysWardBed/Form.cshtml` | Tổ chức*/Mã khu bệnh*/Phòng bệnh*/Mã*/Tên*/Loại giường bệnh*/Cấp giường bệnh* required, cwCode/cwmc không thuộc tính placeholder, option "==Vui lòng chọn==", Hiệu lực zt checked; jcbz + 4 phí trong comment Razor không render | Placeholder rỗng cwCode/cwmc (dot-2606), phí chỉ cột lưới hideInForm không vào form/payload, không jcbz | PASS field, residual OrganizeId |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- `OrganizeId` (Tổ chức) cả 3 Form gốc không có field Next:
  BFF/API ép org phiên như các trang Base khác.
- Thứ tự một fields[] cho cả form và lưới: Ward Next theo Form
  (py/px trước kzr_gh/hsz_gh/kfzlsz_gh, audit cuối) lệch lưới gốc
  (kzr_gh/hsz_gh/kfzlsz_gh/py trước zt/audit, px cuối); SysWardRoom
  px cuối theo lưới nhưng Form gốc px trước zt; SysWardBed cwdj
  hideInTable chen giữa cwlx và 4 phí để cả form/lưới đúng thứ tự
  gốc. Tách thứ tự form/lưới toàn cục cần đổi BaseCrudClient dùng
  chung, ngoài scope slice.
- Nhãn lệch gốc: Ward kfzlsz_gh lưới "Kỹ thuật viên phục hồi chức
  năng" so với Form/Next "Trưởng kỹ thuật viên phục hồi chức
  năng"; zt Form Ward/SysWardRoom "Trạng thái:" + checkbox "Hiệu
  lực" (SysWardBed "Hiệu lực:" + checkbox trống), Next một nhãn
  "Hiệu lực" khớp cột lưới gốc. px number nguyên thay text gốc
  (BFF int32); zt mặc định '1' chung BaseCrudClient khớp checked
  gốc cả 3 Form.
- Mã tự sinh khi Tạo mới ở Form gốc qua
  `/HOME/GetNewFieldUniqueValue` (cwCode xt_cw.cwCode đã ghi ở
  trang giường bệnh; bqCode/bfCode tương tự) chưa có ở Next —
  thuộc nhóm GetNewFieldUniqueValue chờ quyết định đã trình,
  không tự bịa. Counts inventory test-deploy-matrix parent chốt
  khi merge (slice này chỉ 3 page họ Ward + test + matrix + cập
  nhật exact-string khóa cũ dot2420/dot2452/dot2453/dot2506).

## X-02 họ ItemsData/ItemsType/MedicineSupplier/ProductCrkfs/ProductType/ProductUnit (review104, dot-2609)

Đối chiếu field/label/placeholder/keyword/required/cột lưới
12 view thật + 4 view Areas/Sys song song (Views/ItemsData,
Views/ItemsType, Views/MedicineSupplier Index+Form;
Areas/ProductManage ProductCrkfs/ProductType/ProductUnit
Index+Form; Areas/Sys ItemsData/ItemsType Index+Form) với đích
Next `/tu-dien` (ItemsDataByType), `/tu-dien/loai-tu-dien`,
`/du-lieu-co-ban/nha-cung-cap-thuoc`, `/san-pham/*`, tiếp các họ
Staff/Department-Organize/Role-User/Duty-Module/
PharmacyDrugStorage/Charge/Medicine/ProductManage/Ward.
Nghiên cứu app tương tự: OpenMRS/Bahmni concept dictionary +
supplier/inventory catalog và Odoo Inventory/Contacts (từ điển
khái niệm, nhà cung cấp, vật tư/đơn vị tính: nhãn rõ, placeholder
là gợi ý hành động phân biệt nhãn, required nhất quán, cột lưới
chỉ hiện field lưới gốc) — senior tự approve: placeholder/keyword
nguyên văn gốc, không trùng nhãn (BaseCrudClient mặc định
`placeholder ?? label`); nhãn rõ nghĩa đã khóa cũ giữ nguyên;
required fail-closed giữ nguyên; field chỉ-Form gốc ẩn cột
hideInTable (vẫn form/payload), field chỉ-lưới hideInForm;
không thêm flow ghi mới, không sửa BaseCrudClient/base-bff
dùng chung.

| View gốc | Gốc (field/label/placeholder/required) | Next | Kết luận |
|---|---|---|---|
| `Views/ItemsData/Index.cshtml` | Keyword "Tên/Mã", cây loại trái; cột Tên/Mã/Cho phép sửa/Ghi chú/Hiệu lực/audit/Thứ tự | keywordPlaceholder "Tên/Mã", cột đúng gốc, AllowEdit hideInForm, ItemId/ParentId hideInTable | PASS field, residual thứ tự form |
| `Views/ItemsData/Form.cshtml` | Tổ chức*/Tên*/Mã* required placeholder "Vui lòng nhập tên/mã", Thứ tự + Ghi chú textarea không placeholder, Tùy chọn/Hiệu lực zt checked | Placeholder nguyên văn + px/Description/ParentId rỗng (dot-2609) | PASS field, residual OrganizeId/ItemId-ParentId superset |
| `Areas/Sys/Views/ItemsData/Index.cshtml` + `Form.cshtml` | Keyword "Tên/Mã"; cột Tên/Mã/Thứ tự/Ghi chú/Hiệu lực/thời gian tạo-sửa (không AllowEdit/audit người); Form như trên không Tổ chức | Đích `/tu-dien` theo bản non-Areas đầy đủ hơn | PASS field, residual song song Areas |
| `Views/ItemsType/Index.cshtml` | Keyword "Tên/Mã"; cột Tên/Mã/Ghi chú/Thứ tự/Hiệu lực/audit | keywordPlaceholder "Tên/Mã", cột Tên/Mã/Thứ tự/Ghi chú/Hiệu lực/audit theo Areas/Form | PASS field, residual thứ tự Description-px song song |
| `Views/ItemsType/Form.cshtml` | Stub rỗng (Layout null, body trống, không field) | Form thật ở Areas/Sys, Next không sao chép stub | PASS field (stub ghi nhận) |
| `Areas/Sys/Views/ItemsType/Index.cshtml` + `Form.cshtml` | Keyword "Tên/Mã"; cột Tên/Mã/Thứ tự/Ghi chú/Hiệu lực/thời gian; Form Cấp trên option "==Vui lòng chọn==", Tên*/Mã* placeholder "Vui lòng nhập tên/mã", Thứ tự/Ghi chú không placeholder, zt checked | Placeholder nguyên văn + px/Description rỗng (dot-2609), ParentId select hideInTable option rỗng BaseCrudClient | PASS field |
| `Views/MedicineSupplier/Index.cshtml` | Keyword "Tên/Mã/Mã đầu chữ"; cột Tên/Mã/Mã đầu chữ/Địa chỉ liên hệ/Số điện thoại liên hệ/Hiệu lực/audit/Thứ tự | keywordPlaceholder đúng gốc; khối quản trị cột theo Form, Bz hideInTable | PASS field, residual nhãn Dz/thứ tự px |
| `Views/MedicineSupplier/Form.cshtml` | Tổ chức*/Tên*/Mã*/Địa chỉ*/Số điện thoại liên hệ*/Mã đầu chữ* required placeholder "Vui lòng nhập tên/mã/địa chỉ/số điện thoại liên hệ" + py/px rỗng, Tùy chọn/Hiệu lực zt checked, Ghi chú textarea | Placeholder đã nguyên văn từ dot-2471, khóa lại dot-2609 | PASS field, residual OrganizeId/mã tự sinh |
| `Areas/ProductManage/Views/ProductCrkfs/Index.cshtml` + `Form.cshtml` | Keyword "Tên"; cột Tên phương thức nhập/xuất/Cờ xuất/nhập kho/Hiệu lực/audit; Form Cờ* select Nhập kho 0/Xuất kho 1, Tên phương thức* placeholder "Vui lòng nhập tên", zt checked | Đã nguyên văn dot-2600, khóa lại dot-2609 | PASS field, residual nhãn/thứ tự crkbz-crkfsmc |
| `Areas/ProductManage/Views/ProductType/Index.cshtml` + `Form.cshtml` | Keyword "Tên"; treeGrid cột Đơn vị/Ghi chú/Hiệu lực/audit (không px/parentId); Form Cấp trên option rỗng, Tên loại* placeholder "Vui lòng nhập tên", Ghi chú không placeholder, Thứ tự placeholder "Vui lòng nhập thứ tự", zt checked | Placeholder dot-2600 + px hideInTable (dot-2609, gỡ residual review101: px chỉ Form) | PASS field, residual nhãn Đơn vị |
| `Areas/ProductManage/Views/ProductUnit/Index.cshtml` + `Form.cshtml` | Keyword "Tên"; cột Đơn vị/Ghi chú/Hiệu lực/audit; Form Tên đơn vị* placeholder "Vui lòng nhập tên", Ghi chú không placeholder, zt checked | Đã nguyên văn dot-2600, khóa lại dot-2609 | PASS field, residual nhãn Đơn vị |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- `OrganizeId` (Tổ chức) Form ItemsData/MedicineSupplier gốc
  không field Next riêng: BFF/API ép org phiên. ItemId/ParentId
  ItemsData là superset đã khóa dot-1436/1441 (gốc ép ItemId từ
  nút cây, không ô form) — giữ sửa tay required, placeholder
  ItemId riêng, ParentId rỗng dot-2609.
- Thứ tự một fields[] form+lưới: ItemsData Next theo lưới gốc
  (Description/zt/audit/px cuối) lệch Form gốc (px trước
  zt/Description); ItemsType Next theo Areas Index/Form
  (px trước Description/zt) lệch root Index (Description trước
  px) + Form gốc (zt trước Description); MedicineSupplier Next
  theo Form (px trước zt/Bz/audit) lệch Index (px cuối, Dz
  "Địa chỉ liên hệ" vs Form/Next "Địa chỉ"); ProductCrkfs Next
  theo Form (crkbz trước crkfsmc, nhãn lưới "Cờ xuất/nhập kho")
  lệch Index (crkfsmc "Tên phương thức nhập/xuất" trước).
  ProductType/ProductUnit cột name lưới "Đơn vị" vs Form/Next
  "Tên loại"/"Tên đơn vị"; title Index gốc cùng "Bảo trì đơn vị
  vật tư" (lệch copy gốc) Next giữ title rõ nghĩa. Tách thứ tự/
  nhãn form-lưới toàn cục cần đổi BaseCrudClient dùng chung,
  ngoài scope.
- Khối đọc chỉ-đọc phía trên (SysDictionary, SupplierSearch/
  SupplierDetail) là superset tra cứu API gốc, nhãn rõ nghĩa
  riêng ("Tên nhà cung cấp"/"Mã NCC"/"Trạng thái"), không thay
  khối quản trị đúng gốc bên dưới; không sửa ở slice này.
- Mã tự sinh GetNewFieldUniqueValue (gysCode MedicineSupplier)
  + tự sinh py theo tên (keyup toShouPin gốc) chưa có ở Next —
  thuộc nhóm chờ quyết định đã trình, không tự bịa. px number
  thay text gốc; zt mặc định '1' chung khớp checked gốc.
  Counts inventory test-deploy-matrix parent chốt khi merge
  (slice này chỉ ItemsDataByType + loai-tu-dien + loai-san-pham
  + test + matrix + cập nhật exact-string khóa cũ
  dot1436/dot2470).

## X-02 họ SysDiagnosis/SysMedicalOrderFrequency/SysNation/SysNationality/AntibioticType/SysTCMSyndrome (review105, dot-2612)

Đối chiếu field/label/placeholder/keyword/required/cột lưới
12 view Views (SysDiagnosis Index/Form/Surgery/SurgeryFrom,
SysMedicalOrderFrequency, SysNation, SysNationality,
AntibioticType Querry/SettingForm, SysTCMSyndrome Index+Form)
+ 8 view Areas song song (Settlement SysDiagnosis/
SysTCMSyndrome, Sys SysNation/SysNationality Index+Form) với
đích Next `/du-lieu-co-ban/chan-doan|chung-hau-dong-y|dan-toc|
quoc-tich|loai-khang-sinh`, `/thanh-toan/tan-suat-y-lenh`,
tiếp các họ Staff/Department-Organize/Role-User/Duty-Module/
PharmacyDrugStorage/Charge/Medicine/ProductManage/Ward/
Items-Product. Nghiên cứu app tương tự: OpenMRS/Bahmni concept
dictionary (chẩn đoán ICD, dân tộc/quốc tịch), OpenEMR/GNU
Health danh mục lâm sàng + tần suất y lệnh — nhãn rõ,
placeholder là gợi ý hành động phân biệt nhãn, cột lưới chỉ
hiện field lưới gốc. Senior UI/UX tự approve: placeholder/
keyword nguyên văn gốc, không trùng nhãn (BaseCrudClient mặc
định `placeholder ?? label`); nhãn rõ nghĩa đã khóa cũ giữ
nguyên; required fail-closed giữ nguyên; field lưới gốc
hidden ẩn cột hideInTable (vẫn form/payload); không flow ghi
mới, không sửa BaseCrudClient/base-bff dùng chung.

| View gốc | Gốc (field/label/placeholder/required) | Next | Kết luận |
|---|---|---|---|
| `Views/SysDiagnosis/Index.cshtml` | Keyword "Tên/Mã/Mã đầu chữ", cột Tên/Mã chẩn đoán bản quốc gia lâm sàng/Loại/ICD10/ICD10 bổ sung/BHYT/Mã đầu chữ/Hiệu lực/audit; wb/AllowEdit/px hidden, gjybdm comment | keyword đúng gốc, wb/px hideInTable (dot-2612), không AllowEdit/gjybdm | PASS field, residual py trước BHYT |
| `Views/SysDiagnosis/Form.cshtml` | Tổ chức, Tên*/Mã* placeholder "Vui lòng nhập tên/mã", Loại select, ICD10/bổ sung/Mã đầu chữ*/BHYT placeholder "", gjybdm + wb/px comment @* *@, zt/mxb checked | Placeholder nguyên văn + rỗng còn lại (dot-2612), wb/px form giữ theo Settlement | PASS field, residual OrganizeId/wb-px comment |
| `Views/SysDiagnosis/Surgery.cshtml` + `SurgeryFrom.cshtml` | Keyword "Tên/Mã/Mã đầu chữ", cột Mã/Tên bản quốc gia lâm sàng/BHYT/Cấp/Loại/Pinyin/Hiệu lực; Form Mã*/Tên* placeholder mã/tên, BHYT/Pinyin* rỗng, Cấp*/Loại* select "==Vui lòng chọn==" | Placeholder nguyên văn (dot-2612), nhãn form/lưới tách hideInTable/hideInForm sẵn | PASS field |
| `Areas/Settlement/Views/SysDiagnosis/*` | Bản rút gọn: cột Tên/Mã/Loại/ICD10/bổ sung/Mã đầu chữ/Wubi/Thứ tự/Hiệu lực/thời gian, Form không BHYT | Đích Next theo bản Views đầy đủ hơn | PASS field, residual song song Areas |
| `Views/SysMedicalOrderFrequency/Index.cshtml` + `Form.cshtml` | Keyword "Mã/Tên", cột Mã/Tên tần suất/Mô tả/Số lần/Chu kỳ/Đơn vị/Cờ tuần/Thời gian/Hiệu lực/audit; Form Tổ chức*/Tên*/Mô tả* placeholder "VD:mỗi ngày 3 lần"/Mã*/Số lần*/Chu kỳ*/Đơn vị*/Cờ tuần*/Thời gian* không placeholder còn lại, zt checked | keyword đúng gốc, placeholder VD nguyên văn + rỗng còn lại (dot-2612) | PASS field, residual nhãn/thứ tự Tên form |
| `Views/SysNation/Index.cshtml` + `Areas/Sys/Views/SysNation/Form.cshtml` | Keyword "Tên/Mã/Mã đầu chữ", cột Tên/Mã/Mã đầu chữ/Hiệu lực/audit/Thứ tự cuối; Form Tên*/Mã* placeholder tên/mã, py*/px rỗng, zt checked | Placeholder nguyên văn, px hideInTable + bản sao hideInForm cuối lưới (dot-2612), nhãn Tên/Mã dân tộc rõ nghĩa giữ | PASS field, residual nhãn/thứ tự form |
| `Views/SysNationality/Index.cshtml` + `Areas/Sys/Views/SysNationality/Form.cshtml` | Như SysNation (gjmc/gjCode) | Như dân tộc, nhãn Tên/Mã quốc tịch giữ (dot-2612) | PASS field, residual nhãn/thứ tự form |
| `Views/AntibioticType/AntibioticTypeQuerry.cshtml` + `AntibioticTypeSettingForm.cshtml` | Master-detail cấp 1/2 cột Tên phân loại/Cấp phân loại/Cấp quyền; Form Cấp phân loại label panel, *Tên phân loại không placeholder, Cấp quyền select 0/1/2 | AntibioticTypeClient đúng gốc, không placeholder, khóa lại dot-2612 | PASS field |
| `Views/SysTCMSyndrome/Index.cshtml` + `Form.cshtml` (+ Settlement) | Keyword "Tên/Mã/Mã đầu chữ", cột Tên/Mã/Mã đầu chữ/Wubi/Cho phép sửa/Hiệu lực/audit/Thứ tự; Form Tổ chức/Tên*/Mã* placeholder tên/mã, py*/wb/px rỗng, zt checked | Đã nguyên văn dot-2579, khóa lại dot-2612 | PASS field, residual OrganizeId |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- `OrganizeId` (Tổ chức) Form chẩn đoán/tần suất/chứng hậu gốc
  không field Next riêng: BFF/API ép org phiên.
- Thứ tự một fields[] form+lưới: chẩn đoán Next py trước khối
  BHYT (Form gốc) lệch lưới gốc (py sau BHYT); tần suất Next
  theo lưới (Mã trước Tên tần suất) lệch Form (Tên/Mô tả/Mã,
  nhãn "Tên:" vs lưới/Next "Tên tần suất"); dân tộc/quốc tịch
  Next Mã trước Tên + nhãn rõ nghĩa lệch Form/lưới gốc Tên/Mã.
  Tách form/lưới cần đổi BaseCrudClient dùng chung, ngoài scope.
- wb/px chẩn đoán: Form root comment @* *@, Settlement còn ô;
  Next giữ ô form + ẩn cột theo lưới root hidden — payload vẫn
  gửi wb/px như trước, không đổi hành vi ghi slice này.
- px number thay text gốc; zt/mxb mặc định khớp checked gốc;
  py tự sinh theo tên (toShouPin gốc) chờ quyết định đã trình,
  không tự bịa. Counts inventory test-deploy-matrix parent
  chốt khi merge.

## X-02 họ PharmacyWindow/PharmacyDepartment/SysMedicineAuthorityRelation (review106, dot-2615)

| View gốc | Gốc (field/label/placeholder/required) | Next | Kết luận |
|---|---|---|---|
| `Views/PharmacyWindow/Index.cshtml` | Keyword "Tên/Mã", cột Tên/Mã/Thứ tự/Hiệu lực/audit | keyword + cột đúng gốc, khóa dot-2615 | PASS field |
| `Views/PharmacyWindow/Form.cshtml` | Tổ chức*, Tên*/Mã* placeholder đều "Vui lòng nhập tên", Thứ tự placeholder "", Trạng thái/zt Hiệu lực checked | Placeholder nguyên văn + px rỗng (dot-2615), zt Hiệu lực | PASS field, residual OrganizeId/chữ mã |
| `Views/PharmacyDepartment/Index.cshtml` + `Form.cshtml` | Keyword "Tên/Mã/Mã đầu chữ", cột Tên/Mã/Mã đầu chữ/Mã khoa/Hiệu lực/audit/Thứ tự; Form Tên*/Mã*/Mã khoa tương ứng* placeholder tên/mã/mã khoa, ynwbz/yjbmjb/fybz/mzzybz, py*/px rỗng, zt checked | Đã nguyên văn dot-2579/2503, khóa lại dot-2615 | PASS field, residual OrganizeId/nhãn checkbox |
| `Views/PharmacyDepartment/OpenMedicineIndex.cshtml` + `OpenMadicineForm.cshtml` | Keyword "Tên/Mã/Mã đầu chữ", cột Tên khoa dược/Tên nhóm lớn/Hiệu lực/audit/Thứ tự; Form Tổ chức*/Mã khoa dược*/Mã nhóm thu phí lớn* select "==Vui lòng chọn==", px placeholder "", zt checked | px placeholder rỗng nguyên văn (dot-2615), select đúng nguồn gốc | PASS field, residual OrganizeId |
| `Views/SysMedicineAuthorityRelation/Index.cshtml` + `Form.cshtml` | Keyword nhân viên "Mã nhân viên/Họ tên/Khoa phòng", keyword quyền "Mã quyền/Tên quyền", cột gh/Name/DepartmentName + name/qxCode/qxmc (zt comment), Form cây keyword "Tên quyền" | keyword/cột đúng gốc dot-2493/1501, khóa lại dot-2615 | PASS field, residual cột phụ/lọc cây |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- `OrganizeId` (Tổ chức) Form cửa sổ/khoa dược/danh sách mở gốc
  không field Next riêng: BFF/API ép org phiên.
- Placeholder yfckCode gốc ghi "Vui lòng nhập tên" (lệch nghĩa
  Mã) — giữ nguyên văn gốc dot-2615 như các họ trước; sửa chữ
  cần quyết định riêng, không tự bịa.
- Nhãn checkbox khoa dược: Next theo formTitle gốc "Cờ trong/
  ngoài viện"/"Cờ phát thuốc", checkbox gốc ghi "Trong viện"/
  "Cho phép phát thuốc"; zt formTitle "Trạng thái" + nhãn
  "Hiệu lực" gộp một nhãn Next.
- Quan hệ ủy quyền: Next thêm cột phụ DepartmentCode/zt (zt gốc
  comment ở cả 2 lưới, dot-2493 đã ghi); placeholder lọc cây
  quyền BaseCrudClient "Lọc theo tên / mã quyền" lệch gốc
  "Tên quyền" — sửa BaseCrudClient dùng chung ngoài scope slice.
- px number thay text gốc. Counts inventory test-deploy-matrix
  parent chốt khi merge.

## X-02 họ Application/Combination/ModuleButton/ReportManagement (review107, dot-2618)

| View gốc | Gốc (field/label/placeholder/required) | Next | Kết luận |
|---|---|---|---|
| `Areas/Sys/Views/Application/Index.cshtml` + `Form.cshtml` + `Organizes.cshtml` | Index không ô keyword (btn_search tham chiếu #txt_keyword không tồn tại), cột Tên/Hiệu lực/audit; Form Tên*/Url* placeholder="", Tùy chọn/zt Hiệu lực checked; Organizes cây cơ sở + Ủy quyền tất cả/Hủy tất cả | hideKeyword + cột đúng gốc; placeholder rỗng nguyên văn Name/Host (dot-2618), zt Hiệu lực | PASS field, residual nhãn Tùy chọn |
| `Areas/Sys/Views/Combination/Index.cshtml` + `materialIndex.cshtml` + `projectIndex.cshtml` + `CatalogComparison.cshtml` | Keyword Tên thuốc/vật tư/hạng mục/Tên; lọc BHYT Tên thuốc/vật tư/hạng mục BHYT, Số phê duyệt/đăng ký BHYT, Doanh nghiệp sản xuất/vật tư BHYT; ô Mã thuốc/vật tư tiêu hao/hạng mục trong @* *@ comment | combination-config keywordHint/gjybdmHint/pzwhLabel/ypmcLabel nguyên văn dot-2391, khóa lại dot-2618; ô comment không dựng lại | PASS field, residual BHYT ngoài |
| `Views/ModuleButton/Index.cshtml` + `Form.cshtml` + `Organizes.cshtml` | Cột Tên/Kết nối/Mã/Có mở không/Giới thiệu/Thứ tự/Hiệu lực/audit; Form Tên*/Mã* placeholder "Vui lòng nhập tên/mã", Kết nối/Thứ tự/Mô tả không placeholder, Tùy chọn/zt checked | ModuleButtonClient placeholder nguyên văn dot-2400, khóa lại dot-2618 | PASS field, residual nhãn Tùy chọn/Mô tả |
| `Views/ReportManagement/Index.cshtml` + `Form.cshtml` + `MianForm.cshtml` | Keyword "Tên báo cáo"; Form Tên* placeholder "Vui lòng nhập tên", Báo cáo/Mã không placeholder; MianForm không placeholder, Loại báo cáo select | ReportClient keyword + placeholder nguyên văn dot-2401, khóa lại dot-2618 | PASS field, residual máy chủ báo cáo ngoài |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- Nhãn formTitle "Tùy chọn:" + checkbox "Hiệu lực" gốc
  (Application/ModuleButton) gộp một nhãn Next "Hiệu lực" như các
  họ trước; tách nhãn cần đổi component dùng chung, ngoài scope.
- Combination: lưu đối mã BHYT + CatalogComparison tải lên/thu hồi
  gọi dịch vụ BHYT ngoài chưa mở (A021 PARTIAL, chờ user/vendor);
  ô Mã thuốc/vật tư/hạng mục gốc nằm trong comment @* *@ nên
  không dựng lại.
- ReportManagement: chạy/thiết kế báo cáo nhúng máy chủ báo cáo
  ngoài (ReportUrl) chưa mở, không nút giả; OrganizeId/HospitalCode
  Form gốc không field Next riêng (BFF/API ép org phiên).
- Counts inventory test-deploy-matrix parent chốt khi merge.

## X-02 họ GzybBaseInfo/CommonLibrary/Consult/Home/Login/ModuleButton-Details/Rehab (review110, dot-2627)

Bulk cuối 24 view actionable của mẫu số con X-02 (dot-2626:
138/184, còn 24 actionable + 22 chỉ phân loại). Đối chiếu
field/label/placeholder/required/cột lưới từng view gốc với
đích Next; lệch thật sửa ở dot này, residual ghi rõ, không tự
promote X-02 (22 SHARED/DEAD/BLOCKED chờ parent xác nhận).

| View gốc | Gốc (field/label/placeholder/required/cột) | Next | Kết luận |
|---|---|---|---|
| `Areas/Settlement/Views/GzybBaseInfo/Index.cshtml` + `Areas/Settlement/Views/GzybBaseInfo/MedicalInsuranceCatalogue.cshtml` | Index nút ICD10/hạng mục/đối chiếu mã + lưới; Catalogue Danh mục:/Số phiên bản:/Thuốc/Tên hạng mục: + 4 tab tra cứu BHYT ngoài (danh mục/từ điển/chẩn đoán/người hành nghề, cột prac_psn_*) | /thanh-toan/co-so-bao-hiem-y-te nhãn Danh mục:/Số phiên bản:/Thuốc/Tên hạng mục: nguyên văn, 13 danh mục tải + cột VO, nút MaxLsh; tab tra cứu dịch vụ BHYT cục bộ không mở, ghi rõ trên trang | PASS field phần mở, residual BHYT ngoài |
| `Views/CommonLibrary/Index.cshtml` + `Views/CommonLibrary/ChargeItemForm.cshtml` + `Views/CommonLibrary/SysCommonChargeCategoryForm.cshtml` + `Views/CommonLibrary/SysCommonMedicineAdd.cshtml` + `Views/CommonLibrary/SysCommonStuffAdd.cshtml` + `Views/CommonLibrary/SysMedicalOrderFrequencyForm.cshtml` | 5 tab, keyword Tên/Mã/Mã đầu chữ/Số chuẩn thuốc quốc gia, Quy cách, Tên nhà sản xuất, Tên, Tên/Mã/Mã đầu chữ, Mã/Tên; form placeholder chỉ dlmc/dlCode/sn, sfxmCode, yzpcmcsm, 6 ô đơn vị/hệ số thuốc-vật tư, còn lại placeholder=""/không có; required OrganizeId + field * từng form | /he-thong/thu-vien-chung 5 tab keyword/cột dot-2536/2581, placeholder nguyên văn sẵn có; dot-2627 thêm placeholder:'' cho 70 field text/number/textarea còn thiếu (47 CommonLibraryTabs + 23 tab thuốc) thay trùng nhãn mặc định | PASS field, residual tab hc ô phụ + OrganizeId ép org |
| `Views/Consult/Index.cshtml` + `Views/Consult/ExpertForm.cshtml` + `Views/Consult/NormalForm.cshtml` | Keyword Tên khoa/Mã khoa; lưới khoa Code/Name/operate, lưới phòng zsCode Mã phòng khám/zsmc/CreateTime/CreatorCode/zt; ExpertForm chọn chuyên gia; NormalForm Mã cơ sở*/Tổ chức*/Mã khoa*/Khoa*/Số phòng khám* | /he-thong/tu-van keyword + cột khoa nguyên văn, form thường Tổ chức*/Khoa*/Số phòng khám* (mã ẩn disabled theo khoa chọn); dot-2627 thêm cột Mã phòng khám còn thiếu vào lưới phòng | PASS field |
| `Views/Home/About.cshtml` + `Views/Home/Default.cshtml` + `Views/Home/Index.cshtml` + `Views/Home/Notice.cshtml` + `Views/Home/UserOrgChoose.cshtml` | About tĩnh + ủng hộ vendor; Default biểu đồ/thống kê/thông báo 2016; Index khung Shell/menu/tab; Notice phòng trò chuyện ẩn danh; UserOrgChoose danh sách tên cơ sở | /gioi-thieu tĩnh không số liệu bịa (không nút ủng hộ vendor), / trang chủ menu nhanh/biểu đồ thật/trạng thái kết nối, Shell thay khung Index, /thong-bao MsgQueue thật (khác Notice gốc, PARTIAL-ROUTE giữ), /chon-co-so danh sách cơ sở chỉ đọc | PASS field phần mở, residual Notice/ủng hộ/chuyển cơ sở |
| `Views/Login/Index.cshtml` | txt_account placeholder Tài khoản đăng nhập, txt_password Mật khẩu đăng nhập, txt_code Mã xác minh, nút Đăng nhập | LoginForm nhãn Tên đăng nhập/Mật khẩu + required; dot-2627 thêm placeholder Tài khoản đăng nhập/Mật khẩu đăng nhập nguyên văn; mã xác minh tắt ở hệ thống, ghi rõ, không ô giả | PASS field, residual captcha chờ quyết |
| `Views/ModuleButton/Details.cshtml` | Tên:/Mã:/Kết nối:/Thứ tự:/Tùy chọn:(Hiệu lực)/Mô tả:/Người tạo:/Thời gian tạo:/Người sửa:/Thời gian sửa: chỉ đọc | /to-chuc/nut-chuc-nang form Tên*/Mã*/Kết nối/Thứ tự/Hiệu lực/Mô tả + lưới audit Người tạo/Thời gian tạo/Sửa cuối/Thời gian sửa cuối (Details-superset) | PASS field, residual nhãn Tùy chọn/Sửa cuối |
| `Views/RehabChargeClassification/Index.cshtml` + `Views/RehabChargeClassification/Form.cshtml` + `Views/RehabChargeItem/Index.cshtml` + `Views/RehabChargeItem/Form.cshtml` + `Views/RehabChargeItemComparison/Index.cshtml` + `Views/RehabChargeItemComparison/Form.cshtml` | Keyword Tên/Mã/Mã đầu chữ cả 3; cột Code/Name/py/zt/audit/px, sfflName/CollectionMethod, kfsfxm/xtsfxm/dj/duration; Form Tổ chức*/Tên*/Mã*/py*/Phương thức*/Phân loại*, đối chiếu 4 field lookup*, không placeholder | /phuc-hoi/phan-loai-phi + /phuc-hoi/hang-muc-phi + /phuc-hoi/doi-chieu-hang-muc keyword/cột/required/placeholder:'' đã nguyên văn (dot-2603 ghi chú), khóa lại dot-2627 | PASS field, residual OrganizeId ép org |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- 22 view SHARED/DEAD-AT-ORIGIN/BLOCKED còn lại của mẫu số
  con X-02 chỉ phân loại trong docs/x-coverage-denominators.md,
  chờ parent xác nhận phạm vi khi promote; worker không tự
  quyết (gồm _YibaoCommonView BLOCKED BHYT ngoài).
- Gzyb tab tra cứu 1304/1312/1316-1319 + tải BHYT cục bộ/đối
  chiếu mã, Home/Notice phòng trò chuyện ẩn danh (Next dùng
  MsgQueue), About ủng hộ vendor, Login mã xác minh,
  UserOrgChoose chuyển cơ sở (SwithOrg) — chờ quyết định
  user/vendor riêng, không nút giả.
- CommonLibrary tab hc ô txt_keyword_hc2 gửi nhầm ypgg ở gốc
  (residual dot-1893) và OrganizeId form ép org phiên/library
  scope; nhãn Tùy chọn:/Người sửa: Details gộp Sửa cuối/Hiệu
  lực như các họ trước.
- Counts inventory test-deploy-matrix parent chốt khi merge.

## X-02 họ Shared/Dead/Blocked (review111, dot-2631)

22 view cuối của mẫu số con X-02 (dot-2626/dot-2627:
162/184 đã nêu đích danh, còn 22 = 16 SHARED +
5 DEAD-AT-ORIGIN + 1 BLOCKED chỉ phân loại). Đối chiếu
từng `.cshtml` gốc (field/label/placeholder/required, nơi
dùng thật, endpoint thật) với tương đương Next; nêu đích
danh 22/22 dưới đây, mẫu số con thành 184/184 đã nêu,
0 view chưa nêu. Không defect field/placeholder thật nên
không sửa `src`; residual ghi rõ, không tự promote X-02
(parent xác nhận phạm vi SIGNED-OFF cho DEAD/BLOCKED +
tương đương Shell/layout cho SHARED, live-check sau
rebuild). Nghiên cứu app tương tự OpenMRS/Bahmni +
OpenEMR admin: layout/error dùng chung một bề mặt, trang
chết/demo không dựng lại, tích hợp bảo hiểm ngoài tách
adapter riêng — senior tự approve phân loại này.

| View gốc | Gốc (field/label/placeholder/required/nơi dùng) | Next | Kết luận |
|---|---|---|---|
| `Areas/AccessManage/Views/_ViewImports.cshtml` | 6 dòng @using/@addTagHelper, không field/placeholder | import React/tsconfig, không route | SHARED, không field để đối chiếu |
| `Areas/PharmacyDrugStorage/Views/_ViewImports.cshtml` | giống hệt bản Views (khóa byte-equal trong test) | import React/tsconfig | SHARED |
| `Areas/ProductManage/Views/_ViewImports.cshtml` | giống hệt bản Views | import React/tsconfig | SHARED |
| `Areas/Settlement/Views/_ViewImports.cshtml` | giống hệt bản Views | import React/tsconfig | SHARED |
| `Areas/Sys/Views/_ViewImports.cshtml` | giống hệt bản Views | import React/tsconfig | SHARED |
| `Views/_ViewImports.cshtml` | giống hệt 5 bản Areas | import React/tsconfig | SHARED |
| `Views/_ViewStart.cshtml` | Layout = null (mỗi view tự khai layout) | `src/app/layout.tsx` lang="vi", title Viet HIS, viewport | SHARED |
| `Views/Shared/_Layout.cshtml` | template mặc định navbar/footer Viet HIS, 0 view dùng | layout.tsx + Shell (parent giữ Shell) | SHARED chết trong SHARED, không dựng lại |
| `Views/Shared/_Form.cshtml` | khung form RenderBody + AntiForgeryToken, lang vi, viewport, 87 view dùng, không placeholder | layout + modal/form component, BFF session thay antiforgery | SHARED |
| `Views/Shared/_Index.cshtml` | khung danh sách RenderBody + AntiForgeryToken, 72 view dùng | layout + BaseCrudClient | SHARED |
| `Views/Shared/_LayoutIndex.cshtml` | khung danh sách RenderBody + AntiForgeryToken, 2 view ItemsData dùng | layout + BaseCrudClient | SHARED |
| `Views/Shared/_crossDomain.cshtml` | rỗng có chủ đích (comment shim), _Form/_Index include | SSO cookie adopt, không iframe shim | SHARED |
| `Views/Shared/_BottomButtonsView.cshtml` | nút F{key}:{text} theo BottomButtonViewModel, 1 nơi dùng AntibioticTypeQuerry F3 Thêm mới/F4 Sửa/F6 Xóa | AntibioticTypeClient đủ nút Thêm mới/Sửa/Xóa hai cấp | SHARED, residual tiền tố/phím F |
| `Views/Shared/_MiddleButtonsView.cshtml` | cùng model nút F, 0 view dùng | nút component trong từng client | SHARED chết trong SHARED |
| `Views/Shared/_OrganizeIdDDLToolbarSearchView.cshtml` | select OrganizeId không nhãn/placeholder + nút refresh, đổi là tìm lại lưới, 30 view dùng, nguồn /Organize/GetChildTreeSelectJson | org ép theo phiên BFF, OrganizeLookup tra cứu cây riêng | SHARED, residual select tổ chức từng trang |
| `Views/Shared/Error.cshtml` | "Đã xảy ra sự cố, vui lòng liên hệ quản trị viên" + Chi tiết ngoại lệ (alert chung), title rỗng | error.tsx/global-error "Đã xảy ra lỗi" + Thử lại + digest, not-found 404, forbidden 403, không lộ stack | SHARED, Next tốt hơn gốc |
| `Views/CommonLibrary/ChargeCategoryBase/Form.cshtml` | form lồng mồ côi, bản sao SysCommonChargeCategoryForm khác OrganizeId đang bật (bản sống comment + org='*'); required Tổ chức/Tên/Mã/Mã đầu chữ/Loại nhóm lớn/Cờ ngoại trú-nội trú, placeholder chỉ dlmc/dlCode/sn | CommonLibraryTabs + /thanh-toan/phan-loai-phi placeholder nguyên văn, org ép phiên/'*' | DEAD-AT-ORIGIN, field đã phủ ở bản sống |
| `Views/DataMedicalInsurance/Index.cshtml` | 1 nút "BHYT nông thôn mới" không handler, controller chỉ Index trả view | không route/redirect, tra cứu BHYT nông thôn mới thật ở thuốc (MedicineBhytClient) | DEAD-AT-ORIGIN, không nút giả |
| `Views/Demo/Index.cshtml` | nút Tạo mới/Sửa, btn_edit không định nghĩa, DemoController rỗng không action | không route/redirect | DEAD-AT-ORIGIN |
| `Views/Demo/Form.cshtml` | tab Thông tin cơ bản, Tên* placeholder "Vui lòng nhập tên", không submit | không route/redirect | DEAD-AT-ORIGIN |
| `Views/ModuleButton/CloneButton.cshtml` | cây checkbox Sao chép nút, gọi GetCloneButtonTreeJson/SubmitCloneButton không tồn tại trong controller gốc | /to-chuc/nut-chuc-nang không nút sao chép giả | DEAD-AT-ORIGIN |
| `Views/Shared/_YibaoCommonView.cshtml` | 2 ActiveX BHYT Guian/GuianBase .cab ẩn, chỉ GzybBaseInfo/Index include | không ActiveX, trang cơ sở BHYT ghi rõ phần ngoài chưa mở | BLOCKED BHYT ngoài chờ user/vendor |

Residual có chủ đích (không tự promote, không sửa ngoài slice):

- Phạm vi SIGNED-OFF cho 5 DEAD + 1 BLOCKED và tương
  đương Shell/layout cho 16 SHARED chờ parent xác nhận
  khi promote X-02; worker chỉ phân loại + khóa tĩnh
  184/184, live desktop+mobile thuộc web-checker sau
  rebuild (0 POST ghi, idle PASS).
- _BottomButtonsView: Next không tiền tố F3/F4/F6 và
  không phím tắt F (tránh đụng phím trình duyệt); nút
  Thêm mới/Sửa/Xóa đã đủ hai cấp ở AntibioticTypeClient.
- _OrganizeIdDDLToolbarSearchView: Next không select tổ
  chức từng trang, org ép theo phiên; đổi cơ sở thuộc
  quyết định SwithOrg đã ghi ở họ Home/Login.
- _YibaoCommonView ActiveX BHYT Windows-only chờ
  user/vendor, không dựng adapter giả.
- Counts inventory test-deploy-matrix parent chốt khi merge.

## X-02 promote audit (review113, dot-2636)

Audit checklist promote theo `docs/x-coverage-denominators.md`
(base V2.2 `ddad06821`, ma trận hiệu lực 421/461): kiểm kê
184 `.cshtml` = 184 dòng bảng chính (PASS-REDIRECT 126 +
PARTIAL-ROUTE 25 + DETAILS 7 + SHARED 16 + DEAD-AT-ORIGIN 9 +
BLOCKED 1); field-audit nêu đích danh 184/184 (24 actionable
dot-2627 + 22 SHARED/DEAD/BLOCKED dot-2631); lock test họ
views-fields + denominators. Nghiên cứu app tương tự ngắn:
charge master Epic/Oracle Health + Bahmni/OpenMRS concept
admin — nhãn rõ, placeholder là gợi ý phân biệt nhãn, không
trùng nhãn; senior tự approve nguyên tắc placeholder nguyên
văn gốc, required/flow ghi giữ nguyên.

Defect thật còn lại trong scope views/fields đã sửa dot này:
dot-2573 khóa placeholder `SysChargeItem/Form.cshtml` cho
`/thanh-toan/hang-muc-phi` nhưng hai config trùng cùng
form/action `SysChargeItem_SubmitForm` ở
`/du-lieu-co-ban/danh-muc-thu-phi` + `/du-lieu-co-ban/vat-tu`
vẫn thiếu placeholder 18 field text/number/textarea nên
BaseCrudClient mặc định placeholder trùng nhãn. Gốc: chỉ
`sfxmCode` placeholder "Vui lòng nhập mã", 16 ô
placeholder="", `sfxmmc`/`bz` không thuộc tính placeholder.
Đã thêm placeholder nguyên văn cho 18 field × 2 trang
(`zt` render checkbox, không placeholder), khóa
`tests/unit/dot2636-basehosp-review113-x02-promote-audit.test.ts`
(FAIL-on-base 2 test placeholder trước khi sửa).

Residual — chưa đủ promote, controller quyết (worker không
tự promote X-02, ma trận giữ 421/461):

- Live form chưa exercised r112: placeholder trong form Thêm
  mới CommonLibrary (dot-2627) và cột `Mã phòng khám` Consult
  sau khi chọn khoa chưa thấy live desktop/mobile (driver chưa
  mở form/chọn khoa, không phải defect sản phẩm đã xác nhận);
  chờ web-checker vòng sau, 0 POST ghi + idle PASS.
- Phạm vi SIGNED-OFF 5 DEAD + 1 BLOCKED và tương đương
  Shell/layout 16 SHARED chờ parent xác nhận khi promote.
- Quét tĩnh còn field form text/number/textarea thiếu
  placeholder ở họ khác (Staff/Organize/Project…; `zt` loại
  trừ vì checkbox) — chưa đối chiếu từng ô với gốc trong slice
  này nên không khẳng định defect; hàng đợi audit họ tiếp theo
  trước khi promote toàn mục.
- `docs/x-coverage-denominators.md` đầu file còn 3 dòng tiêu
  đề trùng + đoạn "24 actionable đã đóng" lặp (union r112) —
  defect docs, parent/controller dọn khi union để tránh chồng
  slice; không ảnh hưởng số đếm 184/184.

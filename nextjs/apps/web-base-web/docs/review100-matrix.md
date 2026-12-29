# Ma trận review100 — web-base-web (Base Web) vs Web MVC gốc

- **Lập:** 2026-12-30, slice 1/6 dot-3343, từ V2.2 `2a59fdec6`.
- **Nguồn gốc:** `Newtouch.HIS.Base/Newtouch.HIS.Base.Web/Controllers` (20 controller concrete + `ControllerBase` trừu tượng hoá Details) + base dùng chung `NewtouchHIS.Framework.Web` (`BaseController`/`OrgControllerBase`/`LoginBaseController` trong `Newtouch.HIS.SSO`).
- **Đối chiếu Next:** `nextjs/apps/web-base-web/src/app` (route), BFF `src/app/api/base` + allowlist `src/lib/base-actions.ts` (HOSP.API `BaseController`, contract `<Controller>_<Action>`), caller UI trong `src`.
- **Tài liệu cũ:** `ROUTE-INVENTORY.md` (2026-12-11) giữ làm lịch sử; trạng thái SHELL/BLOCKED-NO-API trong đó đã lỗi thời sau dot-147 (BFF /api/base) và các vòng sau — ma trận này thay thế về trạng thái.

## Denominator (mẫu số)

Đếm lại từ source, không copy số cũ:

| Thành phần | Số |
|---|---:|
| Action tường minh ở 20 controller concrete (gồm 6 override Index/Form) | 82 |
| Kế thừa LoginBaseController (GetAuthCode, CheckLogin, OutLogin, GetUALoginAddres) | 4 |
| Kế thừa Index/Form/Details của 17 controller danh mục (51 ô − 6 override đã đếm) | 45 |
| **Tổng denominator** | **131** |

Kiểm chứng phụ: 21 file controller (20 concrete + ControllerBase), 51 file `.cshtml` (17 Index + 17 Form danh mục, Organize Details, Application Organizes, SysMedicineFormulation CorrelationUsage, Home Index/Default/About, Login Index, Organize Applications mồ côi không action, 7 Shared, 2 cấu hình view). View mồ côi `Organize/Applications.cshtml` không có action nên không vào denominator; route Next `/co-so/ung-dung` vẫn tồn tại.

**Denominator hiệu lực đề xuất (chưa ký):** 131 − 18 BLOCKED chết/hard-ban (16 Details không view + GetAuthCode captcha tắt + GetNewFieldUniqueValue cấm gọi) = **113**. Theo tiền lệ web-base-hosp (user ký bỏ 56 route chết + 21 blocked ngày 2026-12-25), việc loại 18 mục này khỏi mẫu số cần user ký; slice này không tự loại. `ClientsData/GetClientsDataJson` giữ trong mẫu số hiệu lực vì có thể mở bằng endpoint API mới.

## Trạng thái khởi đầu (bằng chứng code, chưa live-check vòng review100)

| Trạng thái | Số | Nghĩa ở vòng khởi đầu này |
|---|---:|---|
| PASS | 106 | Route/BFF tồn tại + caller UI thật + action trong allowlist/backend tương ứng, không dấu hiệu chặn trong code. Đây là PASS-code khởi đầu; vòng review100 phải live-check (đăng nhập, dữ liệu thật, ghi đảo ngược, desktop+mobile, session) mới giữ PASS. |
| PARTIAL | 5 | Có một phần (route/allowlist) nhưng thiếu caller UI hoặc lệch hành vi gốc, ghi rõ từng mục. |
| MISSING | 1 | Chưa có route/UI tương đương. |
| BLOCKED | 19 | Chết ở gốc, hard-ban, hoặc không có API (ghi rõ loại). |
| **Tổng** | **131** | PASS 106 + PARTIAL 5 + MISSING 1 + BLOCKED 19 = 131. Trên mẫu số hiệu lực đề xuất 113: PASS 106/113. |

## Ma trận từng mục (131)

| # | Controller/Action gốc | Route Next.js / BFF | Trạng thái | Ghi chú |
|---:|---|---|---|---|
| 1 | `Login/Index` | `/login` | PASS | Form đăng nhập; captcha tắt đúng gốc |
| 2 | `Login/CheckLogin` | BFF `POST /api/auth/login` | PASS | Kế thừa LoginBaseController; qua BaseAPI CheckPwd |
| 3 | `Login/GetAuthCode` | — | BLOCKED | HARD-BAN: captcha tắt (`Is_CheckChkCode=false`), gốc trả 404 |
| 4 | `Login/OutLogin` | BFF `POST /api/auth/logout` + nút Đăng xuất | PASS | Kế thừa LoginBaseController |
| 5 | `Login/UALogin` | middleware rewrite → BFF `GET /api/auth/sso-adopt` | PASS | Nhận phiên SSO Redis (dot-96, 11/11) |
| 6 | `Login/GetUALoginAddres` | — | MISSING | Kế thừa LoginBaseController; chưa có route/UI sinh địa chỉ UALogin chiều ra |
| 7 | `Login/ReturnSSOHome` | Đăng xuất → `/login` (link SSO ở form login) | PARTIAL | Chưa có nút về SSO sau đăng nhập như gốc; không xóa phiên SSO 5208 |
| 8 | `Home/Index` | `/` (Shell + tổng quan) | PASS | Guard chưa đăng nhập → `/login` |
| 9 | `Home/Default` | `/` (nội dung tổng quan + biểu đồ) | PASS | Gộp vào trang chủ, không iframe như gốc |
| 10 | `Home/About` | `/gioi-thieu` | PASS | Trang tĩnh |
| 11 | `Home/GetVisitNum` | BFF `GET /api/visit-num` → HOSP.API `Home_GetVisitNum` | PASS | Biểu đồ 12 tháng dữ liệu thật (dot-161) |
| 12 | `Home/GetNewFieldUniqueValue` | — | BLOCKED | HARD-BAN: ghi DB Sett sinh số chứng từ, cấm gọi probe |
| 13 | `ClientsData/GetClientsDataJson` | — | BLOCKED | BLOCKED-NO-API: không endpoint tương đương; BFF 503 chết đã gỡ dot-1999, caller UI = 0 |
| 14 | `ItemsData/Index` | `/tu-dien` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 15 | `ItemsData/Form` | `/tu-dien` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 16 | `ItemsData/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 17 | `ItemsData/GetSelectJson` | `/tu-dien` + BFF `POST/GET /api/base` (`ItemsData_GetSelectJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 18 | `ItemsData/GetGridJson` | `/tu-dien` + BFF `POST/GET /api/base` (`ItemsData_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 19 | `ItemsData/GetFormJson` | `/tu-dien` + BFF `POST/GET /api/base` (`ItemsData_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 20 | `ItemsData/SubmitForm` | `/tu-dien` + BFF `POST/GET /api/base` (`ItemsData_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 21 | `ItemsType/Index` | `/du-lieu-co-ban/sys-items` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 22 | `ItemsType/Form` | `/du-lieu-co-ban/sys-items` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 23 | `ItemsType/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 24 | `ItemsType/GetTreeSelectJson` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_GetTreeSelectJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 25 | `ItemsType/GetTreeJson` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_GetTreeJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 26 | `ItemsType/GetTreeGridJson` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_GetTreeGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 27 | `ItemsType/GetFormJson` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 28 | `ItemsType/SubmitForm` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 29 | `Organize/Index` | `/co-so` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 30 | `Organize/Form` | `/co-so` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 31 | `Organize/Details` | `/co-so/chi-tiet` | PASS | Controller duy nhất có view Details gốc |
| 32 | `Organize/GetGridJson` | `/co-so` | PARTIAL | Allowlist BFF có nhưng caller UI = 0; UI dùng `Organize_GetTreeGridJson` (biến thể HOSP) |
| 33 | `Organize/GetFormJson` | `/co-so` + BFF `POST/GET /api/base` (`Organize_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 34 | `Organize/SubmitForm` | `/co-so` + BFF `POST/GET /api/base` (`Organize_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 35 | `Organize/GetAuthOrganizeList` | `/co-so` | PARTIAL | Allowlist BFF có nhưng caller UI = 0; cây checkbox cơ sở theo ứng dụng chưa nối |
| 36 | `Application/Index` | `/ung-dung` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 37 | `Application/Form` | `/ung-dung` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 38 | `Application/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 39 | `Application/GetGridJson` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 40 | `Application/GetFormJson` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 41 | `Application/SubmitForm` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 42 | `Application/Organizes` | `/ung-dung` | PARTIAL | `/ung-dung/co-so` có nhưng là CRUD ứng dụng + cấp/thu mọi cơ sở, chưa phải cây chọn cơ sở gốc |
| 43 | `Application/UpdateAuthOrganizeList` | `/ung-dung` | PARTIAL | Allowlist BFF có nhưng caller UI = 0; chỉ có AuthAll/AuthCancel |
| 44 | `Application/AuthAllOrganize` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_AuthAllOrganize`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 45 | `Application/AuthCancelAllOrganize` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_AuthCancelAllOrganize`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 46 | `SysMedicineUnit/Index` | `/du-lieu-co-ban/don-vi-thuoc` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 47 | `SysMedicineUnit/Form` | `/du-lieu-co-ban/don-vi-thuoc` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 48 | `SysMedicineUnit/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 49 | `SysMedicineUnit/GetGridJson` | `/du-lieu-co-ban/don-vi-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUnit_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 50 | `SysMedicineUnit/GetFormJson` | `/du-lieu-co-ban/don-vi-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUnit_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 51 | `SysMedicineUnit/submitForm` | `/du-lieu-co-ban/don-vi-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUnit_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 52 | `SysMedicineFormulation/Index` | `/du-lieu-co-ban/dang-bao-che` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 53 | `SysMedicineFormulation/Form` | `/du-lieu-co-ban/dang-bao-che` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 54 | `SysMedicineFormulation/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 55 | `SysMedicineFormulation/GetGridJson` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 56 | `SysMedicineFormulation/GetFormJson` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 57 | `SysMedicineFormulation/submitForm` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 58 | `SysMedicineFormulation/CorrelationUsage` | `/du-lieu-co-ban/dang-bao-che` | PASS | Tab/panel liên hệ cách dùng trong trang dạng bào chế; route cũ `/du-lieu-co-ban/dang-bao-che/lien-he-cach-dung` redirect về tab |
| 59 | `SysMedicineFormulation/GetDosageTree` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_GetDosageTree`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 60 | `SysMedicineFormulation/submitUsage` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_SubmitUsage`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 61 | `SysMedicineUsage/Index` | `/du-lieu-co-ban/cach-dung-thuoc` | PASS | Override Index; trang danh sách BaseCrudClient |
| 62 | `SysMedicineUsage/Form` | `/du-lieu-co-ban/cach-dung-thuoc` (biểu mẫu thêm/sửa) | PASS | Override Form; modal form BaseCrudClient |
| 63 | `SysMedicineUsage/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 64 | `SysMedicineUsage/SubmitForm` | `/du-lieu-co-ban/cach-dung-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUsage_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 65 | `SysMedicineUsage/GetGridJson` | `/du-lieu-co-ban/cach-dung-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUsage_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 66 | `SysMedicineUsage/GetFormJson` | `/du-lieu-co-ban/cach-dung-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUsage_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 67 | `SysMedicineUsage/DeleteForm` | `/du-lieu-co-ban/cach-dung-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUsage_DeleteForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 68 | `SysMedicineClassification/Index` | `/du-lieu-co-ban/phan-loai-thuoc` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 69 | `SysMedicineClassification/Form` | `/du-lieu-co-ban/phan-loai-thuoc` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 70 | `SysMedicineClassification/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 71 | `SysMedicineClassification/GetListSelectJson` | `/du-lieu-co-ban/phan-loai-thuoc` + BFF `POST/GET /api/base` (`SysMedicineClassification_GetListSelectJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 72 | `SysMedicineClassification/GetGridJson` | `/du-lieu-co-ban/phan-loai-thuoc` + BFF `POST/GET /api/base` (`SysMedicineClassification_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 73 | `SysMedicineClassification/GetFormJson` | `/du-lieu-co-ban/phan-loai-thuoc` + BFF `POST/GET /api/base` (`SysMedicineClassification_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 74 | `SysMedicineClassification/submitForm` | `/du-lieu-co-ban/phan-loai-thuoc` + BFF `POST/GET /api/base` (`SysMedicineClassification_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 75 | `Duty/Index` | `/du-lieu-co-ban/vi-tri` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 76 | `Duty/Form` | `/du-lieu-co-ban/vi-tri` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 77 | `Duty/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 78 | `Duty/GetGridJson` | `/du-lieu-co-ban/vi-tri` + BFF `POST/GET /api/base` (`Duty_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 79 | `Duty/GetFormJson` | `/du-lieu-co-ban/vi-tri` + BFF `POST/GET /api/base` (`Duty_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 80 | `Duty/SubmitForm` | `/du-lieu-co-ban/vi-tri` + BFF `POST/GET /api/base` (`Duty_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 81 | `SysDiagnosis/Index` | `/du-lieu-co-ban/chan-doan` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 82 | `SysDiagnosis/Form` | `/du-lieu-co-ban/chan-doan` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 83 | `SysDiagnosis/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 84 | `SysDiagnosis/GetGridJson` | `/du-lieu-co-ban/chan-doan` + BFF `POST/GET /api/base` (`SysDiagnosis_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 85 | `SysDiagnosis/GetFormJson` | `/du-lieu-co-ban/chan-doan` + BFF `POST/GET /api/base` (`SysDiagnosis_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 86 | `SysDiagnosis/SubmitForm` | `/du-lieu-co-ban/chan-doan` + BFF `POST/GET /api/base` (`SysDiagnosis_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 87 | `SysNationality/Index` | `/du-lieu-co-ban/quoc-tich` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 88 | `SysNationality/Form` | `/du-lieu-co-ban/quoc-tich` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 89 | `SysNationality/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 90 | `SysNationality/GetGridJson` | `/du-lieu-co-ban/quoc-tich` + BFF `POST/GET /api/base` (`SysNationality_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 91 | `SysNationality/GetFormJson` | `/du-lieu-co-ban/quoc-tich` + BFF `POST/GET /api/base` (`SysNationality_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 92 | `SysNationality/SubmitForm` | `/du-lieu-co-ban/quoc-tich` + BFF `POST/GET /api/base` (`SysNationality_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 93 | `SysNation/Index` | `/du-lieu-co-ban/dan-toc` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 94 | `SysNation/Form` | `/du-lieu-co-ban/dan-toc` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 95 | `SysNation/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 96 | `SysNation/GetGridJson` | `/du-lieu-co-ban/dan-toc` + BFF `POST/GET /api/base` (`SysNation_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 97 | `SysNation/GetFormJson` | `/du-lieu-co-ban/dan-toc` + BFF `POST/GET /api/base` (`SysNation_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 98 | `SysNation/SubmitForm` | `/du-lieu-co-ban/dan-toc` + BFF `POST/GET /api/base` (`SysNation_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 99 | `SysMedicineStorageIOMode/Index` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 100 | `SysMedicineStorageIOMode/Form` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 101 | `SysMedicineStorageIOMode/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 102 | `SysMedicineStorageIOMode/GetGridJson` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` + BFF `POST/GET /api/base` (`SysMedicineStorageIOMode_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 103 | `SysMedicineStorageIOMode/GetFormJson` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` + BFF `POST/GET /api/base` (`SysMedicineStorageIOMode_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 104 | `SysMedicineStorageIOMode/submitForm` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` + BFF `POST/GET /api/base` (`SysMedicineStorageIOMode_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 105 | `SysTCMSyndrome/Index` | `/du-lieu-co-ban/chung-hau-dong-y` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 106 | `SysTCMSyndrome/Form` | `/du-lieu-co-ban/chung-hau-dong-y` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 107 | `SysTCMSyndrome/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 108 | `SysTCMSyndrome/GetGridJson` | `/du-lieu-co-ban/chung-hau-dong-y` + BFF `POST/GET /api/base` (`SysTCMSyndrome_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 109 | `SysTCMSyndrome/GetFormJson` | `/du-lieu-co-ban/chung-hau-dong-y` + BFF `POST/GET /api/base` (`SysTCMSyndrome_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 110 | `SysTCMSyndrome/SubmitForm` | `/du-lieu-co-ban/chung-hau-dong-y` + BFF `POST/GET /api/base` (`SysTCMSyndrome_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 111 | `SysGlobalConfig/Index` | `/cau-hinh-toan-cuc` | PASS | Kế thừa BaseController; trang danh sách BaseCrudClient |
| 112 | `SysGlobalConfig/Form` | `/cau-hinh-toan-cuc` (biểu mẫu thêm/sửa) | PASS | Kế thừa BaseController; modal form BaseCrudClient |
| 113 | `SysGlobalConfig/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 114 | `SysGlobalConfig/GetGridJson` | `/cau-hinh-toan-cuc` + BFF `POST/GET /api/base` (`SysGlobalConfig_GetGridJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 115 | `SysGlobalConfig/GetFormJson` | `/cau-hinh-toan-cuc` + BFF `POST/GET /api/base` (`SysGlobalConfig_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 116 | `SysGlobalConfig/SubmitForm` | `/cau-hinh-toan-cuc` + BFF `POST/GET /api/base` (`SysGlobalConfig_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 117 | `RehabChargeClassification/Index` | `/phuc-hoi/phan-loai-phi` | PASS | Override Index; trang danh sách BaseCrudClient |
| 118 | `RehabChargeClassification/Form` | `/phuc-hoi/phan-loai-phi` (biểu mẫu thêm/sửa) | PASS | Override Form; modal form BaseCrudClient |
| 119 | `RehabChargeClassification/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 120 | `RehabChargeClassification/SubmitForm` | `/phuc-hoi/phan-loai-phi` + BFF `POST/GET /api/base` (`RehabChargeClassification_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 121 | `RehabChargeClassification/GetRehabChargeClassificationList` | `/phuc-hoi/phan-loai-phi` + BFF `POST/GET /api/base` (`RehabChargeClassification_GetRehabChargeClassificationList`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 122 | `RehabChargeClassification/GetFormJson` | `/phuc-hoi/phan-loai-phi` + BFF `POST/GET /api/base` (`RehabChargeClassification_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 123 | `RehabChargeClassification/DeleteForm` | `/phuc-hoi/phan-loai-phi` + BFF `POST/GET /api/base` (`RehabChargeClassification_DeleteForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 124 | `RehabChargeItem/Index` | `/phuc-hoi/khoan-thu` | PASS | Override Index; trang danh sách BaseCrudClient |
| 125 | `RehabChargeItem/Form` | `/phuc-hoi/khoan-thu` (biểu mẫu thêm/sửa) | PASS | Override Form; modal form BaseCrudClient |
| 126 | `RehabChargeItem/Details` | — | BLOCKED | Chết ở gốc: kế thừa ControllerBase.Details nhưng không có view Details.cshtml |
| 127 | `RehabChargeItem/GetsfflBindSelect` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_GetsfflBindSelect`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 128 | `RehabChargeItem/SubmitForm` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_SubmitForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 129 | `RehabChargeItem/GetRehabChargeItemList` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_GetRehabChargeItemList`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 130 | `RehabChargeItem/GetFormJson` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_GetFormJson`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |
| 131 | `RehabChargeItem/DeleteForm` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_DeleteForm`) | PASS | Allowlist `src/lib/base-actions.ts` + caller UI thật |

## Việc còn lại theo trạng thái (đầu vào cho slice 2–6)

- **PARTIAL (5):** `Login/ReturnSSOHome` (nút về SSO sau đăng nhập), `Application/Organizes` + `Application/UpdateAuthOrganizeList` + `Organize/GetAuthOrganizeList` (cây checkbox chọn cơ sở cho ứng dụng — ba mục cùng một luồng, nối một lần đóng cả ba), `Organize/GetGridJson` (caller UI hoặc xác nhận biến thể cây thay thế rồi ghi quyết định).
- **MISSING (1):** `Login/GetUALoginAddres` — đánh giá nhu cầu chiều ra (SSO tile 5208 đang đảm nhiệm chiều vào) trước khi làm.
- **BLOCKED (19):** 16 Details chết ở gốc + 2 hard-ban chờ user ký loại khỏi mẫu số hiệu lực; `ClientsData/GetClientsDataJson` chờ quyết định thêm endpoint API hay bỏ (caller UI hiện = 0, dữ liệu đã có qua sys-items/co-so/menu).
- **Ngoài denominator (không đếm, review riêng):** route Next từ HOSP/BaseAPI không thuộc Base Web gốc — `/du-lieu-co-ban/khoa`, `khu-benh`, `nhom-thu-phi`, `chuc-vu` (trùng Duty), `ma-loi`, `phuong-thuc-tra-tien-mat`, `tinh-chat-benh-nhan` (ItemsData theo loại), `/danh-muc-thuoc`, `/danh-muc-thu-phi`, `/quan-tri/nguoi-dung`. Xoá Web MVC Base Web chỉ gate trên 131 mục trên, nhưng các route phụ này vẫn phải live-check trước demo.
- **Lưu ý comment lỗi thời trong code:** nhiều trang còn comment BLOCKED-NO-API/stub từ trước dot-147 (vd `src/app/tu-dien/page.tsx`, `src/app/co-so/page.tsx`, `src/lib/blocked.ts` mục master-data) trong khi CRUD thật đã nối — slice sau nên sửa comment để không đọc nhầm trạng thái.

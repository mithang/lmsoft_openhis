# Ma trận mirror controller Areas ↔ Controllers — web-base-hosp (X-31, dot-2527 vòng 76)

Base đối chiếu: V2.2 `0d3217c8f`. Phạm vi: project gốc
`Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web` — class controller trùng tên
xuất hiện cả dưới `Areas/<Area>/Controllers/` (namespace
`...HOSP.Web.Areas.<Area>.Controllers`, có `[Area("<Area>")]`) và dưới
`Controllers/` (namespace phẳng `Newtouch.HIS.Base.HOSP.Web.Controllers`,
không `[Area]`, thư mục con chỉ là tổ chức file). Cả hai phía cùng kế thừa
`ControllerBase : OrgControllerBase` nên action kế thừa (vd `Details`)
giống nhau hai phía và không tính vào chênh lệch dưới đây; chỉ đếm action
`public` khai báo trực tiếp trong từng class (không tính constructor).

Quy trình 6 bước: Planning (chốt định nghĩa cặp mirror + cách đếm) →
Review (senior tự duyệt: khóa bằng test parse code thật, không chép tay
số liệu) → Development (docs + lock test, chỉ file mới) → Testing
(FAIL-on-base → PASS targeted + eslint) → Review (đối chiếu residual) →
Publishing (commit trên branch dot, parent merge/push; worker không tự
promote mục X-31).

## Tổng số

- **12** cặp mirror; Areas khai **48** action, Controllers khai **40**
  action, hợp (union) **59** action phân biệt theo cặp, chung **29**,
  chỉ-Areas **19**, chỉ-Controllers **11**.
- 4 cặp trùng khít action set: `ItemsData`, `SysNation`, `SysNationality`,
  `SysTCMSyndrome` (nhưng xem mục thân hàm lệch bên dưới — trùng tên
  không đồng nghĩa trùng thân).
- Areas-only không có bản Controllers (9, ngoài X-31): `Application`,
  `Combination`, `GzybBaseInfo`, `ProductCrkfs`, `ProductType`,
  `ProductUnit`, `Registor`, `SysGlobalConfig`,
  `SysMedicineStorageIOMode`.

## Từng cặp

| Cặp (Area) | Areas | Controllers | Chỉ Areas | Chỉ Controllers |
| --- | ---: | ---: | --- | --- |
| Duty (Sys) | 3 | 2 | GetFormJson, SubmitForm | GetDutyList |
| ItemsData (Sys) | 4 | 4 | — | — |
| ItemsType (Sys) | 5 | 2 | GetFormJson, GetTreeSelectJson, SubmitForm | — |
| Organize (Sys) | 4 | 7 | GetGridJson | DeleteForm, GetChildTreeSelectJson, GetTreeGridJson, GetTreeSelectJson |
| SysDiagnosis (Settlement) | 4 | 8 | — | SurSubmitForm, Surgery, SurgeryFrom, SurgeryUpGetGridJson |
| SysMedicineClassification (PharmacyDrugStorage) | 4 | 2 | GetFormJson, submitForm | — |
| SysMedicineFormulation (PharmacyDrugStorage) | 6 | 2 | CorrelationUsage, GetDosageTree, GetFormJson, submitForm, submitUsage | GetListSelectJson |
| SysMedicineUnit (PharmacyDrugStorage) | 3 | 2 | GetFormJson, submitForm | GetListSelectJson |
| SysMedicineUsage (PharmacyDrugStorage) | 6 | 2 | DeleteForm, Form, GetFormJson, SubmitForm | — |
| SysNation (Sys) | 3 | 3 | — | — |
| SysNationality (Sys) | 3 | 3 | — | — |
| SysTCMSyndrome (Settlement) | 3 | 3 | — | — |

Action chung từng cặp (29): Duty `GetGridJson`; ItemsData `GetFormJson,
GetGridJson, GetSelectJson, SubmitForm`; ItemsType `GetTreeGridJson,
GetTreeJson`; Organize `GetAuthOrganizeList, GetFormJson, SubmitForm`;
SysDiagnosis `GetFormJson, GetGridJson, SubmitForm, SurgeryGetGridJson`;
SysMedicineClassification `GetGridJson, GetListSelectJson`;
SysMedicineFormulation `GetGridJson`; SysMedicineUnit `GetGridJson`;
SysMedicineUsage `GetGridJson, Index`; SysNation/SysNationality/
SysTCMSyndrome mỗi cặp `GetFormJson, GetGridJson, SubmitForm`.

Lưu ý chính tả gốc: ba action Areas viết thường chữ đầu — `submitForm`
(SysMedicineClassification, SysMedicineFormulation, SysMedicineUnit) và
`submitUsage` (SysMedicineFormulation). Routing MVC không phân biệt hoa
thường; phía API/allowlist đã chuẩn hóa thành `SubmitForm`/`SubmitUsage`.

## Route Next/API đã gộp đủ chưa

Khóa gộp là `<Controller>_<Action>` trong allowlist BFF
(`src/lib/base-actions.ts`, `BASE_READ_ACTIONS` + `BASE_WRITE_ACTIONS`)
và route `[HttpPost("<Controller>_<Action>")]` của HOSP.API
`BaseController` (các partial `BaseController.*.cs`). Đối chiếu hợp 59
action (không phân biệt hoa thường cho 4 action viết thường ở trên):

- **54/59** có đủ cả khóa allowlist lẫn route API — tức mọi action dữ
  liệu của cả hai phía đều đã gộp vào một khóa duy nhất, không phía nào
  bị bỏ sót: phía chỉ-Areas (19) và chỉ-Controllers (11) đều nằm trong
  hợp đã phủ, trừ các view action ở mục dưới.
- **5/59** không có khóa API, đều là view action (`return View();`,
  không trả dữ liệu) và đã có bề mặt Next tương ứng, nên không cần khóa:
  - `SysDiagnosis_Surgery`, `SysDiagnosis_SurgeryFrom` → trang
    `/du-lieu-co-ban/chan-doan` (khối phẫu thuật dùng
    `SysDiagnosis_SurgeryGetGridJson` / `SurgeryUpGetGridJson` /
    `SurSubmitForm`).
  - `SysMedicineFormulation_CorrelationUsage` → modal "Cách dùng liên
    quan" trên `/du-lieu-co-ban/dang-bao-che` (dữ liệu qua
    `SysMedicineFormulation_GetDosageTree` + `SubmitUsage`).
  - `SysMedicineUsage_Index`, `SysMedicineUsage_Form` → trang
    `/du-lieu-co-ban/cach-dung-thuoc` (form là modal của trang, dữ liệu
    qua `GetGridJson`/`GetFormJson`/`SubmitForm`/`DeleteForm`).

## Thân hàm lệch ở action chung (residual)

Trong 29 action chung, so thân hàm sau khi bỏ comment/whitespace:
**16 giống hệt, 13 lệch thân** — gộp theo tên không tự chứng minh gộp
đúng ngữ nghĩa cho 13 action này; từng action vẫn là mục ma trận riêng
đã/đang review ở các vòng khác, dot này chỉ khóa danh sách để không
lệch âm thầm:

- Lệch thân (13): `ItemsData_GetGridJson`, `ItemsData_GetSelectJson`,
  `ItemsData_SubmitForm`, `ItemsType_GetTreeJson`,
  `Organize_GetAuthOrganizeList`, `Organize_SubmitForm`,
  `SysDiagnosis_GetGridJson`, `SysDiagnosis_SubmitForm`,
  `SysDiagnosis_SurgeryGetGridJson`, `SysMedicineFormulation_GetGridJson`,
  `SysMedicineUnit_GetGridJson`, `SysTCMSyndrome_GetGridJson`,
  `SysTCMSyndrome_SubmitForm`. Mẫu lệch điển hình: phía Controllers
  thêm tham số lọc `OrganizeId`/`organizeId` (ItemsData, SysDiagnosis,
  SysTCMSyndrome) hoặc khác hẳn chữ ký (`Organize_GetAuthOrganizeList`:
  Areas `appid` vs Controllers `keyValue, authType = "module"` — API đã
  ghi nhận cả hai biến thể trong comment của route tương ứng).
- Giống hệt (16): `Duty_GetGridJson`, `ItemsData_GetFormJson`,
  `ItemsType_GetTreeGridJson`, `Organize_GetFormJson`,
  `SysDiagnosis_GetFormJson`, `SysMedicineClassification_GetGridJson`,
  `SysMedicineClassification_GetListSelectJson`,
  `SysMedicineUsage_GetGridJson`, `SysMedicineUsage_Index`,
  `SysNation_GetFormJson`, `SysNation_GetGridJson`,
  `SysNation_SubmitForm`, `SysNationality_GetFormJson`,
  `SysNationality_GetGridJson`, `SysNationality_SubmitForm`,
  `SysTCMSyndrome_GetFormJson`.

Residual còn lại cho parent/vòng sau: (1) ngữ nghĩa gộp của 13 action
lệch thân chỉ được khóa danh sách tại đây, chưa re-prove live trong dot
này (cấm login/DB); (2) khi xóa Web MVC của portal, cả hai phía mirror
phải xóa cùng lúc — xóa một phía trước sẽ làm mất các action chỉ-phía-đó
(19 + 11) khỏi nguồn đối chiếu. Test khóa:
`tests/unit/dot2527-basehosp-mirror-controllers-review76.test.ts` parse
code C# + allowlist + route API thật và so với bảng trên; code đổi mà
không cập nhật docs+test cùng lúc thì FAIL có chủ đích.

## Đã xử lý residual (dot-2530 vòng 77 slice 3)

Hai lệch thân tự sửa được đã sửa phía Next/BFF khớp bản gộp, không
đụng nhóm 56 dead-route/Details-superset/blocked:

- `SysDiagnosis_GetGridJson` (+ `GetFormJson` cùng controller): API
  đã gộp hai nhánh Areas dùng chung/Controllers theo tổ chức thành
  ScopeOrg/Org phiên, nhưng BFF chưa có validator đọc — nay
  `src/lib/sys-diagnosis-read.ts` ép fail-closed keyword alias
  nhất quán, page/rows đúng khoảng, khóa form nguyên dương, chỉ
  giữ tham số gốc (+ `orgScope` BFF cấp); `organizeId` client gửi
  bị bỏ, không chọn được tổ chức khác phiên.
- `Organize_SubmitForm`: Areas chuẩn hóa `ParentId = "&nbsp;"`
  (placeholder cây chọn cấp trên) thành null (tổ chức cấp cao
  nhất), bản gộp theo Controllers bắt buộc cấp trên — BFF nay
  chặn placeholder `&nbsp;` như chưa chọn cấp trên thay vì ghi
  `ParentId` rác lên `Sys_Organize`.

Test khóa:
`tests/unit/dot2530-basehosp-mirror-fix-review77.test.ts`
(FAIL-on-base → PASS targeted). Residual còn lại: 11 action lệch
thân còn lại trong danh sách 13 (ItemsData ×3, ItemsType
GetTreeJson, Organize GetAuthOrganizeList, SysDiagnosis
SubmitForm/SurgeryGetGridJson, SysMedicineFormulation/Unit
GetGridJson, SysTCMSyndrome ×2) — phần lớn đã có validator/API
gộp từ các vòng trước (vd Organize_GetAuthOrganizeList dot-2512,
ItemsData tsypbz/AllowEdit ở API + dot-2470, SysTCMSyndrome đọc
dot-2502) nhưng chưa re-prove live trong dot này; việc xóa cả hai
phía mirror cùng lúc khi xóa Web MVC vẫn giữ nguyên.

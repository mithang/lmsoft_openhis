# Ma trận validation + audit web-base-hosp (dot-2547 review83 X-22/X-23)

Audit tĩnh toàn portal lịch sử tại base `090dc0349` (286 file ts/tsx trong
`src/`: 107 lib, 152 app, 26 components + middleware), khóa bằng
`tests/unit/dot2547-basehosp-review83-validation-audit-lock.test.ts`
(đếm thật trong test, không copy số tay). Đây là audit tĩnh + khóa
test; X-22/X-23 vẫn **PARTIAL** trong ma trận review-100 vì chưa
đối chiếu rule gốc từng field và chưa verify live ghi đảo ngược
từng entity (web-checker/parent, không login/ghi trong slice này).

Chuẩn đối chiếu (Planning, app HIS/EMR SaaS tương tự): validation
hai lớp — UI chặn sớm tại form (required đánh dấu `*`, lỗi tiếng
Việt tại chỗ) và BFF ép lại phía server fail-closed vì gọi thẳng
API bỏ qua UI được; audit do server đóng từ identity phiên, client
không khai được, cột audit chỉ hiển thị không vào form/payload.
Senior tự approve hướng này: giữ nguyên nhãn/thứ tự cột/flow gốc,
chỉ vá lỗ hổng sanitize, không đổi nghiệp vụ.

## dot-2637 review113 — union strict 100/100 + audit promote X-22/X-23

Hiện hành (union review112 dot-2633 +8 / dot-2634 +10 /
dot-2635 +7 trên nền 75/100, base V2.2 `ddad06821`):
validator nối dispatch **100/100** action ghi, strict
allowlist cắt audit/identity/top-level thừa **strict
100/100**, SubmitForm 48/48, DeleteForm 14/14, 0 action
chưa có bằng chứng strict; 128 export `validate*`, 43 file
`src/lib/*submit*.ts`, 18 lock test `*validation-audit*`
(khóa `dot2626` denominators + `dot2637` promote-audit).
Cột audit hiển thị 41/68 đủ 4 cột, 8/68 một phần đúng gốc,
19/68 không cột trực tiếp (triage 31/31 dot-2632),
`auditShape` 39 schema. Các số 71/100, 29 action, 180 cột,
37/6/25 ở mục dot-2547 dưới đây là lịch sử tại base cũ,
không phải hiện hành.

Audit FK/rule dot-2637 (targeted invalid-only, không DB
ghi/login): `Module_SubmitForm` ParentId tự trỏ chính nó
là họ tree duy nhất chưa chặn self-parent (tier1/backend
`SysModuleDmnService.SubmitForm` đều không kiểm) — đã vá
`selfParentField` trong `core-submit-strict`, cha hợp
lệ/rỗng/tạo mới qua strict+tier1, khóa FAIL-on-base.
Residual giữ PARTIAL: FK tồn tại thật từng selector
`optionsAction`/`dictCode` + rule từng field đối chiếu
`.cshtml` + probe invalid-only live desktop/mobile + ghi
live đảo ngược từng entity (hoặc parent chấp nhận bằng
chứng targeted+invalid) chưa đo trong slice này; worker
không tự promote X-22/X-23.

## dot-2647 review116 — FK tự-làm-cha họ tree SubmitForm (X-22/X-23)

Audit FK/rule từng field họ SubmitForm trên nền strict 100/100
(base V2.2 `2218824a6`): dot-2637 đã vá `Module_SubmitForm`
ParentId tự-trỏ ở strict; audit lại toàn bộ họ tree thấy
`Organize_SubmitForm`/`Department_SubmitForm` tier1
(`organize-submit`/`department-submit`) chỉ đọc khóa sửa đúng
hoa/thường `keyValue`/`id`, trong khi strict giữ spelling một
alias và API `Key(r)` không phân biệt hoa/thường — payload
`KEYVALUE`/`ID` + `ParentId` = chính bản ghi qua cả strict lẫn
tier1 (tier1 coi là tạo mới, đủ required là qua), chỉ backend
HOSP.API chặn ("Chọn cơ sở/khoa cấp trên sai"). Vá trong
`src/lib/core-submit-strict.ts` + `catalog-submit-strict.ts`
(không `base-bff.ts`): `selfParentField` cho mọi họ tree
core/catalog — Organize/Department/ItemsData/AntibioticType
(`parentId`)/ChargeCategory + ItemsType/
SysChargeClassification (ParentId chuỗi số `07` vẫn là chính
khóa 7) — cùng ProductType `*-audit-submit` đã có từ trước.
Cha hợp lệ/rỗng (về gốc)/tạo mới qua nguyên dạng. Khóa bằng
`tests/unit/dot2647-basehosp-review116-x22x23-fk-selfparent.test.ts`
(FAIL trên base 5/6, PASS sau vá; targeted invalid-only, không
login/DB ghi).

Residual giữ PARTIAL: FK tồn tại thật từng selector
`optionsAction`/`dictCode` (cha/khoa/loại có tồn tại, vòng cây
sâu hơn tự-làm-cha — cha là cấp dưới của chính nó) vẫn do
backend/DB kiểm, BFF không tra DB; rule từng field đối chiếu
`.cshtml` + probe invalid-only live desktop/mobile + ghi live
đảo ngược từng entity (hoặc parent chấp nhận bằng chứng
targeted+invalid) chưa đo trong slice này; worker không tự
promote X-22/X-23.

## dot-2650 review117 — FK tự-làm-cha khác hoa/thường + FK số không thể tồn tại (X-22/X-23)

Audit FK/rule residual sau strict 100/100 + dot-2647
(base V2.2 `d6356525c`): strict core/catalog +
ProductType `*-audit-submit` (họ tree ngoài core/catalog)
so ParentId tự-làm-cha đúng hoa/thường, tier1/backend C#
cũng vậy — ParentId `ORG1` với khóa sửa `org1` qua mọi
lớp, trong khi SQL collation CI coi là cùng bản ghi
(tiền lệ Project `sjkmdm` dot-2505, DeleteMl SQL thấy
con là chính nó). Vá so không phân biệt hoa/thường ở
`core-submit-strict`/`catalog-submit-strict`/
`product-type-audit-submit` (dispatch chạy trước tier1,
không `base-bff.ts`). Đồng thời FK số không thể tồn tại
fail-closed ngay strict (invalid-only, không tra DB):
ChargeCategory ParentId âm (dlId nguyên dương, kind int
trước đây nhận số âm) và SysChargeClassification
ParentId `-5`/`abc`/`5.5`/vượt int32 (flId nguyên
dương, kind text) — trước đây chỉ tier1 phía sau chặn.
Cha hợp lệ kể cả khác hoa/thường với bản ghi khác,
rỗng/`0` về gốc, tạo mới giữ nguyên. Khóa bằng
`tests/unit/dot2650-basehosp-review117-x22x23-fk-alias.test.ts`
(FAIL trên base 5/6, PASS sau vá; targeted invalid-only,
không login/DB ghi).

Residual giữ PARTIAL: FK tồn tại thật từng selector
`optionsAction`/`dictCode` (cha/khoa/loại có tồn tại,
vòng cây sâu hơn tự-làm-cha) vẫn do backend/DB kiểm,
BFF không tra DB; rule từng field đối chiếu `.cshtml`
+ probe invalid-only live desktop/mobile + ghi live đảo
ngược từng entity (hoặc parent chấp nhận bằng chứng
targeted+invalid) chưa đo trong slice này; worker không
tự promote X-22/X-23.

## dot-2653 review118 — FK/rule không thể hợp lệ họ strict còn lại (X-22/X-23)

Audit tiếp nối dot-2647/2650 (base V2.2 `c42a4d28b`):
ba lỗ fail-closed ở tầng strict, trước đây chỉ tier1 phía
sau chặn. Core kind `posInt` (hệ số chuyển đổi thuốc
`zycls`/`mzcls`/`bzs`, tier1 posInt required) dùng chung
nhánh int không kiểm `> 0` nên 0/âm qua strict. Core kind
`idText` (`kssId` FK kháng sinh, tier1 Id nguyên dương
int32) nhận mọi chuỗi nên `-5`/`abc`/`5.5`/`0`/vượt int32
qua strict, trong khi alias `07` cạnh `7` lại bị chặn mơ
hồ dù cùng một FK. Catalog `zxcs`/`zxzq` tần suất y lệnh
(tier1 nonNegInt required) khai kind int nên số âm qua
strict. Vá tối thiểu trong `core-submit-strict` (posInt
`> 0`, idText chuỗi phải nguyên dương int32 và chuẩn hóa
`07` -> `7`) + `catalog-submit-strict` (kind `nonNegInt`
cho `zxcs`/`zxzq`), không đổi flow/nhãn/nghiệp vụ, không
`base-bff.ts`. Giá trị hợp lệ giữ nguyên: posInt dương,
`kssId` rỗng explicit xóa liên kết/nguyên dương,
`zxcs`/`zxzq` 0/dương. Khóa bằng
`tests/unit/dot2653-basehosp-review118-x22x23-fk-rule.test.ts`
(FAIL trên base 4/4, PASS sau vá; targeted invalid-only,
không login/DB ghi).

Residual giữ PARTIAL: FK tồn tại thật từng selector, vòng
cây sâu hơn tự-làm-cha, required/độ dài từng field và ghi
live đảo ngược từng entity vẫn do tier1/backend/DB +
web-checker/parent; worker không tự promote X-22/X-23,
ma trận giữ 423/461, nhóm 3/4 chờ user ký.

## dot-2656 review119 — alias/whitespace/coercion strict (X-22/X-23)

Audit tiếp nối dot-2647/2650/2653 (base V2.2 `fe914b8a5`):
alias khóa padded/fullwidth/zero-width (` keyValue`,
`ｋeyValue`, `key\u200bValue`, ` zt`, `ParentId `,
` CreatorCode`) không khớp `matchingKeys` (chỉ lower-case)
nên bị cắt lặng lẽ khi core/catalog strict rebuild payload
allowlist — sửa thành tạo mới, zt/px/parent/FK ý định mất,
audit/identity alias biến mất; tier1 phía sau chỉ thấy
payload đã cắt. Khóa sửa chuỗi + ParentId text nhận
whitespace nội bộ/phẩy/control/zero-width và placeholder
`&nbsp;` (chỉ Organize tier1 chặn nbsp) thành FK/identity
rác. `boolcode` Gender/LanguageType nhận mọi chuỗi
(`yes`/`2`, Gender cả `en`) và code enum nhận số thập
phân/mũ (`0.5`, `1e21` -> `1e+21`) ép chuỗi lặng lẽ.
Vá tối thiểu trong `core-submit-strict` +
`catalog-submit-strict`: khóa mà dạng gấp (NFKC + bỏ
zero-width + trim + lower) trùng tên đã biết (khóa sửa/
entity/field/id/top-field/audit/identity/logOn) nhưng
không phải alias hoa/thường thật thì chặn; khóa/parent
chuỗi whitespace/phẩy/control/zero-width/`&nbsp;`/>256
chặn (tiền lệ relation dot-2601); Gender chỉ
true/false, LanguageType thêm `en` (kind `langcode`
riêng), code số phải safe-integer. Không đổi
flow/nhãn/nghiệp vụ, không `base-bff.ts`. Giá trị hợp lệ
giữ nguyên: alias hoa/thường thật, audit đúng tên cắt như
cũ, khóa/parent mã sạch, parent rỗng = gốc, code
số nguyên/chuỗi. Khóa bằng
`tests/unit/dot2656-basehosp-review119-x22x23-alias-coercion.test.ts`
(FAIL trên base 5/5, PASS sau vá; targeted invalid-only,
không login/DB ghi).

Residual giữ PARTIAL: FK tồn tại thật từng selector, vòng
cây sâu hơn tự-làm-cha, required/độ dài từng field, alias
khóa lạ không trùng tên đã biết vẫn cắt như cũ, họ
pharmacy/relation/audit-submit riêng chưa áp guard alias
padded (pharmacy đã chặn field lạ; relation khóa padded
đơn độc fail-closed thiếu khóa), ghi live đảo ngược từng
entity vẫn do tier1/backend/DB + web-checker/parent;
worker không tự promote X-22/X-23, nhóm 3/4 chờ user ký.

## dot-2659 review120 — alias gấp họ audit/relation còn lại (X-22/X-23)

Audit tiếp nối dot-2647/2650/2653/2656 (base V2.2
`c63060b3e`, ma trận 423/461): residual dot-2656 nêu họ
pharmacy/relation/audit-submit riêng chưa áp guard alias
padded. Pharmacy đã chặn field lạ (alias padded cũng lạ)
nên fail-closed sẵn; còn lại 8 họ `*-audit-submit`
(Duty/Ward/SysGlobalConfig/PharmacyWindow/ProductCrkfs/
ProductType/ProductUnit/SysChargeItem) +
`relation-delete-export-strict` +
`relation-project-strict`: `matchingKeys` chỉ lower-case
nên alias khóa/field/zt/parent/audit padded/fullwidth/
zero-width (` keyValue`, `ｋeyValue`, ` zt`,
` CreatorCode`) bị cắt lặng lẽ khi rebuild allowlist —
sửa thành tạo mới, zt/parent/FK ý định mất, audit alias
biến mất, alias padded cạnh khóa thật lệch giá trị mơ hồ
đích xóa/gán; tier1 phía sau chỉ thấy payload đã cắt.
Khóa sửa chuỗi họ audit + parent ProductType nhận
whitespace nội bộ/phẩy/control/zero-width/`&nbsp;`;
mã liên kết relation số thập phân/mũ/âm/không hữu hạn
ép chuỗi và mã chuỗi whitespace/zero-width thành FK
không thể tồn tại. Vá: helper dùng chung mới
`src/lib/alias-guard.ts` (`hasFoldedAliasKey` NFKC + bỏ
zero-width + trim + lower trùng tên đã biết/audit-identity
mà không phải alias hoa/thường thật thì chặn;
`isBadKeyText` như core/catalog dot-2656) nối vào 10 họ
trên, không `base-bff.ts`, không chạm
User_SubmitPersonalPassword (A346/X-26 chờ user), không
đổi flow/nhãn/nghiệp vụ. Giá trị hợp lệ giữ nguyên:
alias hoa/thường thật, audit đúng tên cắt như cũ, khóa/
parent/mã sạch, list số nguyên dương. Khóa bằng
`tests/unit/dot2659-basehosp-review120-x22x23-alias-families.test.ts`
(FAIL trên base 6/6, PASS sau vá; targeted invalid-only,
không login/DB ghi).

Residual giữ PARTIAL: FK tồn tại thật từng selector, vòng
cây sâu hơn tự-làm-cha, required/độ dài từng field, alias
khóa lạ không trùng tên đã biết vẫn cắt như cũ ở họ
audit/relation (pharmacy chặn field lạ), họ tier1 riêng
ngoài strict chưa rà alias gấp từng file, ghi live đảo
ngược từng entity vẫn do tier1/backend/DB +
web-checker/parent; worker không tự promote X-22/X-23,
ma trận giữ 423/461, nhóm 3/4 chờ user ký.

## dot-2662 review121 — alias gấp họ validator riêng ngoài strict (X-22/X-23)

Audit tiếp nối dot-2656/2659 (base V2.2 `5be2f48c8`, ma trận
423/461, strict 100/100): residual dot-2659 nêu họ tier1 riêng
ngoài strict chưa rà alias gấp từng file. Họ ghi có validator
riêng, không strict tier phía trước và chưa guard: Report-
Management 5 + Consult 2 + AuthOrganize 6 + DeleteForm 11 +
DeptUser 3 = 27 action. `matchingKeys` chỉ lower-case nên
alias padded/fullwidth/zero-width bị prune/rebuild cắt lặng
(ReportManagement top-level lọt nguyên, backend P bỏ qua):
` orgList` cạnh `orgList=[]` thành xóa sạch ủy quyền
ModuleButton, ` Type`=update mất thành Insert trùng báo cáo,
alias khóa/đích/`uploadYB`/`ReportStatus` padded cạnh giá trị
thật lệch mơ hồ đích xóa/khóa tài khoản/cờ BHYT/dừng báo cáo,
` CreatorCode` biến mất. Mã FK (ksCode/gh/org Id/khóa xóa/
Hospital-System-ReportCode) nhận phẩy/control/zero-width/
`&nbsp;` thành FK không thể tồn tại. Vá nối `alias-guard.ts`
(dot-2659) vào 5 file trên, không `base-bff.ts`, không đổi
flow/nhãn/nghiệp vụ; hợp lệ giữ nguyên (alias hoa/thường thật,
audit đúng tên cắt như cũ, `orgList=[]` tường minh,
HospitalCode `*`). Khóa bằng
`tests/unit/dot2662-basehosp-review121-x22x23-alias-own-validators.test.ts`
(FAIL trên base 4/4, PASS sau vá; targeted invalid-only, không
login/DB ghi).

Residual giữ PARTIAL: FK tồn tại thật từng selector, vòng cây
sâu hơn tự-làm-cha, required/độ dài từng field, alias khóa lạ
không trùng tên đã biết vẫn cắt như cũ, họ tier1 sau strict
tier (core/catalog/audit/relation/pharmacy đã guard phía
trước) chưa rà alias gấp độc lập từng file, ghi live đảo ngược
từng entity vẫn do tier1/backend/DB + web-checker/parent;
worker không tự promote X-22/X-23, ma trận giữ 423/461, nhóm
3/4 chờ user ký.

## dot-2665 review122 — FK selector strict còn sót (X-22/X-23)

Audit tiếp nối dot-2656/2659/2662 (base V2.2 `7c556ba37`,
ma trận 423/461, strict 100/100): dot-2656 chỉ chặn khóa
sửa + ParentId whitespace/phẩy/control/zero-width/
`&nbsp;` ở core/catalog strict, dot-2662 đóng alias họ
validator riêng. FK selector còn lại vẫn kind text/code:
khoa của nhân viên, menu của nút, loại của mục từ điển,
nhóm/phân loại/tần suất/cách dùng thuốc, khoa dược +
nhóm mở thuốc, khoa tương ứng, nhóm báo cáo thu phí,
nhóm/khoa thực hiện hạng mục, quyền liên hệ, phân loại/
hạng mục phục hồi (core) và khu/phòng/khoa giường bệnh +
quan hệ phân loại phí (catalog) nhận `KS 01`/`KS,01`/
zero-width/`&nbsp;` qua strict và tier1 (không kiểm dạng
mã) thành FK không thể tồn tại. Top-level danh sách FK
cũng vậy: permissionIds/dutyList phần tử trắng nội bộ/
zero-width và số thập phân/mũ (1.5/1e21, csv chỉ kiểm
Number.isFinite) ép chuỗi, p/yfbmList phần tử chứa
phẩy/trắng/zero-width, ypCode top trắng nội bộ. Vá kind
`fk` mới trong `core-submit-strict` + `catalog-submit-
strict` (mã sạch/rỗng explicit giữ nguyên, chỉ chuỗi như
text gốc, không ép số) + guard phần tử csv/codeList, không
`base-bff.ts`, không đổi flow/nhãn/nghiệp vụ; hợp lệ giữ
nguyên (permissionIds='' xóa quyền chủ đích, csv số
nguyên, codeList mã sạch). Khóa bằng
`tests/unit/dot2665-basehosp-review122-x22x23-fk-selector.test.ts`
(FAIL trên base 4/4, PASS sau vá; targeted invalid-only,
không login/DB ghi).

Residual giữ PARTIAL: FK tồn tại thật từng selector, vòng
cây sâu hơn tự-làm-cha, required/độ dài từng field, mã
own-code/enum text còn lại (cwlx/cwdj/zdlx/fjCode...) và
alias khóa lạ không trùng tên đã biết vẫn cắt như cũ, ghi
live đảo ngược từng entity vẫn do tier1/backend/DB +
web-checker/parent; worker không tự promote X-22/X-23,
ma trận giữ 423/461, nhóm 3/4 chờ user ký.

## dot-2668 review123 — FK/alias họ pharmacy-write (X-22/X-23)

Audit tiếp nối dot-2659/2662/2665 (base V2.2 `f15d16d27`,
ma trận 423/461, strict 100/100): họ `pharmacy-write-strict`
(7 action ghi thuốc/ủy quyền dot-2635) chưa áp guard alias
gấp/FK mã sạch. `matchingKeys` chỉ lower-case nên alias
padded/fullwidth/zero-width bị cắt lặng lẽ khi rewrite ở 4
action không `hasUnknown` (SubmitUsage/Empowerment/
SubmitKssForm/ChargeCategory_UpdateZt): ` yfCode` cạnh
`yfCode=''` thành xóa sạch liên kết cách dùng, ` p` lệch
khoa dược ủy quyền, entity ` Id` lệch thành tạo mới kháng
sinh, ` zt` lệch trạng thái nhóm thu phí, ` CreatorCode`
biến mất; tier1 phía sau chỉ thấy payload đã cắt. FK/chuỗi
khóa jxCode/yfCode/ypCode/p/gh/AuthorityList/Id xóa loại
kháng sinh nhận whitespace nội bộ/phẩy/zero-width/`&nbsp;`
thành FK không thể tồn tại, trùng mã khác hoa/thường trong
p/yfCode qua dù SQL collation CI coi là một. Vá trong
`pharmacy-write-strict` bằng `alias-guard` (cả 7 action +
entity KssForm) + `isBadKeyText` cho FK + chặn trùng CI
(AuthorityList gộp trùng CI như trùng đúng tên cũ), không
`base-bff.ts`, không đổi flow/nhãn/nghiệp vụ; hợp lệ giữ
nguyên (yfCode=''/AuthorityList='' xóa hết chủ đích, alias
hoa/thường thật, mã sạch). Khóa bằng
`tests/unit/dot2668-basehosp-review123-x22x23-pharmacy-fk-alias.test.ts`
(FAIL trên base 4/5, PASS sau vá; targeted invalid-only,
không login/DB ghi).

Residual giữ PARTIAL: FK tồn tại thật từng selector, alias
khóa lạ không trùng tên đã biết vẫn cắt như cũ ở họ không
`hasUnknown`, ghi live đảo ngược từng entity vẫn do
tier1/backend/DB + web-checker/parent; worker không tự
promote X-22/X-23, ma trận giữ 423/461, nhóm 3/4 chờ user ký.

## dot-2675 review124 — own-code FK + trùng CI danh sách (X-22/X-23)

Audit tiếp nối dot-2665/2668 (base V2.2 `4aac32556`, ma trận
423/461, strict 100/100): mã gốc của chính bản ghi (own-code)
ở core/catalog strict còn kind text nên nhận whitespace nội
bộ/phẩy/zero-width/`&nbsp;` — core Code (tổ chức/khoa/vai
trò/nút/mục từ điển/phục hồi)/gh/Account/RegCode/ypCode
entity/gysCode/yfbmCode/dlCode/sfxmCode/qxCode + mã quốc
gia/vùng, catalog yfCode/jxCode/ypdwCode/ypflCode/crkfsCode/
mzCode/gjCode/zhCode/zdCode/icd10/ssm/bfCode/cwCode/Code/
flCode/dlCode/yzpcCode — trong khi FK selector trỏ tới chính
các mã đó đã bị `isBadKeyText` chặn dot-2665/2668, tạo được
bản ghi không selector nào tham chiếu nổi; tier1 không kiểm
dạng mã. Danh sách FK còn trùng khác hoa/thường:
permissionIds/dutyList (core csv) + wardList/dutyList/zsCode
(relation) dedupe đúng tên nên `ABC,abc` qua hai phần tử dù
SQL collation CI coi là một FK; p/yfbmList (core codeList)
trùng đúng tên chặn nhưng trùng CI qua, lệch pharmacy p
dot-2668. Vá: own-code chuyển kind `fk` sẵn có trong
`core-submit-strict` + `catalog-submit-strict` (chuỗi sạch,
rỗng explicit giữ tier1 quyết required, không ép số), csv/
relation dedupe CI giữ phần tử đầu, codeList trùng CI chặn
như trùng đúng tên, không `base-bff.ts`, không đổi
flow/nhãn/nghiệp vụ; hợp lệ giữ nguyên (tên có khoảng
trắng, mã sạch, permissionIds rỗng xóa quyền chủ đích).
Khóa bằng
`tests/unit/dot2675-basehosp-review124-x22x23-owncode-fk-dup.test.ts`
(FAIL trên base 4/4, PASS sau vá; targeted invalid-only,
không login/DB ghi).

Residual giữ PARTIAL: FK tồn tại thật từng selector, mã
enum/own-code họ audit-submit/tier1 riêng (cwlx/cwdj/zdlx/
Type/py...) và alias khóa lạ không trùng tên đã biết vẫn
cắt như cũ, ghi live đảo ngược từng entity vẫn do
tier1/backend/DB + web-checker/parent; worker không tự
promote X-22/X-23, ma trận giữ 423/461, nhóm 3/4 chờ user ký.

## X-22 — Validation nghiệp vụ từng form

| Hạng mục | Đếm thật tại base |
| --- | ---: |
| Export `validate*` trong `src/` | 103 (59 file; 101 ở `src/lib/`, 2 ở `src/app/`) |
| File `src/lib/*submit*` | 28 |
| Validator không có caller | 0 (mọi validator được gọi từ `base-bff`/route/client hoặc chính file) |
| `required: true` ở `src/app` + `src/components` | 283 (236 + 47) |
| File có `FLAG_VALUES` (zt 1/0/true/false/on/off/bool) | 37 |
| `safeParse` zod (route riêng + base-api + sys-dictionary + sso-adopt) | 8 file |
| Allowlist BFF đọc / ghi (`base-actions.ts`) | 171 / 100 action |
| Action ghi được nêu tên trong dispatch `base-bff.ts` | 71/100 (29 còn lại: DeleteForm/Auth/Report/Consult… đi đường generic/route riêng — residual đối chiếu từng action) |

Họ validator theo file (số export): common-library-submit 10;
project-submit 4; sys-medicine-authority-submit 4;
antibiotic-type-submit/department-submit/rehab-charge-classification/
rehab-charge-item/rehab-charge-item-comparison/staff-submit/
sys-charge-item/sys-medicine-usage 3 mỗi file; dosage-tree/
items-data-submit/module-submit/open-medicine/personal-password/
pharmacy-department/pharmacy-window/sys-diagnosis-submit/
sys-dl-category-submit/sys-medicine-formulation/sys-medicine-unit/
sys-nation-nationality/user-submit 2 mỗi file; còn lại 1 mỗi file
(application/charge-category-read/combination-read/duty/gzyb/
items-type/medicine-supplier/organize/organize-auth-read/
product-crkfs/product-type/product-unit/registor/role/
staff-export/sys-charge-category-type-relation/
sys-charge-classification/sys-diagnosis-read/sys-global-config/
sys-medicine-classification(+read)/sys-medicine-electronic-
prescription/sys-medicine-storage-io-mode(+read)/sys-surgery-read/
sys-tcm-syndrome-submit(+read)/sys-ward-bed-submit(+read)/
sys-ward-room-submit/user-selector/visit-num/ward-submit +
consult.validateZssl + module-button).

Mẫu fail-closed đã khóa bằng test (Duty): tạo mới thiếu Tên/Mã bị
chặn lỗi tiếng Việt, `zt` lạ bị chặn thay vì lặng thành `"0"`, sửa
vắng mặt giữ overlay entity cũ, explicit rỗng bị chặn. Họ validator
chung quy ước: tạo mới ép required của form gốc, sửa vắng mặt giữ
giá trị cũ, explicit rỗng/lệch kiểu 400, khóa sửa `keyValue`/`id`
không phân biệt hoa/thường phải khớp nhau, `entity.Id` phải khớp
khóa sửa, chuỗi trim tại chỗ, `px` số nguyên int32. UI lớp một:
`BaseCrudClient` chặn `f.required && v.trim() === ''` trước khi
gửi, FK qua `optionsAction`/`dictCode` trong config trang.

Residual X-22 lịch sử dot-2547: rule gốc từng field chưa đối chiếu
100% (required/độ dài/định dạng theo từng form `.cshtml`), 29 action
ghi không nêu tên trong dispatch (đã đóng dần tới 100/100 ở mục
dot-2637 trên), FK options chưa verify live từng selector.

## X-23 — Audit CreatorCode/LastModifierCode/CreateTime/LastModifyTime

| Hạng mục | Đếm thật tại base |
| --- | ---: |
| `auditShape` spread trong `src/lib/base-api.ts` | 39 schema typed |
| Định nghĩa `auditShape` | CreatorCode/LastModifierCode/LastModifyTime `nullableStr`, CreateTime `nonBlankStr`, kèm `zt` |
| Cấu hình cột audit (`name: 'CreatorCode'`…) | 180 (CreateTime 48, LastModifyTime 47, CreatorCode 43, LastModifierCode 42) |
| Cột audit `hideInForm: true` / có `required` | 180/180 / 0 |
| Page đủ 4 cột audit / một phần / không cột trực tiếp | 37 / 6 / 25 (tổng 68 page) |
| File chứa CreatorCode / LastModifierCode / CreateTime / LastModifyTime | 60 / 54 / 75 / 66 |

6 page một phần (đúng cột lưới gốc, không tự thêm cột): phương thức
nhập xuất thuốc, cấu hình toàn cục, hạng mục phí phục hồi, phân loại
phí phục hồi, ứng dụng (chỉ CreateTime+LastModifyTime); danh mục
phân loại phí (CreatorCode nhãn gốc "Sửa người dùng" + CreateTime).
25 page không cột audit trực tiếp gồm trang tĩnh/login/forbidden/
chi tiết và các client chuyên biệt (vai trò, nhân viên, dự án, nút
chức năng…) hiển thị audit trong client con hoặc không có lưới gốc
tương ứng — residual đối chiếu live từng trang.

Biên tin cậy audit: identity + OrganizeId lấy từ phiên đã kiểm
chứng, envelope ghi đè payload client (`buildBaseEnvelope`),
`sanitizeBasePayload` cắt đệ quy trường cấm không phân biệt
hoa/thường kể cả lồng entity/mảng. Backend `ForceIdentity`
(BaseController.cs:574) ép OrganizeId/CreatorCode (tạo mới)/
LastModifierCode từ identity envelope; hai mốc thời gian do
EntityBase.Create/Modify đóng.

### Lỗ hổng đã vá trong slice này

`BASE_FORBIDDEN_FIELDS` trước dot-2547 cắt `creatorcode`/
`lastmodifiercode` nhưng **không** cắt `createtime`/
`lastmodifytime`: client gọi thẳng `/api/base` khai
`entity.LastModifyTime` giả khi tạo mới lọt qua sanitize, và
EntityBase.Create() chỉ đóng CreateTime nên mốc sửa giả có thể
lọt Insert ở entity mà validator riêng chưa tự cắt (một số
validator như sys-tcm-syndrome/sys-ward-bed đã phải cắt tay, ghi
trong comment của chúng). Vá tối thiểu tại `src/lib/base-actions.ts`
(ngoài base-bff/base-api/Shell): thêm `createtime`/`lastmodifytime`
vào tập cấm sanitize. Không caller UI nào gửi hai trường này làm
tham số nghiệp vụ (chỉ cột `hideInForm` hiển thị, không vào
form/payload qua `formFields`), nên cắt toàn cục không đổi flow
hợp lệ. Test khóa chứng minh FAIL trên base (sanitize giữ
CreateTime + docs chưa có: 2/7 fail) và PASS sau vá.

Residual X-23 lịch sử dot-2547: chưa verify live ghi đảo ngược từng
entity (tạo/sửa rồi đọc lại audit đúng người/thời gian), cột audit
trên lưới thật còn phụ thuộc HOSP.API deploy, 25 page không cột
trực tiếp (triage hiện hành 41/8/19 ở mục dot-2637 trên).

## dot-2566 review89 slice3 — họ ReportManagement (X-22/X-23)

Họ PARTIAL chưa phủ được chọn (tránh dot-2547 sanitize toàn cục,
dot-2562 Role/User): ReportManagement A187-A196. Tại base
`89ed06982`, 5/100 action ghi allowlist của họ này
(`ReportManagement_SubmitForm`, `ReportManagement_SubmitFormMain`,
`ReportManagement_ReportStopOrON`, `ReportManagement_ReportDel`,
`ReportManagement_ReportDelMain`) không được nêu tên trong dispatch
`base-bff.ts` và không có validator — đi đường generic chỉ qua
sanitize. Đối chiếu gốc: MianForm.cshtml bắt buộc Tổ chức*
(HospitalCode, alert "Vui lòng chọn bệnh viện") + Loại báo cáo*
(ReportType 1/2), SystemName disabled/SystemCode ẩn/ReportID nạp từ
nút gốc; Form.cshtml bắt buộc Tổ chức* + Tên* (Name -> ReportName),
ReportCode/SystemCode nạp từ dòng chính, sửa `Type="update"`.
Backend HOSP.API `BaseController.Sys2.cs` `Ent<ReortMXListVO>` không
Require trường nào; `SysReportDmnService` SubmitFormMain
`int.Parse(ReportType/px)` + Insert Sys_Report thẳng (thiếu required
= null, ParentId = ReportID bất kỳ kể cả 0/âm), SubmitForm Type khác
"update" rơi nhánh Insert tạo trùng, thêm mới thiếu
ReportCode/SystemCode tạo Sys_ReportTemplate mồ côi không join được
cây, sửa thiếu ReportID/HospitalCode/ReportName ghi đè null/NRE,
ReportStop ghi thẳng ReportStatus bất kỳ qua `int.Parse`,
ReportDel/ReportDelMain thiếu/lạ ReportId `int.Parse`/NRE. UI Next
`report.ts` chặn phía client nhưng gọi thẳng `/api/base` bỏ qua được.

Audit/identity: `ReortMXListVO` không có
CreatorCode/LastModifierCode/CreateTime/LastModifyTime, service tự
đóng từ `OperatorProvider` + `DateTime.Now`; nhưng entity client
khai kèm audit/identity/entity-only (zt/ReportStatus/Content/
ParentId/TemplateID/mc/ly) trước đây lọt nguyên qua BFF tới Ent.
Vá: `src/lib/report-management-submit.ts`
(`validateReportManagementWrite`) ép required/enum/khóa nguyên dương
đúng form gốc, Type chỉ vắng/"update", ReportStatus chỉ 0/1, px
nguyên không âm (rỗng/vắng bỏ như service gốc), allowlist đúng
trường VO từng form và cắt phần còn lại; nối dispatch trong
`base-bff.ts` (thật cần — không nối validator không caller, đúng
khóa dot-2547). Khóa bằng
`tests/unit/dot2566-basehosp-review89-report-validation-audit.test.ts`
(FAIL trên base: chưa có module validator/dispatch/docs; PASS sau vá).

Residual giữ PARTIAL: HospitalCode `"*"` (wildcard join mọi cơ sở ở
GetReportTree) vẫn qua như dữ liệu gốc nạp lại khi sửa — chặn hay
không là quyết định nghiệp vụ/quản trị, không tự quyết trong slice;
chưa verify live ghi đảo ngược họ này (web-checker/parent, slice
không login/ghi DB); các họ generic còn lại (DeleteForm/Auth/
Consult/User khóa-mở/Department_UpdateYbUpload) chưa phủ trong slice
này.

## dot-2568 review90 slice2 — họ Consult ghi (X-22/X-23)

Họ PARTIAL tiếp theo sau ReportManagement dot-2566 (tránh
Combination đọc-đã-phủ dot-2492, Project đã có project-submit):
Consult A045/A046. Tại base `d15015e77`, 2 action ghi allowlist
của họ này (`Consult_CreateExpertConsult`,
`Consult_CreateNormalConsult`) không được nêu tên trong dispatch
`base-bff.ts` và không có validator — đi đường generic chỉ qua
sanitize. Đối chiếu gốc: ExpertForm.cshtml tick tree chuyên gia
thuộc khoa, submit expert=csv gh + ksCode=keyValue khoa đã chọn;
NormalForm.cshtml ksCode ẩn required + zssl required number,
submit {ksCode, zssl}. Backend HOSP.API `BaseController.Sys2.cs`
CreateExpert chỉ chặn expert rỗng (PList bỏ phần tử rỗng) và gh
không thấy nhân viên — ksCode vắng/rỗng/khoa không tồn tại không
kiểm, Insert xt_zs ksCode null/khoa ma mồ côi; gh trùng continue
lặng theo zsCode, gh lạ giữa csv throw sau khi đã Insert các gh
trước (ghi dở). CreateNormal zssl=PInt??0 chỉ chặn ngoài 0..200
nên thiếu/rỗng/0 = Success giả 0 phòng khám; ksCode thiếu rơi
"Không tìm thấy khoa" chung chung. P/PList đọc khóa không phân
biệt hoa/thường, ExtraToken lấy khóa đầu nên alias lệch giá trị
mơ hồ theo thứ tự khóa. UI Next `consult.ts` chặn phía client
(validateZssl 1..200, buildExpertPayload) nhưng gọi thẳng
`/api/base` bỏ qua được.

Audit/identity: SysConsultEntity (xt_zs) audit CreatorCode/
CreateTime/LastModifierCode/LastModifyTime + OrganizeId/zt/
zsCode/zsmc/ys/xh/py/px do API dựng từ staff/dept + Org(r) +
entity.Create() đóng; nhưng payload phẳng client khai kèm
entity{...}/zt/zsCode/xh/orgId/orgName/ksmc/scopeOrganizeId/
page/rows trước đây lọt nguyên qua BFF tới API. Vá:
`src/lib/consult-submit.ts` (`validateConsultWrite`) ép ksCode
chuỗi mã không trắng, expert csv/mảng từng gh hợp lệ không phần
tử rỗng + dedupe giữ thứ tự, zssl nguyên 1..200, khóa alias
khác hoa/thường phải khớp nhau rồi gộp canonical, allowlist
đúng param gốc từng action và cắt phần còn lại (scopeOrganizeId
bị cắt nên ghi luôn theo tổ chức phiên); nối dispatch trong
`base-bff.ts` (thật cần — không nối validator không caller, đúng
khóa dot-2547/2566; union khi merge: import + 1 khối if sau khối
ReportManagement). Khóa bằng
`tests/unit/dot2568-basehosp-review90-consult-validation-audit.test.ts`
(FAIL trên base: chưa có module validator/dispatch/docs; PASS
sau vá).

Residual giữ PARTIAL: ksCode khoa có tồn tại hay không và gh có
thuộc khoa/chức vụ chuyên gia hay không vẫn do backend kiểm
(CreateExpert không kiểm khoa tồn tại/chuyên gia thuộc khoa như
gốc — sửa backend ngoài scope slice, BFF không tự tra DB); gh lạ
giữa danh sách vẫn ghi dở phía API (validator chỉ chặn dạng
rỗng/sai kiểu từ BFF); chưa verify live ghi đảo ngược họ này
(web-checker/parent, slice không login/ghi DB); các họ generic
còn lại (DeleteForm/Auth/User khóa-mở/Department_UpdateYbUpload)
chưa phủ trong slice này.

## dot-2571 review91 slice2 — họ Application/ModuleButton auth-organize (X-22/X-23)

Họ ghi nhạy cảm tiếp theo sau ReportManagement dot-2566 +
Consult dot-2568: 6 action ủy quyền tổ chức
(`Application_UpdateAuthOrganizeList`,
`Application_AuthAllOrganize`,
`Application_AuthCancelAllOrganize`,
`ModuleButton_UpdateAuthOrganizeList`,
`ModuleButton_AuthAllOrganize`,
`ModuleButton_AuthCancelAllOrganize`). Tại base `6021d5f87`,
cả 6 không được nêu tên trong dispatch `base-bff.ts` và không
có validator — đi đường generic chỉ qua sanitize (ModuleButton
đã có gate root dot-2405, Application chưa gate riêng; slice
này không tự bịa ma trận quyền). Đối chiếu gốc:
Organizes.cshtml submit `{keyValue, orgList=String(checkedNodes)}`,
AuthAll/CancelAll `{keyValue}`; UI Next Application chặn
orgList rỗng, ModuleButton `[]` = xóa hết như domain. API
`Key(r)=P(keyValue,id)` khóa đầu không phân biệt hoa/thường,
`PList(orgList)` bỏ phần tử rỗng lặng: ModuleButton_Update
vắng orgList/null/`["",null]` thành xóa sạch
Sys_OrganizeAuthorize (vắng mặt = xóa hết), Application_Update
phần tử rỗng/sai kiểu ghi tập con lặng, alias keyValue/id +
orgList/OrgList lệch mơ hồ theo thứ tự khóa, keyValue
số/bool/mảng bị ép chuỗi, orgList `*`/Id chứa phẩy-khoảng
trắng lọt xuống join/Split domain.

Audit/identity: CreatorCode/CreateTime/zt/ItemType/
TopOrganizeId của Sys_OrganizeApplication/
Sys_OrganizeAuthorize do domain đóng từ operator phiên +
GETDATE() + hằng ItemType=2/`*`; nhưng entity/audit/identity/
itemType/scopeOrganizeId client khai trước đây lọt nguyên qua
BFF. Vá: `src/lib/auth-organize-submit.ts`
(`validateAuthOrganizeWrite`) ép keyValue chuỗi Id, alias phải
khớp rồi gộp canonical, orgList mảng/csv phần tử hợp lệ +
dedupe không phân biệt hoa/thường, Application orgList bắt
buộc không rỗng, ModuleButton orgList bắt buộc khai tường
minh (`[]`/`""` = xóa hết như gốc), allowlist đúng param gốc
từng action và cắt phần còn lại; nối dispatch trong
`base-bff.ts` (union khi merge: 1 import sau consult-submit +
1 khối if 6 action ngay sau khối Consult). Khóa bằng
`tests/unit/dot2571-basehosp-review91-auth-organize-validation-audit.test.ts`
(FAIL trên base: chưa có module/dispatch/docs; PASS sau vá).

Residual giữ PARTIAL: Application auth-organize chưa có gate
quyền riêng như ModuleButton root (gốc không gate tường minh
ở view/controller — cần ma trận quyền/quyết định nghiệp vụ,
không tự bịa); keyValue/org Id có tồn tại hay không vẫn do
backend kiểm dot-491 (BFF không tra DB); AuthCancelAll keyValue
không tồn tại vẫn Success xóa 0 dòng phía domain; chưa verify
live ghi đảo ngược họ này (web-checker/parent, slice không
login/ghi DB); các họ generic còn lại (DeleteForm/User
khóa-mở/Department_UpdateYbUpload) chưa phủ trong slice này.

## dot-2577 review93 slice2 — SysGlobalConfig_SubmitForm (X-22/X-23)

Residual nêu ở r92: `SysGlobalConfig_SubmitForm` đã có validator
dot-2454 (Tên/Mã/Giá trị bắt buộc khi tạo, Memo/px/zt đúng dạng,
khóa sửa khớp `entity.Id`) nhưng chưa cắt audit/identity/entity/
top-level thừa. Đối chiếu gốc: Form.cshtml chỉ post
Name/Code/Value/Memo/px/zt + keyValue khi sửa; HOSP.API
`BaseController.Catalog` Key(keyValue,id) khóa đầu không phân
biệt hoa/thường + Ent overlay entity cũ + ApplyFlag zt +
ForceIdentity từ envelope phiên; `SysGlobalConfigEntity` đúng
11 prop (Id/Name/Code/Value/Memo/CreateTime/CreatorCode/
LastModifyTime/LastModifierCode/px/zt, không OrganizeId); repo
Create(true)/Modify(keyValue) đóng PK/audit/zt. UI Next
BaseCrudClient gửi `{entity:{Name,Code,Value,Memo?,px?,zt}}`,
sửa thêm keyValue + entity.Id; audit chỉ cột hideInForm.

Lệch tại base `a4497c21d`: entity kèm audit/identity/field lạ
và top-level scopeOrganizeId/orgScope/page/rows/entityList/
trường phẳng lọt qua BFF (sanitize toàn cục chỉ cắt một phần);
alias Name/name, Value/value, px/PX, zt/ZT, Entity/entity,
keyValue/id lệch giá trị mơ hồ theo thứ tự khóa JSON ở
Key/Ent/ApplyFlag; sửa chỉ kèm audit/field lạ thành chạm audit
thành công giả. Vá: `src/lib/sys-global-config-audit-submit.ts`
(`validateSysGlobalConfigAuditWrite`) allowlist đúng
`{keyValue?,entity:{Name,Code,Value,Memo,px,zt,Id?}}`, cắt
phần còn lại, alias mọi hoa/thường phải khớp giá trị đã chuẩn
hóa rồi gộp canonical, entity vắng/list/phẳng không thay
entity được (không tạo/xóa lặng qua entityList/list/data),
sửa sau prune không còn trường form thật bị chặn, payload hợp
lệ UI qua nguyên dạng, lỗi không echo Giá trị; nối dispatch
trong `base-bff.ts` trước validator dot-2454 (union khi merge:
1 import sau sys-charge-item-audit-submit + 1 khối if
SysGlobalConfig_SubmitForm ngay trước khối dot-2454). Khóa bằng
`tests/unit/dot2577-basehosp-review93-sysglobalconfig-validation-audit.test.ts`
(FAIL trên base: chưa có module validator/dispatch/docs; PASS
sau vá).

Residual giữ PARTIAL: Code trùng/khóa sửa tồn tại vẫn do repo
backend kiểm (BFF không tra DB); chưa verify live ghi đảo
ngược họ này (web-checker/parent, slice không login/ghi DB);
X-22/X-23 toàn portal vẫn PARTIAL vì các họ generic còn lại
chưa phủ hết và audit live từng entity chưa verify.

## dot-2601 review101 slice2 — họ DeleteForm (X-22/X-23)

Họ ghi thật tiếp theo chưa có validator fail-closed sau
ReportManagement/Consult/Application-ModuleButton auth-organize/
ChargeItem/SysGlobalConfig/RoleAuthorize-Authority/Project Mx/
Registor: họ DeleteForm. Tại base `6037e2c72`, 14/100 action ghi
allowlist chưa nêu tên trong dispatch `base-bff.ts`, trong đó 11
là DeleteForm (`Organize/Role/Module/ModuleButton/
SysMedicineStorageIOMode/SysWardBed/RehabChargeClassification/
RehabChargeItem/ProductType/ProductUnit/ProductCrkfs_DeleteForm`;
còn lại `Department_UpdateYbUpload` + `User_Disabled/EnabledAccount`
ngoài họ này). DeleteForm đã có validator riêng không đụng:
SysMedicineUsage/SysMedicalOrderFrequency/RehabChargeItemComparison/
AntibioticType_DeleteData. Đối chiếu backend HOSP.API:
Organize/Role/Module/ModuleButton `Key(r)=P(keyValue,id)`,
Rehab `Key(sfflId|sfxmId,keyValue)`, Product
`Key(keyValue,keyWord,id)`, SysMedicineStorageIOMode
`KeyInt(keyValue,id)`, SysWardBed `KeyInt(cwId,keyValue)` (không
đọc id); `P` lấy tên đầu có giá trị không trắng, mảng join csv,
bool thành `"true"/"false"`, object thành JSON, khóa trùng khác
hoa/thường lấy khóa đầu theo thứ tự JSON — alias lệch bị chọn
lặng một đích xóa, khóa sai kiểu bị ép chuỗi. Backend Require
khóa + xóa 0 dòng fail rõ, Organize chặn org phiên/top/còn cấp
dưới, Module chặn còn cấp dưới, ModuleButton gate root BFF
dot-2405; UI Next BaseCrudClient gửi `{keyValue,entity:{[idField]:id}}`,
Role/ModuleButton `{keyValue}`, SysWardBed/RehabChargeItem không
nút Xóa UI nhưng action vẫn allowlist.

Audit/identity: xóa không đóng audit mới, OrganizeId đích xóa
lấy từ `Org(r)` envelope phiên ở họ có scope; nhưng entity kèm
CreatorCode/CreateTime/zt/OrganizeId và top-level
scopeOrganizeId/entityList/list/page trước đây lọt nguyên qua
BFF. Vá: `src/lib/delete-form-submit.ts`
(`validateDeleteFormWrite`) allowlist đúng
`{keyValue,entity?:{[PK]:keyValue}}`, cắt phần còn lại, alias
mọi hoa/thường + alias gốc từng họ + entity PK phải khớp nhau
rồi gộp canonical (id lệch ở họ backend không đọc id vẫn chặn
vì mơ hồ đích), khóa chuỗi không trắng/phẩy/control, khóa
nguyên crkfsId/cwId nguyên dương int32, vắng khóa/chỉ list
không xóa lặng, lỗi đúng thông điệp Require gốc không echo
khóa; nối dispatch trong `base-bff.ts` (union khi merge: 1
import sau auth-organize-submit + 1 khối if 11 action ngay sau
khối AuthOrganize, trước normalizePageParams). Khóa bằng
`tests/unit/dot2601-basehosp-review101-deleteform-validation-audit.test.ts`
(FAIL trên base: chưa có module validator/dispatch/docs; PASS
sau vá).

Residual giữ PARTIAL: khóa có tồn tại/còn cấp dưới/thuộc tổ
chức phiên vẫn do backend kiểm (BFF không tra DB); chưa verify
live ghi đảo ngược họ này (web-checker/parent, slice không
login/ghi DB); `Department_UpdateYbUpload` + User khóa/mở là
3 action ghi generic còn lại chưa phủ; X-22/X-23 toàn portal
vẫn PARTIAL, không tự promote.

## dot-2616 review106 slice2 — ProductUnit_SubmitForm (X-22/X-23)

Họ SubmitForm tiếp theo chưa có validator fail-closed cắt
audit/identity sau Duty dot-2613 (các họ generic
DeleteForm/Department_UpdateYbUpload/User khóa-mở đã phủ
dot-2601/2604): ProductUnit_SubmitForm đã có validator
dot-2447 (Tên đơn vị bắt buộc khi tạo, remark/zt đúng dạng,
entity.Id khớp khóa sửa) nhưng chưa cắt audit/identity/entity/
top-level thừa. Đối chiếu gốc: Form.cshtml chỉ name/remark/zt,
sửa kèm khóa; HOSP.API `BaseController.RehabProduct.cs`
Key(keyWord,keyValue,id) khóa đầu không phân biệt hoa/thường +
Ent<WzUnitEntity> overlay entity cũ + ApplyFlag zt +
ForceIdentity từ envelope phiên; `WzUnitEntity` đúng 8 prop
(Id/name/remark/zt/CreateTime/CreatorCode/LastModifyTime/
LastModifierCode, không OrganizeId). UI Next BaseCrudClient gửi
`{entity:{name,remark?,zt}}`, sửa thêm keyValue + entity.Id;
audit chỉ cột hideInForm.

Lệch tại base `aabbbc9cb`: entity kèm audit/identity/field lạ
và top-level scopeOrganizeId/orgScope/page/rows/entityList/
trường phẳng lọt qua BFF (sanitize toàn cục chỉ cắt một phần);
alias name/Name, remark/Remark, zt/ZT, Entity/entity,
keyWord/keyValue/id lệch giá trị mơ hồ theo thứ tự khóa JSON ở
Key/Ent/ApplyFlag; khóa rỗng cạnh khóa thật bị bỏ lặng;
entity.Id khi tạo mới (client tự chọn khóa chính wz_unit) lọt;
sửa chỉ kèm audit/field lạ thành chạm audit thành công giả.
Vá: `src/lib/product-unit-audit-submit.ts`
(`validateProductUnitAuditWrite`) allowlist đúng
`{keyValue?,entity:{name,remark,zt,Id?}}`, cắt phần còn lại,
alias mọi hoa/thường phải khớp giá trị đã chuẩn hóa rồi gộp
canonical, entity vắng/list/phẳng không thay entity được
(không tạo/xóa lặng qua entityList/list/data), sửa sau prune
không còn trường form thật bị chặn, payload hợp lệ UI qua
nguyên dạng, lỗi không echo giá trị; nối dispatch trong
`base-bff.ts` trước validator dot-2447 (union khi merge:
1 import sau duty-audit-submit + 1 khối if
ProductUnit_SubmitForm ngay trước khối dot-2447). Khóa bằng
`tests/unit/dot2616-basehosp-review106-productunit-validation-audit.test.ts`
(FAIL trên base: chưa có module validator/dispatch/docs; PASS
sau vá).

Residual giữ PARTIAL: khóa sửa tồn tại/trùng tên vẫn do repo
backend kiểm (BFF không tra DB); chưa verify live ghi đảo
ngược họ này (web-checker/parent, slice không login/ghi DB);
X-22/X-23 toàn portal vẫn PARTIAL vì các họ SubmitForm còn lại
chưa phủ hết và audit live từng entity chưa verify.

## dot-2619 review107 slice2 — ProductType_SubmitForm (X-22/X-23)

Họ SubmitForm tiếp theo chưa có validator fail-closed cắt
audit/identity sau ProductUnit dot-2616: ProductType_SubmitForm
đã có validator dot-2448 (Tên loại bắt buộc khi tạo, parentId
không tự-làm-cha, remark/px/zt đúng dạng, entity.Id khớp khóa
sửa) nhưng chưa cắt audit/identity/entity/top-level thừa. Đối
chiếu gốc: Form.cshtml chỉ parentId/name/remark/px/zt, sửa kèm
khóa; HOSP.API `BaseController.RehabProduct.cs`
Key(keyWord,keyValue,id) khóa đầu không phân biệt hoa/thường +
Ent<WzTypeEntity> overlay entity cũ + ApplyFlag zt +
ForceIdentity từ envelope phiên; `WzTypeEntity` đúng 10 prop
(Id/parentId/name/remark/px/zt/CreateTime/CreatorCode/
LastModifyTime/LastModifierCode, không OrganizeId). UI Next
BaseCrudClient gửi `{entity:{parentId,name,remark,px,zt}}`, sửa
thêm keyValue + entity.Id; audit chỉ cột hideInForm.

Lệch tại base `b61857723`: entity kèm audit/identity/field lạ
và top-level scopeOrganizeId/orgScope/page/rows/entityList/
trường phẳng lọt qua BFF (sanitize toàn cục chỉ cắt một phần);
alias parentId/name/remark/px/zt, Entity/entity,
keyWord/keyValue/id lệch giá trị mơ hồ theo thứ tự khóa JSON ở
Key/Ent/ApplyFlag; khóa rỗng cạnh khóa thật bị bỏ lặng;
entity.Id khi tạo mới (client tự chọn khóa chính wz_type) lọt;
sửa chỉ kèm audit/field lạ (hoặc px/zt rỗng) thành chạm audit
thành công giả. Vá: `src/lib/product-type-audit-submit.ts`
(`validateProductTypeAuditWrite`) allowlist đúng
`{keyValue?,entity:{parentId,name,remark,px,zt,Id?}}`, cắt phần
còn lại, alias mọi hoa/thường phải khớp giá trị đã chuẩn hóa
rồi gộp canonical (parentId/remark rỗng là giá trị thật nên
alias lệch chặn; px/zt rỗng = vắng mặt nhưng rỗng cạnh thật
chặn), entity vắng/list/phẳng không thay entity được (không
tạo/xóa lặng qua entityList/list/data), sửa sau prune không còn
trường form thật bị chặn, payload hợp lệ UI qua nguyên dạng,
lỗi không echo giá trị; nối dispatch trong `base-bff.ts` trước
validator dot-2448 (union khi merge: 1 import sau
product-unit-audit-submit + 1 khối if ProductType_SubmitForm
ngay trước khối dot-2448). Khóa bằng
`tests/unit/dot2619-basehosp-review107-producttype-validation-audit.test.ts`
(FAIL trên base: chưa có module validator/dispatch/docs; PASS
sau vá).

Residual giữ PARTIAL: khóa sửa/parentId tồn tại, vòng cây sâu
hơn tự-làm-cha (cha là cấp dưới của chính nó) và trùng tên vẫn
do repo/backend kiểm (BFF không tra DB); chưa verify live ghi
đảo ngược họ này (web-checker/parent, slice không login/ghi
DB); X-22/X-23 toàn portal vẫn PARTIAL vì các họ SubmitForm còn
lại chưa phủ hết và audit live từng entity chưa verify.

## dot-2678 review124 — cột audit hiển thị họ chuyên biệt (X-23)

Hiện hành tại base V2.2 `4aac32556`: cột audit config 184
(CreateTime 49, LastModifyTime 48, CreatorCode 44,
LastModifierCode 43; 184/184 `hideInForm`, 0 `required`),
`auditShape` 39 schema, page đủ 4 cột 41/68 + một phần 8/68 +
không cột trực tiếp 19/68 (triage dot-2632 giữ nguyên). Defect
hiển thị còn sót ở 5 bề mặt chuyên biệt ngoài BaseCrud: mã audit
rỗng hiện trắng (Role/ModuleButton), ngày cắt tiền tố thô hiện
cả ngày không tồn tại (ModuleButton `dateOnly` slice,
OrganizeLookup render Y-m-d thô), thời gian tạo ISO thô
(Consult/ProjectMx). Vá bằng lib thuần `src/lib/audit-display.ts`
dùng chung 5 bề mặt, fail-closed '—', dd/MM/yyyy (giữ giờ
HH:mm:ss cho Consult/ProjectMx như BaseCrud); không đổi
nhãn/thứ tự cột/payload, OrganizeLookup không thêm cột ngoài gốc
Areas/Sys. Khóa + đối chiếu counts tĩnh (read 170/write 100/
listAction 54-47/page 68, sửa số `.each` stale 24 -> 33) bởi
`tests/unit/dot2678-basehosp-review124-audit-counts.test.ts`.
Residual: ghi live đảo ngược từng entity + live-check cột audit
sau merge/rebuild thuộc web-checker/parent; X-23 giữ PARTIAL,
không tự promote, nhóm 3/4 chờ user ký.

## dot-2787 review142 — Notice audit IEntity + miền enum (X-22/X-23, A081)

Đối chiếu gốc: `MsgNoticeGroupVO`/`MsgNoticeQueueQueryRspoVO`
kế thừa `IEntity` (CreatorCode StringLength(50),
LastModifierCode StringLength(50) nullable, LastModifyTime
DateTime? nullable); `BaseEnum` GroupYwlxEnum 0/1/2,
MsgNoticeRangeEnum 0/1/2/10/20/21/30/31, NoticeStuEnum
0/1/2/9. Defect còn lại ở `src/lib/notice.ts`: schema strip
lặng audit (object/số/vượt 50/ký tự ẩn, LastModifyTime rác
qua BFF 200) và `reqInt` nhận enum ngoài miền (999/-5) thành
nhóm/hộp tin bình thường giả, cùng lớp zt='2' dot-2777. Vá:
audit vắng/null/trắng legacy giữ hợp lệ (NoticeQuery SQL
không select audit, seed legacy CreatorCode có thể null —
bắt buộc sẽ 502 oan cả trang), audit có mặt phải đúng spec
fail-closed rồi cắt bỏ (transform undefined, giữ khóa
dot-2582 audit không ở lại dòng/client); enum ngoài miền
fail-closed. Khóa `dot2787-basehosp-review142-notice-audit`
(FAIL-on-base 3/4). Residual: CreatorCode vắng/null vẫn
chấp nhận (chưa có bằng chứng live mọi nhóm đều có audit);
hộp tin nhóm đã xóa mềm vẫn hiện (SQL không select b.zt,
cần backend); hub không auth; X-16/A081/A114/A115 và
X-22/X-23 giữ PARTIAL, không tự promote, chờ parent
merge/rebuild/live-check.

## dot-2791 review143 — Notice MsgQueue cửa sổ ngày + phạm vi người nhận + hub broadcast (A081/A114/A115/X-16)

Đối chiếu gốc: `MsgQueueDmnService.NoticeQuery` SQL lọc
`a.CreateTime>=@ksrq AND <=@jsrq`, org + AppId request, join
nhóm không lọc `b.zt`, không lọc Recipient/NoticeStu; caller
gốc MRQC gửi ksrq/jsrq. BFF cũ gửi Data={} nên ksrq/jsrq null
-> so sánh NULL không bao giờ đúng -> hộp tin rỗng vĩnh viễn
(residual A081 không chỉ do AppId MRQC/His.NextJS). Vá phía
Next theo least-privilege `decisions-vn-group34.md`: gửi cửa
sổ ngày 2000->ngày mai + Recipient mã session ở nguồn; BFF
lọc chỉ tin đã gửi/đã đọc (NoticeStu 1/2), RecipientType
user, đúng segment người nhận NFC hoặc NoticeRange toàn
viện/không giới hạn (0/1); ẩn tin của nhóm đã xóa mềm bằng
đối chiếu GroupTag với nhóm zt='1'; nhóm lệch OrganizeId
session/trùng Id -> 502; field select-không-hiển-thị
(ContentData/OpenPathPara/DefaultContent/ExecCron/enum
RecipientType/QueueExecType...) kiểm spec fail-closed rồi
cắt; trần Recipient 256->4096 (entity tách lần gửi ở >1000).
Hub: chỉ `sendToUser` là đường API có auth, broadcast
(showMessage/addNewMessageToPage/...) gắn nhãn "Chưa xác
thực nguồn" ở UI. Khóa `dot2791-basehosp-review143-notice`
(FAIL-on-base 8/8). Residual: hub không auth (mạo danh
người nhận khi nối thẳng, cần backend), RecipientType nhóm
người dùng + phạm vi khoa/khu chưa chứng minh thành viên
nên ẩn trừ khi đúng mã người nhận/toàn viện, AppId
His.NextJS vẫn khác nhóm MRQC nên hộp tin thật có thể vẫn
rỗng trung thực; A081/A114/A115/X-16 giữ PARTIAL, không tự
promote, chờ parent merge/rebuild/live-check desktop/mobile
0 POST ghi (probe truly-invalid, không whitespace quanh mã
thật).

## dot-2798 review144 — Notice residual sau dot-2791 (A081/A114/A115/X-16)

Đối chiếu gốc: `MsgNoticeQueueEntity` ghi RecipientType=
usergroup (2) thì Recipient rỗng, nhưng schema BFF bắt
Recipient strict không rỗng nên 1 dòng nhóm người dùng thật
làm 502 cả hộp tin dù normalize ẩn dòng đó; nay rỗng/null
chỉ hợp lệ khi RecipientType=2 (chuẩn hóa ''), type user/
vắng mặt mà rỗng vẫn fail-closed. `NoticeQuery` SQL join
`b.Id=a.NoticeGroupId` và select NoticeGroupId nhưng BFF
lọc nhóm hiệu lực chỉ bằng GroupTag: nhóm đã xóa mềm bị tái
dùng tag bởi nhóm mới thì tin nhóm cũ hiện lại; nay giữ
NoticeGroupId ở dòng server (không project ra client) và
đối chiếu Id + tag của chính nhóm đó, vắng Id mới fallback
tag. `AddNoticeGroup` chặn trùng GroupTag zt='1' cùng cơ
sở nên trùng tag hiệu lực ở BFF/client là dữ liệu hỏng
fail-closed (tag trùng nhóm đã xóa là tái dùng hợp lệ);
client còn chốt inbox thuộc tag ngoài groups và sanitize/
cắt 500 text lỗi BFF như đường realtime. Khóa
`dot2798-basehosp-review144-notice` (FAIL-on-base 5/6).
Residual: hub không auth + broadcast nhãn chưa xác thực,
RecipientType nhóm người dùng/phạm vi khoa-khu ẩn trừ đúng
mã/toàn viện, AppId His.NextJS khác nhóm MRQC, CreateTime
hộp tin là b.CreateTime (thời gian nhóm) theo SQL gốc —
cần backend select a.CreateTime mới đúng thời gian tin;
A081/A114/A115/X-16 giữ PARTIAL, không tự promote, chờ
parent merge/rebuild/live-check 2 phiên (probe
truly-invalid, không gửi notice thật).

## dot-2804 review145 — Notice hub-auth/2-session residual (A081/A114/A115/X-16)

Đối chiếu gốc: `MsgNoticeRangeEnum` (BaseEnum.cs) None=0
"Không giới hạn", Org=1 "Toàn viện", User=2 "Người dùng chỉ
định"; `MsgNoticeQueueEntity.Recipient` [Required] là danh
sách mã nhận tường minh và `AddNotice` copy NoticeRange từ
nhóm. BFF dot-2791 cho NoticeRange 0 qua mặt Recipient nên
tin range0 ghi rõ người nhận B hiện ở hộp tin của A (nội
dung MRQC chứa thông tin bệnh án) — nay chỉ Org=1 mới bypass
Recipient, range0/khoa/khu/nhóm phải đúng segment người
nhận. Kèm: GET /api/thong-bao canonical org session NFC +
fail-closed 403 INVALID_ORGANIZE như negotiate/send
dot-2761 (trước đây org NFD lệch OrganizeId dòng nhóm 502,
org chứa ":" vẫn gọi upstream); dedupe hộp tin theo Id/
NoticeId strict khi có (AddNotice tách bản copy cùng
NoticeId, join trùng dòng từng hiện/đếm trùng inboxCount;
vắng Id không dedupe theo nội dung); NoticeGroupId có mặt
nhưng null/trắng ẩn fail-closed, chỉ vắng mặt (vendor cũ
không select) mới fallback GroupTag. Khóa
`dot2804-basehosp-review145-notice` (FAIL-on-base 3/6, sau
vá 6/6; 2-session giả lập ở route: A chỉ thấy tin A + toàn
viện, B thấy tin B, negotiate identity chỉ từ session —
client khai user/orgid khác bị bỏ qua, cookie giả guard
null 401 GET/POST 0 upstream/fetch, broadcast hub giữ nhãn
chưa xác thực, chỉ sendToUser verified). Lưu ý parent khi
merge: 1 assertion dot2791 khóa hành vi range0 cũ
("Khong gioi han" hiện cho người không phải người nhận) đã
bị thay thế có chủ đích — cần cập nhật assertion đó ngoài
phạm vi slice này. Residual: hub không auth (nối thẳng mạo
danh org:user, connectionToken không bind identity phía
backend — cần backend auth hub), RecipientType nhóm người
dùng/phạm vi khoa-khu ẩn trừ đúng mã/toàn viện, AppId
His.NextJS khác nhóm MRQC, CreateTime hộp tin là
b.CreateTime theo SQL gốc; A081/A114/A115/X-16 giữ PARTIAL,
không tự promote, chờ parent merge/rebuild/live-check
2 phiên thật (probe truly-invalid, không gửi notice thật,
không whitespace quanh mã thật).

## dot-2810 review146 — Notice identity/scope/negotiate (A081/A114/A115/X-16)

Đối chiếu gốc: `NoticeHub.cs` khóa `orgId:usercode`
(Q("user") là usercode), `NoticeController.SendNoticeToUser`
FindUser theo usercode, `OperatorModel` userId/userCode là
hai field khác nhau. Defect đã vá: (1) GET/negotiate thiếu
userCode từng fallback userId — danh tính phantom, UI báo
connected mà FindUser không khớp, hộp tin lọc theo mã không
phải người nhận; nay 403 NO_USER fail-closed 0 upstream.
(2) GET nhóm/hộp tin ưu tiên organizeId hiện tại trong khi
negotiate/send theo topOrganizeId — cùng tính năng hai phạm
vi cơ sở; nay GET cùng top-first (thiếu top fallback
organize như cũ). (3) Negotiate fetch theo redirect (query
mang identity session user/orgid/appid, token hub lạ được
chấp nhận) + đọc JSON không trần; nay redirect:'error',
trần body 64K trước parse (`parseNegotiateResponseText`).
(4) Response hộp tin/connectionToken thiếu Cache-Control
no-store khi applySessionCookie không gắn cookie (throttle);
nay route tự đặt no-store mọi response của mình. Khóa
`dot2810-basehosp-review146-notice` (FAIL-on-base 5/6, sau
vá 6/6; regression 26 file *notice* 202/202). Residual:
hub không auth (nối thẳng mạo danh org:user, connectionToken
không bind identity phía backend, khóa hub không gồm appId
nên sendToUser tới mọi app cùng org:user — cần backend auth
hub), RecipientType nhóm người dùng/phạm vi khoa-khu ẩn trừ
đúng mã/toàn viện, AppId His.NextJS khác nhóm MRQC,
CreateTime hộp tin là b.CreateTime theo SQL gốc;
A081/A114/A115/X-16 giữ PARTIAL, không tự promote, chờ
parent merge/rebuild/live-check 2 phiên thật (probe
truly-invalid, không gửi notice thật, không whitespace
quanh mã thật).

## dot-2816 review147 — Notice negotiate/send fail-closed + rate (A081/A114/A115/X-16)

Đối chiếu gốc: `NoticeHub.cs` hub không auth (khóa
`orgId:usercode`, method broadcast ai nối cũng gọi được),
`SendNoticeToUser` `[DefaultAuthorize]` token dịch vụ +
FindUser; đường gửi dot-2686 đã chốt content-type JSON chống
simple-request, sanitize lỗi dot-2681/2798, timeout negotiate
dot-2686. Defect còn sót phía BFF/client đã vá: (1) POST
negotiate nhận mọi content-type/body (simple-request
text/plain chỉ còn middleware CSRF chặn, body khai user/orgid
bị bỏ qua lặng, body không trần) — nay chỉ `application/json`
body `{}` ≤1024, sai 415/413/400 0 upstream, client gửi đúng
dạng đó; (2) negotiate + gửi không rate-limit — nay cửa sổ cố
định 60s theo `org:user` session (negotiate 60/phút, gửi
20/phút, 429 + Retry-After, map có trần khóa; nhiều instance
thì trần nhân theo instance — residual store chung khi scale
ngang); (3) gửi không đòi danh tính người gửi (thiếu/hỏng
userCode vẫn gửi bằng token dịch vụ, không truy vết/rate
được) — nay 403 NO_USER/INVALID_USER như đọc/negotiate
dot-2810, không fallback userId; ack/lỗi gửi + 401 thong-bao
thêm `Cache-Control: no-store`. Client: NoticeSendForm render
detail/error nguyên văn không sanitize/trần (center/realtime
đã vá) — nay sanitize/cắt 500; fetch center/send không
timeout (loading/busy treo vô hạn) — nay 15s như negotiate,
gửi quá hạn báo chưa rõ kết quả/kiểm tra trước khi gửi lại;
ack/negotiate `r.json()` không trần — nay đọc text trần 16K
trước parse (hộp tin center không áp trần nhỏ: 500 dòng ×
nội dung 20000 là hợp lệ theo spec). Khóa
`dot2816-basehosp-review147-notice` (FAIL-on-base 9/9, sau vá
9/9; regression 27 file *notice* 211/211; dot2405/dot2418 đỏ
3 test sẵn trên base, không worsen). Cập nhật assertion cũ có
chủ đích: dot2804 body khai identity nay 400 thay 200-bỏ-qua,
helper negotiate dot2405/2761/2810 gửi JSON `{}`. Residual:
hub không auth (nối thẳng mạo danh org:user, connectionToken
không bind identity phía backend, broadcast gắn nhãn chưa
xác thực — cần backend auth hub), rate-limit trong process,
RecipientType nhóm người dùng/phạm vi khoa-khu ẩn trừ đúng
mã/toàn viện, AppId His.NextJS khác nhóm MRQC, CreateTime
hộp tin là b.CreateTime theo SQL gốc; A081/A114/A115/X-16
giữ PARTIAL, không tự promote, chờ parent merge/rebuild/
live-check 2 phiên thật (probe truly-invalid, không gửi
notice thật, không whitespace quanh mã thật).

## dot-2821 review148 — Notice read rate + identity echo + bfcache (A081/A114/A115/X-16)

Đối chiếu tiền lệ trong portal: menu echo userCode dot-2803 +
bfcache pageshow persisted reset/refetch dot-2809, rate-limit
negotiate/gửi dot-2816, identity canonical dot-2810/2816.
Defect còn sót phía BFF/client đã vá: (1) GET đọc nhóm/hộp
tin không rate-limit (mỗi hit 2 upstream MsgQueue) — nay
60/phút theo `org:user` session, 429 + Retry-After + no-store,
0 upstream khi vượt trần, người khác không bị khóa; (2) GET
không echo user/orgId và ack gửi không echo sender — đổi tài
khoản ở tab khác thì hộp tin/ack phiên mới hiện dưới header
tài khoản cũ không phát hiện được như menu — nay BFF echo
identity canonical, `noticeCenterState` chốt cặp echo
fail-closed (lệch spec/chứa `:`/trang -> null), trang truyền
`expectedUserCode` cho cả 3 component, lệch danh tính (kể cả
thiếu echo, so trim+NFC) thì không render/mở socket/báo thành
công mà reload render đúng tài khoản kèm guard 10s chống vòng
lặp; (3) 3 component Notice* không xử lý bfcache — back/
forward khôi phục trang sau đổi tài khoản giữ hộp tin + tin
realtime + bản nháp gửi phiên cũ và socket danh tính cũ — nay
pageshow persisted xóa state cũ + tải/negotiate lại, form xóa
bản nháp/kết quả và hủy kết quả gửi đang bay. Khóa
`dot2821-basehosp-review148-notice` (FAIL-on-base 7/7).
Residual giữ nguyên như dot-2816: hub backend không auth
(nối thẳng mạo danh org:user, token không bind identity phía
backend, broadcast chưa xác thực nguồn), rate-limit trong
process BFF, RecipientType/AppId/CreateTime cần backend;
A081/A114/A115/X-16 giữ PARTIAL, không tự promote, chờ parent
merge/rebuild/live-check 2 phiên thật (probe truly-invalid,
không gửi notice thật, không whitespace quanh mã thật).

## dot-2833 review150 — Notice hub auth/identity binding BFF->SignalR (A081/A114/A115/X-16)

Planning/Review (senior tu approve, quy trinh 6 buoc): residual
hub backend khong auth (noi thang mao danh org:user, broadcast
chua xac thuc nguon) dong bang hub ticket: BFF mint HMAC-SHA256
TTL 120s rang orgId+user+appId+exp+nonce bang BFF_SESSION_SECRET
(identitySigningSecret >=32, domain rieng
ohis-next-notice-hub:base-hosp:v1, lib/notice-hub-ticket
server-only); production thieu secret thi negotiate 502
IDENTITY_CONFIG truoc upstream, ngoai production hubTicket=null
staged. Client validator chot dinh dang ticket,
buildHubWebSocketUrl gan hubticket. Backend NoticeHub
(HOSP.API): identity query canonical NFC fail-closed (het khoa
an danh ":"), env NOTICE_HUB_TICKET_SECRET dat cung gia tri
secret (>=32, ngan = tu choi het) thi bat buoc ticket dung
identity/exp, FixedTimeEquals, HubException truoc dang ky;
chua dat thi staged legacy. Method broadcast/group
client-goi-duoc luon HubException (push chi tu server qua
sendNoticeToUser [DefaultAuthorize]), GET getmsg tat broadcast
khong-auth (410, khong caller trong repo), tran 10
connection/user + 10000 user. Khoa
dot2833-basehosp-review150-notice (FAIL-on-base, PASS targeted
+ backend build dotnet8 0 error, HMAC canonical JS/Python khop).
Residual: parent dat NOTICE_HUB_TICKET_SECRET=BFF_SESSION_SECRET
2 phia + deploy HOSP.API + rebuild portal roi live-check
2 phien that (ticket phien A khong noi duoc danh tinh B, probe
truly-invalid, khong gui notice that); rate-limit trong process
BFF, RecipientType/AppId/CreateTime can backend;
A081/A114/A115/X-16 giu PARTIAL, khong tu promote.

## dot-2838 review151 — Notice hub ticket residual client/BFF (A081/A114/A115/X-16)

Planning/Review (senior tu approve, quy trinh 6 buoc): ra soat
sau deploy dot-2833 — (1) client validator chi chot dinh dang
ticket, ticket het han/exp xa tuong lai van noi hub bi tu choi
roi hen noi lai 12 lan deterministic; nay chot cua so tuoi exp
(now, now+150s] (TTL 120 + lech dong ho 30, cung tran hub),
ngoai cua so fail-closed null state. Moi connect/reconnect
negotiate lai nen ticket tuoi; 2 tab/phien mint nonce rieng,
generation guard 1 WS/tab. (2) 502 IDENTITY_CONFIG (production
thieu secret, deterministic) la terminal o client + nut thu
cong trung thuc ngay, khong hammer 12 lan; UPSTREAM 502 van tu
noi lai. (3) BFF pre-check productionIdentitySecretError truoc
upstream nhu cu nhung mint sau upstream thanh cong, ticket
khong mat toi 10/120s tuoi luc negotiate. Ticket chi trong
JSON no-store + query WS hubticket, khong log/URL trang/loi
hien thi. Khoa dot2838-basehosp-review151-notice (FAIL-on-base
4/4 -> PASS targeted, cum notice 8 file 63/63, eslint sach;
probe truly-invalid ZZFAKE-NOT-EXIST o validator thuan, 0
login/gui notice that). Residual: live-check 2 phien that sau
deploy (slice1/parent), ticket replay trong TTL chi dung
identity nguoi giu; A081/A114/A115/X-16 giu PARTIAL.

## dot-2845 review152 — Notice actions checklist A081/A114/A115

Planning/Review (senior tu approve, quy trinh 6 buoc): X-16
da promote r151 (ticket 2 phien live), ra soat checklist goc
Notice/Home Notice vs Next (docs/notice-actions-matrix.md).
Hai thieu sot that con lai: (1) A081 deep-link/menu
Sys_Module /Home/Notice chua co legacy redirect (4 action
Home khac da co) -> 404 du /thong-bao tuong duong; nay them
mapping A081 (127 mapping, GET/HEAD, POST/segment thua
fail-closed). (2) A114 broadcast showMessage khong auth da
tat o backend (getmsg 410 dot-2833, hub method deny) nhung
client van render showMessage/add* kem nhan chua xac thuc;
nay chi render sendToUser qua toVerifiedNoticeRealtimeMessage,
target khac bo han. A115 giu duong co auth BFF -> HOSP.API
[DefaultAuthorize], org tu session, ack trung thuc. Khoa
dot2845-basehosp-review152-notice-actions (FAIL-on-base 4/6
-> PASS targeted + eslint; probe truly-invalid
ZZFAKE-NOT-EXIST o validator thuan, khong whitespace ma
that, 0 login/gui notice that). Ung vien promote
A081/A114/A115 sau parent merge/rebuild/live-check
/Home/Notice desktop/mobile; worker khong tu promote, chua
doi bucket views-matrix/denominators.

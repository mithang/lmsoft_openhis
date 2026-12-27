# IsRoot fake ZZFAKE141 — A111/A113/A403 (vòng 141, dot-2778)

Base V2.2 `5095f3acd`. Căn cứ: `decisions-vn-group34.md` mục 7
(mọi tài khoản/dòng giả chứa dấu `ZZFAKE`, seed idempotent + dọn +
đếm ZZFAKE = 0 trước go-live; promote ghi "PASS (fake-flow, chờ
vendor/production data thật)") + lệnh user dùng data fake.
Không tạo user DB thật trong slice này, không login, không ghi DB.

## Vấn đề

Panel Ủy quyền cơ sở của ModuleButton (Organizes A111,
UpdateAuthOrganizeList/AuthAll/AuthCancelAll A113) là root-only
như gốc (`Views/ModuleButton/Index.cshtml` chỉ hiện nút khi
`IsRoot`; BFF gate 5 action ghi, `docs/authz-matrix.md`).
Backend hiện không còn đường nào cấp `IsRoot=true`: backdoor
root đã xóa ở 7-fix, `BuildLoginStatusOpr` chỉ đặt
`IsAdministrator` (account `admin`) và `IsHospAdministrator`
(role HospAdministrator) — residual đã ghi ở
`fake-seed-zzfake139.md`. Tạo tài khoản fake trong DB vì vậy
không tự mở được panel; cần operator fake tường minh ở tầng
Next.js/BFF, vẫn least-privilege và tắt được ở production.

## Quy trình 6 bước + senior tự approve

1. **Planning:** rà gate hiện tại — page `nut-chuc-nang` resolve
   root qua `authority.ts` (enrich BuildLoginStatusOpr), client
   ẩn Tạo/Sửa/Xóa/Ủy quyền khi không root, BFF 403
   `FORBIDDEN_ROOT_ONLY` cho 5 action ghi ModuleButton,
   `saveButtonOrgs` đã chặn payload invalid trước fetch
   (dot-2590/2597). Mẫu app tương tự: OpenMRS/Bahmni privilege
   khai tường minh từng endpoint, ẩn nút UI không phải bảo mật;
   tài khoản demo/test phải đánh dấu, tắt ở production, audit
   được (OWASP least-privilege + test account hygiene).
2. **Review (senior tự approve):** fake chỉ mở đúng panel ủy
   quyền (3 action Organizes), KHÔNG Submit/Delete nút (A403
   form vẫn root thật), không action ngoài họ ModuleButton.
   Hai điều kiện đồng thời: env demo `HIS_DEMO_FAKE_ISROOT='1'`
   (mặc định tắt, `'true'`/thiếu đều tắt fail-closed) + operator
   đánh dấu ZZFAKE cả mã lẫn tên. Username đơn thuần không bao
   giờ là quyền: production không đặt env thì ZZFAKE sót lại vẫn
   403 như non-root. Không hardcode mật khẩu, không tạo user DB
   thật ở slice này — parent quyết định seed tài khoản demo
   `ZZFAKE_ROOT` (tên hiển thị chứa ZZFAKE) bằng script seed/dọn
   riêng khi live-check, theo mục 7.
3. **Development:** `src/lib/module-button-isroot-fake.ts` (gate
   thuần `isFakeRootOperator` + `authorizeModuleButtonWrite`:
   root thật qua 5 action, fake qua 3 action ủy quyền, non-root
   403, payload Organizes invalid 400 trước ghi gồm khóa lạ
   audit/`*`/trùng/vắng orgList; `[]` tường minh = xóa hết như
   gốc), page truyền `canAuthOrgs/isFakeRoot`, client hiện nút
   Ủy quyền + banner ZZFAKE cho fake, Tạo/Sửa/Xóa vẫn chỉ root
   thật.
4. **Testing:** `tests/unit/dot2778-*.test.ts` — fake qua,
   non-root/env tắt 403, least-privilege Submit/Delete 403,
   biến thể mã/tên bị từ chối, invalid payload 400 +
   `saveButtonOrgs` 0 fetch. FAIL-on-base trước khi code.
5. **Review:** tự review diff đúng allowed-path, không chạm
   `base-bff.ts`/session/`Shell.tsx`; residual BFF wiring ghi
   thẳng dưới đây, không tự promote A111/A113/A403.
6. **Publishing:** commit branch slice, parent verify/merge +
   wiring BFF + seed fake + live-check desktop/mobile mới xét
   promote fake-flow.

## Thiết kế tài khoản/operator fake (cho parent seed demo)

| Hạng mục | Giá trị |
|---|---|
| Mã đăng nhập (userCode) | `ZZFAKE_ROOT` (hoặc `ZZFAKE_ROOT_<suffix số/chữ hoa>`) |
| Tên hiển thị (userName) | chứa `ZZFAKE`, vd `ZZFAKE Quản trị gốc demo` |
| Phạm vi quyền | chỉ panel Ủy quyền cơ sở ModuleButton: `UpdateAuthOrganizeList`, `AuthAllOrganize`, `AuthCancelAllOrganize` |
| Không được | Submit/Delete nút, mọi action admin/root khác, đổi mật khẩu hộ, cấu hình hệ thống |
| Bật demo | `HIS_DEMO_FAKE_ISROOT=1` ở env deployment demo duy nhất |
| Production thật | KHÔNG đặt env (hoặc ≠ `1`); xóa tài khoản ZZFAKE; `SELECT` đếm ZZFAKE = 0 trước go-live; audit log phải phân biệt được ZZFAKE |
| Mật khẩu | do parent cấp qua kênh an toàn khi seed, không ghi vào code/docs/log; buộc đổi sau live-check nếu còn giữ demo |

## Residual trung thực

- **BFF wiring chưa làm (ngoài allowed-path):** dispatch trong
  `base-bff.ts` vẫn gate 5 action bằng `resolveRootAuthority`
  thật, nên fake mở được panel nhưng POST ghi vẫn 403 cho tới
  khi parent wiring `authorizeModuleButtonWrite` vào nhánh
  root-only (kèm audit `FAKE_ROOT_DEMO`) ở slice/parent commit
  riêng. Slice này không trình bày panel mở là ghi đã qua và
  không promote A111/A113.
- Chưa seed tài khoản, chưa bật env, chưa live-check: promote
  cần parent seed ZZFAKE + bật env demo + wiring BFF +
  web-check desktop/mobile (fake qua panel/lưu, non-root 403,
  invalid payload 0 ghi, session không timeout) rồi ghi ma trận
  "PASS (fake-flow, chờ production data thật)".
- A403 (Form/px) không đổi: fake không sửa nút; tiêu chí A403
  vẫn cần root thật hoặc quyết định riêng, không mượn fake này.

## dot-2782 (vòng 142 slice1) — wiring BFF + seed ZZFAKE_ROOT đảo ngược

Base V2.2 `70eb29297`. Đóng residual BFF wiring ở trên (bullet
"BFF wiring chưa làm" là trạng thái r141, nay đã wiring; chưa
seed/bật env/live-check nên vẫn chưa promote A111/A113).

### Quy trình 6 bước + senior tự approve

1. **Planning:** rà caller `resolveRootAuthority` — page
   `nut-chuc-nang` (hiện Tạo/Sửa/Xóa), `base-bff.ts` gate 5
   action root-only ModuleButton, A346 `callerIsRoot` (bỏ qua
   chặn reset tài khoản IsRoot). Cấp fake thành root toàn cục
   sẽ mở cả Submit/Delete + reset mật khẩu root — trái
   least-privilege r141. Mẫu app tương tự: OpenMRS/Bahmni
   privilege theo endpoint, test account đánh dấu + tắt ở
   production + audit phân biệt (OWASP test account hygiene).
2. **Review (senior tự approve):** `resolveRootAuthority`
   nhận thêm `options.action`; CHỈ đúng 3 action ủy quyền
   Organizes mới xét fake, caller không truyền action (page/
   A346) giữ root thật duy nhất. Điều kiện fake chặt hơn r141:
   env `HIS_DEMO_FAKE_ISROOT='1'` đúng nguyên văn + `userId`
   đúng Id seed cố định `14200000-0000-4000-8000-000000000001`
   + `userCode` đúng `ZZFAKE_ROOT` (không suffix) + `userName`
   chứa `ZZFAKE` (`isSeededFakeRootOperator`). User thường
   mượn dấu ZZFAKE (userId khác) 403; production không đặt
   env 403 như non-root — không hardcode bypass production.
   `IsRoot=1` là marker logic của seed: `Sys_User` không có
   cột IsRoot, `BuildLoginStatusOpr` không cấp IsRoot, không
   thêm cột schema production. Panel page dùng cùng marker
   seed chặt như BFF (không mở panel cho suffix không seed).
3. **Development:** `authority.ts` (`RootAuthorityOptions`,
   fake đúng phạm vi qua không cần enrich — danh tính phiên đã
   xác thực + marker cố định; ngoài phạm vi enrich như cũ),
   `base-bff.ts` gate root-only truyền `{action}`, audit mọi
   lần gọi của marker seed: qua gate ghi sink theo kết quả
   cuối (`allowed_fake_root_demo` khi 200, `validation_400`/
   `upstream_502` khi lỗi), bị chặn `denied_403` kể cả env
   tắt (marker nhận diện không xét env cho audit),
   `authz-audit.ts` thêm outcome `allowed_fake_root_demo`.
   Payload Organizes vẫn qua validator `auth-organize-submit`
   hiện có trước upstream (invalid 400, 0 ghi).
4. **Testing:** `tests/unit/dot2782-*.test.ts` FAIL-on-base
   (6 failed/2 passed) → PASS targeted + dot2778 hồi quy +
   eslint file chạm. Không login, không ghi DB thật.
5. **Review:** diff đúng `nextjs/apps/web-base-hosp`, không
   `Shell.tsx`/MVC/deploy; fake không admin (seed không role),
   không root toàn cục, A403 giữ root thật.
6. **Publishing:** commit branch slice, parent verify/merge;
   parent seed + kích hoạt + bật env demo + rebuild +
   web-check live mới xét promote fake-flow.

### Seed ZZFAKE_ROOT (`scripts/fake-seed/*zzfake142-root.sql`)

| Hạng mục | Giá trị |
|---|---|
| Script | `seed-zzfake142-root.sql` (idempotent, 1 transaction, guard org demo DY + schema + chống chiếm Account/gh/Id trùng marker khác), `cleanup-zzfake142-root.sql` (đảo ngược, chỉ dòng marker cố định + role link seed user), `verify-zzfake142-root.sql` (chỉ SELECT, không hiện hash/secret) |
| Dòng seed | `Sys_Staff` Id `…0002` (gh `ZZFAKE_ROOT`, Name `ZZFAKE Quan tri goc demo (IsRoot=1)`, Description ghi IsRoot=1 demo only) + `Sys_User` Id `…0001` (Account `ZZFAKE_ROOT`) + `Sys_UserLogOn` Id `…0003` + `Sys_UserStaff` Id `…0004`; `CreatorCode='ZZFAKE_ROOT'` mọi dòng |
| Credential | Seed KHÓA (`Locked=1`) + mật khẩu placeholder `ZZFAKE142-LOCKED-NO-LOGIN` không đăng nhập được, `UserPwdPlaintext` NULL — repo không chứa mật khẩu dùng được |
| Kích hoạt demo (parent) | Chạy seed trên demo DB → verify (marker OK, Locked=1, roles=0) → admin đặt lại mật khẩu `ZZFAKE_ROOT` qua flow A346 + mở khóa (`User_EnabledAccount`) → đặt env `HIS_DEMO_FAKE_ISROOT=1` ở deployment demo → rebuild/restart portal → web-check desktop/mobile: fake mở panel + lưu ủy quyền qua, Submit/Delete 403, non-root 403, env tắt 403, invalid payload 400 0 ghi, session không timeout, audit có `allowed_fake_root_demo` |
| Dọn | Tắt env → `cleanup-zzfake142-root.sql` → verify counts seed = 0. Cleanup không xóa `Sys_Log` (audit giữ lại, đếm ZZFAKE=0 loại trừ Sys_Log) và không đụng `Sys_OrganizeAuthorize` (ủy quyền fake đã ghi khi check là thay đổi nghiệp vụ demo — verify đếm `CreatorCode='ZZFAKE_ROOT'`, parent snapshot/khôi phục theo nút đã test) |
| Production thật | Không chạy seed, KHÔNG đặt `HIS_DEMO_FAKE_ISROOT`; nếu sót tài khoản fake mà env tắt thì vẫn 403 + audit `denied_403`; đếm ZZFAKE = 0 (trừ Sys_Log) trước go-live |

### Residual trung thực (dot-2782)

- Chưa chạy seed trên demo DB, chưa bật env, chưa live-check
  (slice cấm login/ghi DB thật): promote A111/A113 cần parent
  thực hiện chuỗi kích hoạt + web-check ở bảng trên rồi ghi
  ma trận "PASS (fake-flow, chờ production data thật)".
- Seed giả định `TopOrganizeId` demo = org DY
  `6d5752a7-234a-403e-aa1c-df8b45d3469f` như seed ZZFAKE139;
  parent verify `BusinessConfig:Top_OrganizeId` của BaseAPI
  demo khớp trước khi chạy (lệch thì login `ZZFAKE_ROOT` sẽ
  không thấy user — sửa `@org` trong script, không sửa code).
- Phiên fake đã cấp còn hiệu lực tới hết session kể cả khi
  tài khoản bị khóa/xóa giữa chừng (như cờ root thật trong
  session); tắt env có hiệu lực ngay ở gate BFF vì env đọc
  mỗi request. A403 vẫn cần root thật.

### dot-2831 (review150 slice1): panel không mở r149 — chẩn đoán + sửa

R149: grant149 cấp menu/button, fake login OK, menu có quyền
nhưng `/to-chuc/nut-chuc-nang` không nút Ủy quyền, 0 POST panel.
Chẩn đoán dot-2831 (không login, SELECT/Redis đọc 3 trường danh
tính, không in token): operator Redis SSO (PascalCase) và BFF
session (camelCase) đều khớp marker seed đầy đủ
(userId `14200000-…0001`, userCode `ZZFAKE_ROOT`, userName chứa
ZZFAKE), DB `Sys_User`/`Sys_Staff` khớp, bundle page đọc
`process.env` runtime, `staging.sh` export env demo. Mắt xích
không quan sát được: env trong process page server (driver parse
`/api/auth/session` sai shape `user.*`, banner không lưu khi
assert ném) và bước chọn menu tay để nạp lưới (gốc
`ModuleButton/Index.cshtml` tự nạp `GetGridJson?moduleId=`).
Sửa fail-closed: env trim như `sessionSecret` dot-2801
(`'1'` đệm trắng/CRLF vẫn bật tường minh, `'true'`/thiếu vẫn
tắt), `fakeRootPanelState` 3 mức + banner khóa tường minh khi
marker có mà env tắt, `/api/auth/session` trả
`fakeRootMarker`/`fakeRootDemoEnabled` của chính phiên, page
nhận `?moduleId=` hợp lệ và client tự nạp lưới như gốc.
Web-check r150: seed grant149 lại, login fake 1 lần, assert
session `user.userCode/userName/userId` + 2 cờ, mở
`/to-chuc/nut-chuc-nang?moduleId=2`, panel test2
toggle/AuthAll/CancelAll đảo ngược; banner env-off xuất hiện
thì lỗi ở env process staging, không phải marker.

### dot-2837 (review151 slice1): lưới 0 nút r150 — chẩn đoán + phạm vi đọc fake

R150: marker/banner/grant ItemType2 đủ nhưng driver chọn module
2 rồi 39 menu đều `auth_btn_count=0`, kết luận cũ "quyền đọc
lưới chưa đủ". Chẩn đoán dot-2837 bác giả thuyết đó bằng chứng
thật: SQL `GetMenuButtonListByTopOrg` moduleId=2 trả 3 nút
(12/test2/testtttttt) bất kể TopOrganizeId (union nhánh hai trả
mọi nút chưa mở cho cơ sở), probe svc-envelope đúng identity
ZZFAKE_ROOT qua HOSP.API 5333 trả code 10000 rows=3 gồm test2
(trước và sau deploy dot-2833 hub ticket), tree menu 47 gồm Id
'2', schema BFF/parser client nhận 3 dòng thật. Gốc còn lại:
driver chờ 2,5s/menu dưới tải (call BFF r150 cách nhau 5-8s),
load module 2 bị token hủy khi chọn menu kế, menu cuối legit
0 nút. Sửa least-privilege + quan sát được:
`fakeRootReadScopeDecision` (lib/module-button-isroot-fake) —
seeded-fake + env demo chỉ đọc lưới module '2', form nút test2
(`c4f91a9b-…a40a`), cây cơ sở test2 authType=modulebutton;
ngoài phạm vi BFF 403 `FORBIDDEN_FAKE_ROOT_SCOPE` + audit
denied_403 trước upstream, user thật/env tắt không đổi.
Web-check r151: seed grant149, login fake 1 lần, goto thẳng
`/to-chuc/nut-chuc-nang?moduleId=2` (dot-2831 tự nạp), CHỜ nhãn
`module-button-count` = "Tổng 3 nút chức năng" (không chờ cố
định 2,5s, không lang thang menu), rồi panel test2
toggle/AuthAll/CancelAll đảo ngược desktop+mobile, khóa lại +
cleanup grant149. Chọn menu khác bằng fake nay hiện lỗi 403
tường minh — đó là hành vi đúng, không phải lưới rỗng.

### dot-2850 (review153 slice1): phạm vi GHI fake khóa đúng nút test2

Audit đường lưu panel sau dot-2843 (lưới module2 nạp được):
đọc fake đã khóa đúng test2 (dot-2837) nhưng ghi fake chỉ xét
action — `ZZFAKE_ROOT` gọi thẳng BFF
Update/AuthAll/CancelAll với `keyValue` của bất kỳ nút thật
nào cũng qua gate root, xóa/thay ủy quyền cơ sở nút thật,
vượt phạm vi ZZFAKE đảo ngược của live-check A111/A113. Nay
`fakeRootWriteScopeDecision` gương phạm vi đọc: seeded-fake +
env demo chỉ ghi đúng `keyValue` test2 nguyên văn (alias
`id`/đệm trắng/hoa-thường lệch/thiếu đều ngoài phạm vi),
enforce ở cả `authorizeModuleButtonWrite`, `authority.ts`
(payload qua `RootAuthorityOptions`) và dispatch BFF (403
`FORBIDDEN_FAKE_ROOT_SCOPE` + audit denied_403 trước
validator/upstream). Root thật ghi mọi nút không đổi; env
tắt/user thật không đổi; RoleAuthorize ghi qua
Role_SubmitForm/DeleteForm/SubmitRoleUser vẫn admin-only,
fake không thành admin. Web-check r153: panel test2
toggle/AuthAll/CancelAll đảo ngược desktop+mobile như kế
hoạch, kèm probe truly-invalid ghi nút khác bằng fake phải
403 phạm vi + 0 POST upstream/0 đổi counts (không dùng nút
thật làm đích ghi thành công).

### dot-2858 (review154 slice3): A403 Form — fake chỉ sửa đúng nút test2 ghim danh tính

A111/A113 đã promote live r153; A403 ModuleButton/Form còn
PARTIAL vì fake bị cấm hẳn Submit/Delete (dot-2778) và UI
không hiện Sửa cho fake — không đường live-check ghi đảo
ngược ngoài root thật (không tồn tại ở demo). Senior approve
least-privilege như dot-2850: `FAKE_ROOT_FORM_ACTIONS` chỉ
`ModuleButton_SubmitForm` sửa đúng nút test2 — `keyValue`
nguyên văn (không alias `id`, không tạo mới), entity đúng
trường Form.cshtml gốc, ghim `ModuleId='2'`, `Code='test2'`,
`zt` bật (không chuyển menu/đổi mã/tắt nút grant), Name bắt
buộc, trường lạ/alias hoa-thường fail-closed. `DeleteForm`
ngoài grant (403 `FORBIDDEN_FAKE_ROOT_SCOPE` + audit, xóa
test2 phá grant149 không đảo ngược nguyên Id). Enforce 3 lớp
`fakeRootWriteScopeDecision` + `authority.ts` + dispatch BFF
(403/audit trước validator/upstream, qua gate audit
`allowed_fake_root_demo`); UI chỉ hiện Sửa trên dòng/chi tiết
test2, ô Mã readOnly + Hiệu lực disabled cho fake, không
Tạo/Xóa. Web-check r154: seed grant149, login fake 1 lần,
goto `?moduleId=2`, Sửa test2 đổi Tên/Mô tả kèm dấu ZZFAKE
lưu desktop+mobile rồi khôi phục nguyên trạng, probe
truly-invalid tạo mới/xóa/sửa nút khác bằng fake phải 403
phạm vi + counts không đổi, khóa lại + cleanup grant149.

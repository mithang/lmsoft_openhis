# X-34 — Deletion inventory Web MVC HOSP.Web (verify r167 superset dot-2954/2955/2956/2958, hợp nhất r168 dot-2960)

> Base V2.2 `839c75502`, ma trận 460/461 (chỉ X-34 PARTIAL);
> r166 tại `cb6fb5c79` (dot-2947), r165 tại `4144ac0a8`
> (dot-2936), r164 tại `92bb3d169` (dot-2929).
> **KHÔNG xóa gì trong slice này.** Xóa thật
> chỉ parent thực thi khi ma trận hiệu dụng 461/461 + parent verify
> (luật 2026-12-22). X-34 giữ PARTIAL, không tự promote.
> Nguồn máy đọc: `scripts/x34-deletion-dry-run.mjs`
> (`--check` / `--plan` / `--checklist` / `--freeze` / `--keep` / `--json`),
> manifest đóng băng `docs/x34-freeze-manifest.json`, chi tiết lịch
> sử r159–r163 trong `docs/test-deploy-matrix.md`.

## Đính chính dot-3021 — freeze 39 hậu-xóa, parity derived 0

Base `3345d69db` hậu-xóa: 39 parity-read base-web 37 + pds 2
đã freeze sang snapshot `fixtures/x34-web-snapshot` (64
literal code), derived parity-read **0** cả 3 app, derived
entries 83 comment-only (base-hosp 76/base-web 7/pds 0),
unit 39/39 PASS ENOENT=0, evaluator READY (G1-freeze PASS).
Manifest 115 giữ archive lịch sử, sha không đổi; stale lock
evaluator/dry-run/freeze-verify đã sửa. Chi tiết
`docs/dot3021-x34-freeze39-postdelete.md`. Các mục dưới là
lịch sử trước freeze 39.

## Đính chính dot-3016 — freeze snapshot base-hosp, parity còn 39

Base `2cd7ce9de`: 96 parity-read base-hosp + count-inventory
đã freeze sang snapshot `fixtures/x34-web-snapshot` (309 file,
hash ở `fixtures/x34-web-snapshot-manifest.json`), parity
base-hosp còn **0**. Manifest hiện hành **115 = 39 parity-read**
(base-web 37/pds 2; direct 1/indirect 38; 30 subpath, literal
missing 0) **+ 76 comment-only**; `freezeTestsBaseHosp=76`;
sha256 canonical
`2dbdc66e46ace2912a9a22aa16b45d52b541d61eff57fe0dc9d34e0b3a7ec73a`.
Dry-run `--check` exit 0 drift/missing rỗng (kèm khôi phục
EXPECTED launcher `apiLauncherStaleNet6=0`,
`apiLauncherStaleNet6Files=0`, `apiLauncherNet8Refs=1`).
Còn freeze 39 parity-read base-web/pds trước xóa; X-34 giữ
PARTIAL 460/461 mục, không tự promote, KHÔNG xóa MVC.

## Đính chính r169 (dot-2969) — freeze 153, dry-run xanh trở lại

Tại base V2.2 `d9e31c2a5` dry-run `--check` đỏ (exit 1) với
5 dòng drift, làm đỏ 3 mục test dot2961. Chẩn đoán: **kỳ vọng
stale, không phải drift nguy hiểm** — slice anh em dot-2962
(merge `b9b3ee819`, sau dot-2961 `99fa0622a`) thêm test
`dot2962-basehosp-review168-ualogin-login-blocker.test.ts`
nhắc tên cây Web đúng 1 lần trong comment header, không đọc
file gốc nào (comment-only, không vỡ khi xóa MVC). Số thật
hiện tại, thay cho mọi số freeze 152/18 ở các mục lịch sử
dưới đây: **153 = 134 parity-read** (base-hosp 95/base-web
37/pds 2; direct 13/indirect 121; 78 subpath, literal
missing 0) **+ 19 comment-only**; `freezeTestsBaseHosp=114`;
manifest 153 entry (thêm entry comment-only dot2962), sha256
canonical
`514d543af761d05853accda257cd0c269832dc8fffd78fab315ede722d90383c`,
trường `base` giữ `986cb168e` là mốc đóng băng gốc. EXPECTED
+ manifest + chuỗi FREEZE hiện hành trong script đã cập nhật
cùng lúc; dry-run `--check` exit 0, drift/missing rỗng,
KEEP/FREEZE missing 0. **KHÔNG xóa gì**; X-34 giữ PARTIAL,
không tự promote, ma trận 460/461 mục, còn 1 PARTIAL X-34,
vòng 169, delta 0 mục. Lock test lịch sử chốt cứng 152/18/113
(dot2903/2910/2918/2929/2936/2947/2955/2956/2958/2965) đã
stale từ merge dot2962 — parent/slice sở hữu các file đó cập
nhật kỳ vọng 153/19/114, slice này không sửa ngoài phạm vi.

## Đính chính r170 (dot-2978) — blocker UALogin stale, pack Pha 2 sai SDK

Tại base `cdfde5052` dry-run `--check` exit 0 nhưng vẫn in
BLOCKER "Next chưa có legacy route `/Login/UALogin`" — **stale**:
route đã wired r168 dot-2962 (middleware
`resolveLegacyLoginAction` → rewrite `/api/auth/sso-adopt`,
token GUID + đích validate) và audit r169 dot-2967 (binding
query case-insensitive). Bộ dò cũ tìm literal
`'/Login/UALogin'` trong `legacy-route-redirects.ts` (0 lần,
implementation không chứa literal đó) nên blocker không bao
giờ tắt. Nay dry-run dò wiring máy-đọc 4 dấu (resolver +
`getUaLoginParam` + nhánh `ualogin` middleware + handler
sso-adopt), chốt `legacyUaLoginWired=1` vào EXPECTED (lệch =
drift, `--check` exit 1); blocker 2 đổi thành việc thật còn
lại: parent live-verify tile SSO sau repoint host. Số blocker
giữ 4, plan 24, freeze 153 không đổi. Đồng thời pack Pha 2
sửa SDK `~/workspace/dotnet8` + bỏ gate build toàn sln (trái
`API_PROOF_PLAN` r167). **KHÔNG xóa gì**; X-34 PARTIAL,
460/461 mục, vòng 170, delta 0.

## Đính chính r171 (dot-2984) — dry-run đỏ sau merge dot-2975

Tại base `512edaccb` dry-run `--check` exit 1 với 3 DRIFT
(missing ref tile + missing plan REPOINT SSO host/tile) —
**kỳ vọng stale, không phải drift nguy hiểm**: dot-2975
(r170, merge `15ed211db`) đã thực thi 2/4 REPOINT — SSO
`SiteBaseHospWebHost` `http://127.0.0.1:5233/` →
`http://127.0.0.1:3533/` (giữ slash cuối +
`AppAPIHostName="HOSP"`) và tile HOSP web-sso bỏ
`dotnetUrl` 5233 chỉ còn `nextUrl` Next `/login` — nhưng
needle plan/ref trong dry-run còn chờ trạng thái trước
repoint (các dòng R1/R2 và bảng REPOINT bên dưới là mốc
trước dot-2975). Nay needle chốt trạng thái sau repoint,
thêm `ssoHostRepointed=1`/`ssoTileRepointed=1` vào
EXPECTED dò máy-đọc fail-closed (quay lại 5233 = drift,
`--check` exit 1); REPOINT giữ 4, plan 24, blocker 4,
guard allowlist/HO71/API nguyên. Blocker còn lại: parent
live-verify tile/host đã repoint; URL production/menu
DB/mobile `dotNetPort`/nginx comment chưa repoint.
**KHÔNG xóa gì**; X-34 PARTIAL, 460/461 mục, vòng 171,
delta 0.

## Rà r172 (dot-2993) — mobile `dotNetPort` + nginx/launcher gate

Base V2.2 `3211aeb54`, 460/461 mục, còn X-34 PARTIAL, vòng
172, delta 0 mục. Quy trình 6 bước: Planning (quét
`5233`/`dotNetPort` trong mobile, `proxy/`, `nextjs/deploy/`,
launcher/`setup.sh`/compose tại base) → Review (senior tự
approve: phân loại dưới; **không** thực thi REPOINT
mobile/nginx trong slice này — lý do fail-closed dưới; chỉ
sửa comment config an toàn không đổi needle/upstream) →
Development (mục này + comment `proxy/nginx.conf` +
comment `run-base-api.sh:2` + lock test dot2993) → Testing
(targeted vitest + eslint + dry-run `--check`) → Review
(đối chiếu file:dòng bằng grep tại base) → Publishing
(commit local chờ parent; không merge/push/xóa MVC/deploy/
login, HO71 không đụng). Không sửa dry-run/parent-verify,
freeze manifest, middleware, mobile app logic.

### Phân loại DELETE / REPOINT / KEEP (file:dòng tại `3211aeb54`)

| Loại | Ref | Kết luận |
|---|---|---|
| REPOINT | `nextjs/apps/mobile/src/features/base/module.ts:14` `dotNetPort: 5233` (+ comment `:2` Base HOSP 5233) | Metadata shell, không phải kết nối (chứng minh dưới); parent gỡ cùng type/test |
| REPOINT | `nextjs/apps/mobile/src/lib/modules.ts:30` `dotNetPort: number` bắt buộc | Phải thành optional (hoặc gỡ field toàn bộ) cùng lúc, chỉ xóa giá trị base là lỗi type |
| REPOINT | `nextjs/apps/mobile/src/lib/__tests__/modules.test.ts:17` expect base 5233 | Sửa/bỏ expect cùng commit mobile |
| REPOINT | `proxy/nginx.conf:4` comment `Base HOSP 5233` | Chỉ comment; 0 upstream/location/`proxy_pass` tới 5233 (upstream thật: `next_sample` 3000, `dotnet_sso` 5208, `dotnet_mrqc` 5220) |
| DELETE | `run-base-hosp.sh:2,8,11,14`; `run-hosp-stg.sh:3,12,29` | Launcher Web MVC nguyên file — parent xóa cùng lệnh xóa, rà cron/watchdog ngoài repo trước |
| DELETE | `setup.sh:76` `ALL_PORTS` chứa 5233, `setup.sh:316` mô tả; `docker-compose.yml:359-382` service `basehosp` (5233 tại 367/372/374/377); `DOCKER-SETUP.md:119` | Đã trong plan DELETE 8 entry; không sửa lẻ trong slice này |
| KEEP | `nextjs/apps/mobile/src/features/base/module.ts:15` `apiPort: 5333`; 8 module mobile còn lại `dotNetPort` 5220/5221/5231/5232/5234-5237 | API HOSP giữ; portal khác chưa tới lượt xóa Web |
| KEEP | `nextjs/deploy/run-next-portal.sh:26` web-base-hosp 3533; `nextjs/deploy/recovery-next.sh:33,37`; `nextjs/deploy/README.md:17`; `nextjs/deploy/systemd/openhis-next@.service` (ExecStart launcher Next, 0 ref 5233); `docs/operations/proxy-parallel.md` (0 ref 5233) | Đường Next thay thế đã đúng cổng, không repoint |
| KEEP | `run-base-api.sh` API 5333 (cd HOSP.API, `ASPNETCORE_URLS` 5333) | Giữ; slice này chỉ sửa comment `:2` `web` → `API` cho đúng bản chất, không đổi lệnh/cổng/DLL stale net6.0 (parent vẫn phải sửa trước deploy hậu-xóa) |

Chứng minh mobile không mở cổng chết: `dotNetPort` xuất
hiện đúng 19 lần trong `nextjs/apps/mobile/src` = 9 định
nghĩa module + 1 khai báo type + 9 expect test; consumer
runtime ngoài định nghĩa/type/test = **0** (không UI, fetch,
URL hay navigation nào đọc field này). Rủi ro còn lại là
metadata/test sai sau xóa, không phải mobile gọi 5233.

### Vì sao chưa thực thi REPOINT mobile/nginx tại r172

Cả hai ref đều là needle sống trong dry-run
(`REPOINT_REFS` + plan R3/R4): sửa mobile/nginx mà không
sửa needle cùng lúc sẽ làm `--check` đỏ missing/drift —
đúng sự cố dot-2975 → r171 phải đính chính. Slice này bị
cấm sửa dry-run và mobile logic ngoài config, nên senior
quyết định không tạo gate đỏ mới. Thay vào đó
`proxy/nginx.conf` được thêm comment X-34 ghi rõ Next
3533 là thay thế, 5233 chỉ là comment lịch sử, cấm thêm
upstream 5233 — giữ nguyên needle `Base HOSP 5233` nên
dry-run vẫn xanh. Parent thực thi **atomic một commit**:
(1) mobile type optional + gỡ `dotNetPort` base + sửa
test `:17`; (2) bỏ 5233 khỏi comment nginx; (3) cập nhật
needle/EXPECTED dry-run sang trạng thái sau repoint
(fail-closed quay lại 5233); rồi `--check` exit 0 +
test mobile + `nginx -t` conf mẫu. **KHÔNG xóa gì**;
X-34 giữ PARTIAL, không tự promote.

## Ra r173 (dot-3000) — REPOINT mobile/nginx da thuc thi

Base V2.2 `56b6f4ed8`, 460/461 muc, chi con X-34 PARTIAL,
vong 173. REPOINT mobile/nginx da thuc thi that (khong xoa
MVC): `dotNetPort` trong mobile `lib/modules.ts` thanh
optional, module base go gia tri cong Web MVC cu + comment
(giu `apiPort: 5333`), test modules khoa base
`dotNetPort` undefined + api 5333, 8 module khac giu nguyen
cong, `proxy/nginx.conf` bo comment cong cu (upstream that
3000/5208/5220 giu nguyen, 0 upstream/location tro cong cu).
Lock: `tests/unit/dot3000-*.test.ts` FAIL-on-base 4/4 truoc
khi sua. Residual cho parent cung merge: cap nhat needle/
EXPECTED dry-run R3/R4 sang trang thai sau repoint
(fail-closed quay lai cong cu) roi `--check` exit 0 — slice
nay khong dung dry-run/evaluator/freeze/launcher. X-34 giu
PARTIAL, khong tu promote, khong xoa MVC.

## Gate r173 slice2 (dot-3001) — dry-run REPOINT mobile/nginx sau slice1

Base V2.2 `56b6f4ed8`, 460/461 mục, chỉ X-34 PARTIAL còn
lại, vòng 173, delta 0 mục. Quy trình 6 bước: Planning
(r172 dot-2993 đã chốt kế hoạch atomic: mobile type
optional + gỡ `dotNetPort` base + sửa test, bỏ 5233 khỏi
comment nginx, cập nhật needle dry-run; vòng 173 chia
slice1 dot-3000 thực thi mobile/nginx, slice2 dot-3001 này
chỉ cập nhật gate) → Review (senior tự approve: gate dò
ngữ nghĩa fail-closed thay vì needle câu chữ của slice1 —
`mobileRepointed=1` khi `module.ts` không còn `5233` và
còn `apiPort: 5333`; `nginxRepointed=1` khi `nginx.conf`
không còn `5233` và còn dấu Next `3533`; needle REPOINT
ref/plan của 2 file thành needle vắng-mặt `!5233`
(present = file không chứa 5233, dòng vi phạm được liệt
kê); quay lại 5233 ở bất kỳ đâu trong 2 file, kể cả
comment lịch sử, là drift/missing `--check` exit 1; xóa
trắng file/mất neo 5333/3533 không PASS giả) → Development
(script dry-run + lock test dot3001 + mục này; không đụng
mobile/nginx/evaluator/freeze/launcher/Shell) → Testing
(detector synthetic trước/sau/quay-lại + dry-run
`--json --check` đúng trạng thái + targeted vitest +
eslint) → Review (đối chiếu trạng thái branch dưới) →
Publishing (commit local chờ parent; không
merge/push/xóa MVC/login/build, HO71 không đụng).
**KHÔNG xóa gì**; X-34 giữ PARTIAL, không tự promote.

Trạng thái hiện tại của branch slice2 (chưa merge slice1
dot-3000): mobile `dotNetPort: 5233` + comment 5233 và
nginx comment `Base HOSP 5233` còn nguyên tại base, nên
dry-run `--check` **đỏ đúng thiết kế**: exit 1 với đúng 2
drift (`mobileRepointed`/`nginxRepointed` expected 1 got
0) + 4 missing needle `!5233` (2 ref + 2 plan), không
drift lạ nào khác; blocker 2 in "REPOINT chưa đủ 4/4".
Parent merge slice1 + slice2 cùng vòng 173 (slice1 gỡ
5233 khỏi cả 2 file, giữ `apiPort: 5333` + dấu `3533`)
thì `--check` exit 0, blocker 2 chuyển "REPOINT 4/4 đã
xong, không còn là blocker". Nếu slice1 còn sót 5233 lịch
sử trong comment thì gate đỏ là đúng — bỏ nốt, không nới
needle. Plan giữ 24 entry (DELETE 8/REPOINT 4/DB-REPOINT
2/DB-KEEP 1/KEEP 7/FREEZE 2), blocker 4, freeze 153,
allowlist/HO71/API guard, arg lạ exit 2 nguyên. Residual
sau REPOINT 4/4: freeze thật 134 parity-read +
count-inventory, URL production + menu DB repoint —
việc parent trước lệnh xóa.

## Hợp nhất superset r174 (dot-3006) — khôi phục mục dot-3000 bị union nuốt

Base V2.2 `6dac41850`, 460/461 mục, chỉ X-34 PARTIAL còn
lại, vòng 174, delta 0 mục. Quy trình 6 bước: Planning
(union merge r173 `7170de085` giữ mục dot-3001, nuốt mục
dot-3000 cùng vị trí chèn nên dot3000 đỏ; đồng thời merge
dot-3003 làm dot3001/dot3002 đỏ: test dot3003 chứa literal
tên cây Web nên thành freeze entry thứ 154 ngoài manifest
153, và launcher API đã sửa net8.0 nhưng EXPECTED dry-run
còn chốt stale net6.0) → Review (senior tự approve: khôi
phục nguyên văn mục dot-3000 từ `efac2da70` ngay trước mục
dot-3001, không sửa test dot3000/3001/3002 để né; tách
chuỗi literal trong test dot3003 giữ nguyên assertion để
freeze trở lại đúng 153 entry/hash đã chốt; cập nhật
EXPECTED dry-run theo launcher thật sau dot-3003:
`apiLauncherStaleNet6=0`, `apiLauncherStaleNet6Files=0`,
`apiLauncherNet8Refs=1`, quay lại net6.0 là drift exit 1)
→ Development (mục này + mục dot-3000 khôi phục + tách
chuỗi dot3003 + EXPECTED/header dry-run + lock dot3006;
không đụng mobile/nginx/launcher/evaluator/Shell) →
Testing (FAIL-on-base 3 file/5 test đỏ trước khi sửa,
targeted dot3000+3001+3002+3006 + dot3003, dry-run
`--check` + freeze-verify `--check` exit 0, eslint file
chạm) → Review (superset: cả hai mục r173 slice1+slice2
cùng tồn tại đúng thứ tự, freeze 153/hash không đổi,
blocker 4/plan 24 nguyên) → Publishing (commit local chờ
parent; không merge/push/xóa MVC/deploy/login/build,
HO71 không đụng). **KHÔNG xóa gì**; X-34 giữ PARTIAL,
không tự promote. Residual: test cũ dot2936/dot2947 còn
khóa số launcher stale r165/r166 (đỏ từ sau dot-3003,
ngoài allowed-path slice này, parent xử lý khi recount);
freeze thật + count-inventory + URL production/menu DB
vẫn là việc parent trước lệnh xóa.

## Quy trình 6 bước (senior tự approve)

1. **Planning** — kiểm kê lại tại `92bb3d169`: cây project/solution/
   docker/launcher/SSO host/menu + freeze parity tests; bổ sung
   chứng minh API build độc lập về mặt tham chiếu (r159–r163 mới
   kiểm `ProjectReference` literal `HOSP.Web.csproj` trong csproj).
2. **Review (senior tự approve)** — quyết định: (a) đóng bao tham
   chiếu đệ quy từ HOSP.API (ProjectReference + HintPath +
   PackageReference) thay vì grep một lớp; (b) quét ref sống chưa
   phân loại ngoài danh sách đã biết để nhóm HISTORICAL (55 file trước slice này)
   không giấu launcher/docker/SSO/menu mới; (c) không build .NET
   trong slice (RAM/chia sẻ stack) — độc lập tham chiếu là điều
   kiện cần, build API-only hậu-xóa vẫn là mục checklist parent.
3. **Development** — mở rộng dry-run (chỉ đọc) + tài liệu này + mục
   r164 trong ma trận + lock test dot2929.
4. **Testing** — dry-run `--check` exit 0; targeted vitest lock
   test dot2929 + dot2918/dot2910/dot2903/dot2548; eslint targeted.
5. **Review** — đối chiếu số đếm với filesystem/git thật, không
   sửa EXPECTED cho khớp nếu chưa giải thích được lệch.
6. **Publishing** — commit local trên branch slice, chờ parent
   merge/push; worker không xóa MVC, không merge/push/login.

## Inventory tại r164 (dry-run `--check` exit 0, drift/missing = 0)

| Nhóm | Số | Chi tiết |
|---|---:|---|
| DELETE cây Web | 309 file | `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/` — Views 132, Areas 74, Controllers 52, wwwroot 37, Shims 5, Hubs 2, Helpers 2, Configs 1, Models 1, csproj/Program.cs/appsettings.json (net6.0, cổng 5233) |
| DELETE ref | 7 file | sln Base (GUID `{09F67705-2AE3-4ECD-9556-37E430771A7A}` + 4 dòng platform), `docker-compose.yml` service `basehosp` (giữ `hospapi` 5333), `run-base-hosp.sh`, `run-hosp-stg.sh`, `setup.sh` bỏ 5233 khỏi `ALL_PORTS`, `scripts/redesign/sync-assets.sh` 2 dòng, `DOCKER-SETUP.md` dòng `basehosp` |
| REPOINT | 4 ref | SSO `SiteBaseHospWebHost` (`Newtouch.HIS.SSO/HIS.SSO/appsettings.json`, giá trị `http://127.0.0.1:5233/` → URL Next; giữ key + `AppAPIHostName="HOSP"` vì reflection `GetUALoginAddres`), web-sso tile bỏ `dotnetUrl` 5233, mobile `dotNetPort: 5233` + test modules, comment `proxy/nginx.conf` |
| DB-REPOINT | 2 | `Sys_Application.Host` app HOSP (giữ dòng app/menu/quyền, chỉ repoint Host chứa `:5233`), `Sys_ShortcutMenu` AppId/MenuUrl trỏ 5233 — SELECT kiểm, backup/rollback SQL riêng, parent chạy DB thật |
| DB-KEEP | 1 | `Sys_Module.UrlAddress` + `Sys_App_Modules` giữ nguyên (Next dynamic menu đã map) |
| KEEP | 7 | HOSP.API 38 file net8.0/5333 (gồm NoticeHub + ticket verifier Next đang dùng), Infrastructure 348, Base.Web 138/5238, `BusinessConfig.SiteBaseHospWebHost`, AppId `newtouch.base.web` trong Next BFF (menu/notice — không gỡ đăng ký app/menu DB), `his-dll-common/Net6`, Next web-base-hosp 3533 |
| FREEZE | 152 test | 134 parity-read (base-hosp 95/base-web 37/pds 2; direct 13/indirect 121; 78 subpath, literal missing 0) + 18 comment-only; manifest hash `04ec3a5e…` khớp; cộng `scripts/count-inventory.mjs` |
| HISTORICAL | 56 file | comment/docs/script shot cũ nhắc HOSP.Web/`:5233`, không chặn xóa (gồm chính tài liệu này) — và r164 chứng minh không ref sống nào trốn trong nhóm này (dưới) |

Plan thực thi 24 entry (DELETE 8/REPOINT 4/DB-REPOINT 2/DB-KEEP 1/
KEEP 7/FREEZE 2) + 9 rủi ro + checklist parent 8 mục: in bằng
`--plan`/`--checklist`, mỗi entry kèm `file:dòng` tính động.

## Chứng minh API độc lập về tham chiếu — API closure (mới r164)

Đóng bao build từ `Newtouch.HIS.Base.HOSP.API.csproj`:

- **2 project** trong bao: HOSP.API → `Newtouch.HIS.Base.Infrastructure`
  (ProjectReference duy nhất, đệ quy dừng ở Infrastructure — không
  ProjectReference tiếp).
- **15 HintPath** (API 11 + Infrastructure 4), rút gọn 11 DLL duy
  nhất, tất cả dưới `his-dll-common/Net6/` (Framework.Web,
  Lib.Framework, Lib.Base, Lib.Redis, Lib.Services, Base.Domain,
  Base.DomainService, Base.Repository, Lib.DataBaseSvr,
  DrgGroup.chs_drg_11, DrgGroup.wuhan_2022) — không DLL nào lấy
  từ cây Web/bin của Web.
- **22 PackageReference** (API 18 + Infrastructure 4) — NuGet,
  không phụ thuộc cây Web.
- **Chạm cây Web trong bao: 0** (project lẫn HintPath).
- Toàn repo: **1 solution** chạm Web (`Newtouch.HIS.Base.sln`,
  đúng entry DELETE), **0 csproj sống** (ngoài comment XML) chứa
  `HOSP.Web`, **0 ProjectReference** tới Web.
- **Ref sống chưa phân loại: 0** — quét file code/config/launcher/
  docker/SSO/SQL ngoài cây Web/test/danh sách đã biết, dòng
  không-comment chứa `HOSP.Web` hoặc `5233`. Lần quét đầu ra 7
  dương tính giả, đã phân loại từng file: comment XML nhiều dòng
  trong Infrastructure.csproj, comment `/**` trong
  BaseCrudClient.tsx, test mobile `__tests__` (đã có trong plan
  REPOINT), 4 file SQL dịch DB mà `5233` là mảnh GUID — không
  phải cổng. Bộ quét đã sửa đúng các trường hợp này (bỏ comment
  XML, nhận `/**`, SQL chỉ tính `:5233`), không nới số chốt.
- **SQL menu trỏ cổng Web: 0** — file `.sql` nhắc
  `Sys_Application`/`Sys_ShortcutMenu`/`Sys_Module` trong repo chỉ
  dịch Name, không seed Host/MenuUrl chứa `:5233`; repoint menu
  vẫn là việc DB thật của parent (DB-REPOINT trên).

Kết luận tham chiếu: xóa cây Web + 7 ref DELETE không làm mất
đầu vào build nào của HOSP.API/Infrastructure. Đây là điều kiện
cần; điều kiện đủ còn checklist parent (build API + sln Base
hậu-xóa, probe API/Next/menu/notice, freeze ENOENT=0).

## Freeze parity tests

152 test nhắc cây Web đã đóng băng trong
`docs/x34-freeze-manifest.json` (base `986cb168e`, sha256 canonical
`04ec3a5e875bb8dad11041c0570c7523324660711175cc2def6f1b216a5018c6`,
khớp inventory thật tại r164). Trước lệnh xóa parent phải freeze
thật 134 parity-read + `count-inventory.mjs` (fixture snapshot
hoặc assert nguồn Next), thử vắng Web trong worktree parent:
unit 3 app PASS, ENOENT=0; 18 comment-only giữ nguyên.

## Verify r165 tại `4144ac0a8` + đóng bao runtime/config API-only (dot-2936)

Quy trình 6 bước: Planning (kiểm kê lại manifest/checklist/đường
dẫn Web MVC/solution/docker/launcher/SSO/menu tại base mới; diff
`92bb3d169..4144ac0a8` không chạm cây .NET/docker/SSO/mobile/
web-sso/proxy) → Review (senior tự approve: bổ sung đóng bao
runtime/config ngoài closure build r164, vẫn không build/xóa/
login trong slice) → Development (dry-run thêm 11 số chốt r165 +
mục này + lock test dot2936) → Testing (dry-run `--check` exit 0
drift/missing 0; targeted vitest + eslint) → Review (số đối
chiếu git grep/filesystem thật) → Publishing (commit local chờ
parent; không merge/push/xóa MVC/deploy).

Kết quả mới, tất cả chỉ đọc:

- **Drift 0 tại base mới**: cây Web 309/API 38/Infra 348/Base.Web
  138, freeze 152 = 134 parity-read + 18 comment-only, manifest
  hash khớp, plan 24 entry đủ needle, checklist 8, blocker 4.
- **Ref sống trong cây API+Infrastructure chạm Web: 0** (bỏ
  comment XML/C#; Infrastructure.csproj chỉ nhắc trong comment
  lịch sử NX3) — runtime API không đọc/gọi cây Web.
- **Build config toàn cục: 0** file `Directory.Build.props/
  targets`, `Directory.Packages.props`, `global.json`,
  `nuget.config` trong repo — không cơ chế build ngầm buộc API
  vào Web; closure cũng không `InternalsVisibleTo`.
- **Dockerfile chạm Web: 0** — compose dùng `docker/
  Dockerfile.app` generic + arg `PROJECT`; service `hospapi`
  (PROJECT HOSP.API, `ASPNETCORE_URLS http://+:5333`, profile
  `all`) độc lập với service `basehosp` bị xóa, không
  `depends_on` lẫn nhau.
- **Launcher API riêng có**: `run-base-api.sh` cd cây HOSP.API,
  `ASPNETCORE_URLS=http://127.0.0.1:5333` — giữ khi xóa
  `run-base-hosp.sh`/`run-hosp-stg.sh`. **Cảnh báo stale**:
  launcher còn trỏ `bin/Release/net6.0/Newtouch.HIS.Base.HOSP.
  API.dll` trong khi API đã net8.0 — ngoài allowed-path slice
  này, parent sửa/verify run-copy trước lệnh xóa (dry-run đếm
  `apiLauncherStaleNet6=1` để không trôi).
- **Khóa config chỉ-Web có: 2** — `EnableMultipleLoginLimit`,
  `MultipleLoginLimit_Count` có trong appsettings Web, không có
  trong appsettings API; Lib `OperatorProvider` đọc khóa này
  nhưng SSO appsettings vẫn giữ, API dùng mặc định — xóa Web
  không mất khóa API cần. Mọi khóa còn lại API đã có bản riêng.
- **SSO host key**: `SiteBaseHospWebHost` chỉ ở 1 file
  (`HIS.SSO/appsettings.json`, 2 lần: URL `:5233` + AppAPIHostName
  `"HOSP"` cho reflection) — không bản Development/BaseAPI giấu
  host thứ hai; repoint vẫn đúng 1 chỗ như plan.
- **Next src**: 24 file nhắc cây Web, tất cả comment parity,
  dòng code thật chứa literal = 0 — xóa Web không vỡ runtime
  Next (chỉ test parity-read ở FREEZE mới vỡ ENOENT).
- API entry tự đứng: `Program.cs` `UseUrls(ASPNETCORE_URLS ??
  http://127.0.0.1:5333)`, `MapHub<NoticeHub>("/signalr")`,
  `MapControllers()` — không phụ thuộc host/config của Web.

Kết luận r165: về tham chiếu build (r164) lẫn runtime/config
(r165), API-only sau xóa vẫn build/run theo lý thuyết; điều
kiện đủ vẫn là checklist parent hậu-xóa (build API + sln Base,
probe API/Next/menu/notice, freeze ENOENT=0) khi 461/461.
X-34 giữ PARTIAL, không tự promote.

## Verify r166 tại `cb6fb5c79` — drift 0 so r165 (dot-2947)

Quy trình 6 bước: Planning (re-verify freeze manifest/parity
test freeze/AppId/launcher API net6.0 tại base mới; diff
`4144ac0a8..cb6fb5c79` chỉ 19 file Next web-base-hosp, 0 file
cây .NET/docker/SSO/mobile/web-sso/proxy/launcher) → Review
(senior tự approve: không drift số đếm thì không sửa EXPECTED/
manifest cho khớp; chỉ bổ sung chốt AppId/launcher/manifest
entry còn thiếu + làm rõ checklist kích hoạt 460/461; tuyệt
đối không xóa Web MVC/file nào, không sửa launcher runtime)
→ Development (dry-run thêm 8 số chốt r166 + mục này + lock
test dot2947) → Testing (dry-run `--check` exit 0 drift/
missing 0; targeted vitest + eslint) → Review (số đối chiếu
git grep/filesystem thật) → Publishing (commit local chờ
parent; không merge/push/xóa MVC/deploy/login).

Kết quả, tất cả chỉ đọc:

- **Drift 0**: cây Web 309/API 38/Infra 348/Base.Web 138,
  freeze 152 = 134 parity-read (base-hosp 95/base-web 37/pds 2;
  direct 13/indirect 121, 78 subpath, literal missing 0) + 18
  comment-only, plan 24 entry đủ needle, checklist 8, blocker
  4, ref sống chưa phân loại 0, API closure/runtime r164–r165
  giữ nguyên. 6 test unit mới r165 không tăng freeze count
  (không literal cây Web trong code).
- **Freeze manifest**: `docs/x34-freeze-manifest.json` 152
  entry, sha256 canonical `04ec3a5e…` khớp inventory thật tại
  `cb6fb5c79`; trường `base: 986cb168e` là base đóng băng gốc,
  không phải drift — entries/hash không đổi nên không regenerate
  (tránh churn). Dry-run nay chốt `freezeManifestEntries=152`
  và in base/hash để parent thấy. Freeze thật (fixture/rewrite
  134 parity-read + `count-inventory.mjs`, ref cây Web còn 1
  trong script đó) vẫn là blocker/checklist parent, chưa làm.
- **AppId `newtouch.base.web`**: danh tính gốc ở appsettings
  Web (1 lần, sẽ bị xóa theo cây Web) nhưng Next BFF tự giữ
  trong code: 2 code ref/2 file (`src/lib/env.ts` mặc định
  `BASE_API_APP_ID` + `src/app/api/thong-bao/route.ts`),
  `.env.local.example` 1 lần; appsettings API dùng AppId riêng
  `base.api` (0 lần `newtouch.base.web`). Xóa Web không mất
  danh tính BFF/API; không gỡ đăng ký app/menu DB, friend row
  His.NextJS giữ (KEEP plan). Comment parity nhắc appsettings
  Web trong Next src sẽ thành lịch sử sau xóa, không vỡ runtime.
- **Launcher API net6.0 warning còn nguyên**: `run-base-api.sh`
  vẫn trỏ `bin/Release/net6.0/Newtouch.HIS.Base.HOSP.API.dll`
  trong khi API net8.0, path net8.0 = 0; toàn repo đúng 1 file
  `.sh` stale (`apiLauncherStaleNet6Files=1`). Slice này không
  sửa launcher runtime theo lệnh — parent sửa/verify run-copy
  trước lệnh xóa (mục checklist hậu-xóa API run probe sẽ lộ
  nếu chưa sửa).

### Checklist parent verify khi 460/461

X-34 chỉ đóng khi Web MVC đã xóa + verify hậu-xóa, nên gate
kích hoạt là **460/461** (X-21 PASS, chỉ X-34 PARTIAL còn
lại), không phải chờ 461/461 trước xóa (vòng tròn). Khi đó
parent chạy `--checklist` (8 mục: gate 460/461 + 77 signed-off
→ live-check desktop/mobile → freeze ENOENT=0 → legacy route
`/Login/UALogin`/URL production → repoint SSO/menu DB backup/
rollback → xóa 309 file + 7 ref, giữ API/AppId/Next → verify
hậu-xóa build/probe/grep → ZZFAKE=0 + rollback), xong mới
chốt 461/461. Worker không tự xóa, X-34 giữ PARTIAL.

## Hợp nhất superset r168 (dot-2960) — khôi phục 3 mục r167 bị union nuốt

Quy trình 6 bước: Planning (đối chiếu doc hiện tại với 3 commit
gốc r167 dot-2954 `21c3b2176` / dot-2955 `274ff7aa4` / dot-2956
`09da0dbd7` tại base `839c75502`; union theirs khi merge r167
giữ mục dot-2958 nhưng nuốt mất 3 mục DELETE/REPOINT+DB/KEEP
nên test dot2954/dot2955/dot2956 đỏ marker) → Review (senior
tự approve: khôi phục nguyên văn 3 mục gốc theo đúng thứ tự
2954 → 2955 → 2956 → 2958, không viết lại số/entry, không hạ
chuẩn test, không xóa MVC; phần script dry-run superset là
slice riêng — parent union cả docs lẫn script rồi mới phán
3 test PASS) → Development (mục này + 3 mục khôi phục dưới +
lock test dot2960) → Testing (targeted vitest
dot2954+dot2955+dot2956+dot2960, eslint file sửa) → Review
(marker/entry đối chiếu từng assert của 3 test) → Publishing
(commit local chờ parent; không merge/push/xóa MVC/login/
build nặng). Ma trận 460/461 mục, còn 1 PARTIAL X-34, vòng
168; delta 0 mục — hợp nhất docs không tự promote X-34.
**KHÔNG xóa gì trong slice này**, không tự promote.

## Verify r167 tại `839c75502` — từng entry DELETE (dot-2954)

Quy trình 6 bước: Planning (đọc inventory/freeze manifest/
dry-run hiện có, đối chiếu từng path DELETE với filesystem/
git thật tại base mới) → Review (senior tự approve: khóa
size/count/risk từng entry vào dry-run EXPECTED + test
dot2954; không xóa file MVC thật, không sửa launcher/
compose/setup runtime trong slice) → Development (dry-run
thêm 19 số chốt r167 + sửa detail plan setup/DOCKER/sln/
compose/sync-assets + mục này) → Testing (dry-run `--check`
exit 0 drift/missing 0; targeted vitest + eslint) → Review
(số đối chiếu filesystem thật, không sửa EXPECTED cho khớp
nếu chưa giải thích được lệch) → Publishing (commit local
chờ parent; không merge/push/xóa MVC/deploy/login/build).
X-34 giữ PARTIAL, không tự promote; gate xóa 460/461 đã tới,
chỉ parent thực thi lệnh xóa + verify hậu-xóa mới chốt
461/461.

8 entry DELETE, tất cả path tồn tại, thuộc Web MVC hoặc ref
chỉ trỏ Web MVC, API/Infra/Next src dùng DELETE target nào:
**0** (`deleteTargetsApiNextRefs=0`, cùng apiClosureWebRefs=0,
nextSrc code literal=0, ref sống chưa phân loại=0):

| # | Entry DELETE | Size/count thật | Rủi ro khi xóa |
|---|---|---|---|
| 1 | Cây `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/` | 309 file, **2.218.834 byte**; Views 132/Areas 74/Controllers 52/wwwroot 37/Shims 5/Hubs 2/Helpers 2/Configs 1/Models 1/root 3 (csproj net6.0/Program.cs UseUrls 5233/appsettings.json); .cshtml 184, .cs 84, .js 15, ảnh 19, .css 3 | 134 parity-read + count-inventory ENOENT nếu chưa freeze; mất gốc đối chiếu; NoticeHub Web trùng tên hub API 5333 (giữ) |
| 2 | `Newtouch.HIS.Base.sln` entry Web | GUID nhắc **5 dòng**, xóa 6 dòng (Project+EndProject+4 platform); sln 40 dòng/2.653 byte, giữ 3 project Infra/Base.Web/HOSP.API | Sót 1 dòng GUID là sln build lỗi project không tồn tại |
| 3 | `docker-compose.yml` service `basehosp` | Block **24 dòng** (359–382 gồm dòng trống cuối); `basehosp` nhắc 2 lần đều trong block, **0 depends_on** trỏ tới; giữ `hospapi` 5333 ngay sau | Xóa nhầm hospapi là mất API Next đang gọi; profile `all` 20 -> 19 service |
| 4 | `run-base-hosp.sh` nguyên file | 14 dòng, 976 byte; cd cây Web, chạy DLL net6.0 cổng 5233 | Cron/watchdog ngoài repo còn gọi sẽ lỗi — parent rà lịch ngoài repo |
| 5 | `run-hosp-stg.sh` nguyên file | 29 dòng, 1.859 byte; staging worktree/cổng 15233, DLL Web net6.0 (2 launcher cộng 43 dòng/2.835 byte) | Như trên; ref trong repo chỉ docs/report/test lịch sử, 0 code sống |
| 6 | `setup.sh` cổng 5233 | **2 dòng** chứa 5233 (ALL_PORTS 26 cổng dòng 76 + mô tả dòng 316); **phát hiện mới: đếm `23 apps` còn 5 lần** phải thành 22 apps | Giữ 5233 thì setup chờ cổng không còn service; giữ 23 apps là tài liệu/log vận hành sai |
| 7 | `scripts/redesign/sync-assets.sh` 2 dòng | 2 dòng (24, 114) trong 2 mảng APPS/PORTAL_CSS_APPS, mỗi mảng **10 -> 9** entry | Script chạy lại chỉ SKIP thừa (cả 2 vòng lặp có guard `[ -d ]`), không lỗi — gỡ để danh sách sạch |
| 8 | `DOCKER-SETUP.md` dòng `basehosp` | **1 dòng** basehosp (119, tách thành chỉ hospapi); **phát hiện mới: đếm `23 app` còn 8 lần** (gồm 19/23 UseUrls, 20 profile all) phải thành 22 app/18/22/19 | Tài liệu vận hành sai cổng/service/số app |

Kết luận r167: 8/8 entry DELETE xác minh chi tiết, không
entry nào là của API/Next, không ref sống mới; phần plan cũ
thiếu duy nhất là đếm 23 app trong setup/DOCKER (đã bổ sung
vào detail plan + khóa test). Freeze manifest 152 entry vẫn
khớp, drift 0. Blocker còn lại là việc parent: freeze thật,
legacy route/URL production, repoint SSO/menu DB, rà lịch
ngoài repo, rồi mới xóa + verify hậu-xóa.

1. Ma trận review-100 đã 460/461 (chỉ còn X-34) — parent
   verify trước lệnh xóa; chốt 461/461 sau xóa + verify hậu-xóa.

## Verify r167 tại `839c75502` — REPOINT + DB từng entry (dot-2955)

Quy trình 6 bước: Planning (460/461, chỉ X-34 PARTIAL; verify
từng entry REPOINT 4 + DB-REPOINT 2 + DB-KEEP 1, kèm các ref
parent phải chạm cùng lệnh xóa: solution/docker/launcher 7
DELETE-ref + AppId KEEP — tổng 15 entry dưới; giá trị DB thật
không SELECT trong slice, chỉ chốt entity/câu SELECT parent
chạy) → Review (senior tự approve: không sửa DB/solution/
docker/launcher/SSO thật, chỉ docs + lock test; hai điểm mới
so plan cũ — web-sso `dotnetUrl` là field bắt buộc có probe/
render, mobile `dotNetPort` là `number` bắt buộc, nên parent
phải sửa type/điều kiện chứ không chỉ xóa giá trị) →
Development (mục này + lock test dot2955) → Testing (dry-run
`--check` exit 0 drift/missing 0, plan DELETE 8/REPOINT 4/
DB-REPOINT 2/DB-KEEP 1/KEEP 7/FREEZE 2; targeted vitest +
eslint) → Review (mọi file:dòng đối chiếu grep tại base) →
Publishing (commit local chờ parent; không merge/push/deploy/
login/build, không xóa MVC). X-34 giữ PARTIAL, không tự promote.

### Thứ tự parent thực thi (một lệnh xóa, không tách nửa vời)

0. **Gate + chuẩn bị**: xác nhận 460/461 + 77 signed-off; freeze
   134 parity-read + `count-inventory.mjs` (ENOENT=0 khi vắng
   Web trong worktree thử); quyết URL production Next + có
   route legacy `/Login/UALogin` hoặc tile tương đương (hiện
   Next chưa có `src/app/Login`); rà cron/watchdog/systemd
   ngoài repo trỏ `5233`/`run-base-hosp.sh`; backup DB (2 bảng
   DB-REPOINT) + ghi rollback SQL; tag/branch điểm rollback git.
1. **REPOINT trước, vẫn còn Web để rollback**: R1 SSO host →
   R2 web-sso tile → R3 mobile → R4 nginx comment; deploy SSO/
   web-sso/mobile, probe tile/login Next desktop+mobile. Sai ở
   bước này thì revert riêng, Web 5233 vẫn sống.
2. **DB-REPOINT**: D1 `Sys_Application.Host`, D2
   `Sys_ShortcutMenu` trong transaction, SELECT trước/sau lưu
   bằng chứng; D3 DB-KEEP không chạm. Rollback = SQL khôi phục
   từ backup bước 0.
3. **DELETE ref + cây Web cùng commit**: S1 solution, S2 docker,
   S3–S7 launcher/setup/sync-assets/DOCKER-SETUP, rồi cây Web
   309 file. AppId A1 giữ nguyên suốt quá trình.
4. **Kiểm chứng hậu-xóa**: build HOSP.API + sln Base; compose
   config không còn `basehosp`, `hospapi` 5333 health OK; grep
   sống `HOSP.Web`/`:5233` ngoài HISTORICAL = 0; probe API
   5333 + Next 3533 + menu động + notice + SSO tile; unit 3 app
   freeze PASS; ZZFAKE=0. Đạt hết mới chốt 461/461.
   Rollback toàn cục: revert commit bước 3 (+ bước 1 nếu cần)
   và khôi phục DB bước 2 từ backup.

### Từng entry: vị trí, giá trị hiện tại, thao tác, rollback, kiểm chứng

| # | Entry — file:dòng, giá trị hiện tại | Parent thao tác | Rollback | Kiểm chứng sau |
|---|---|---|---|---|
| R1 | REPOINT SSO host — `Newtouch.HIS.SSO/HIS.SSO/appsettings.json:102` `"SiteBaseHospWebHost": "http://127.0.0.1:5233/"`; `:133` AppAPIHostName cùng key = `"HOSP"`; property `Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Conf/BusinessConfig.cs:106` | Đổi riêng giá trị `:102` sang URL Next thật (staging `http://127.0.0.1:3533/`, production theo quyết deploy, giữ dấu `/` cuối); giữ key, giữ `:133` `"HOSP"` và property (reflection `GetUALoginAddres`, `LoginBaseController.cs:170`, match theo tên rồi ghép đường UALogin) | Trả `:102` về `http://127.0.0.1:5233/` + restart SSO | SSO tile HOSP mở Next, không 404 UALogin; grep appsettings còn đúng 1 host HOSP, không `:5233` |
| R2 | REPOINT web-sso tile — `nextjs/apps/web-sso/src/app/page.tsx:55` appId `HOSP`, `dotnetUrl: 'http://127.0.0.1:5233/Login/Index'`, `nextUrl: ${BASE_HOSP_NEXT_URL}/login` (`:43` mặc định `http://127.0.0.1:3533`); type `:45` `dotnetUrl: string` bắt buộc, probe `:84`, render `:139`/`:149` | Bỏ `dotnetUrl` của riêng tile HOSP **và** sửa type `:45` thành optional + probe/render có điều kiện (chỉ xóa giá trị là lỗi type/render link chết); giữ `nextUrl` | Revert commit web-sso | Typecheck/lint web-sso PASS; tile HOSP chỉ còn link Next, 10 tile còn lại nguyên |
| R3 | REPOINT mobile — `nextjs/apps/mobile/src/features/base/module.ts:14` `dotNetPort: 5233` (kèm `apiPort: 5333`); type `nextjs/apps/mobile/src/lib/modules.ts:30` `dotNetPort: number` bắt buộc; test `nextjs/apps/mobile/src/lib/__tests__/modules.test.ts:17` expect `5233` | Gỡ `dotNetPort` module base **và** sửa type `:30` optional (hoặc quyết giữ số lịch sử có comment — không để cổng chết như đang sống) + sửa test `:17` cùng commit; giữ `apiPort: 5333` | Revert commit mobile | Test modules PASS; grep mobile không còn expect/cổng 5233 sống |
| R4 | REPOINT proxy comment — `proxy/nginx.conf:4` comment liệt kê `Base HOSP 5233` (không upstream 5233 thật; upstream chỉ `next_sample` 3000, `dotnet_sso` 5208, `dotnet_mrqc` 5220) | Sửa comment bỏ 5233 (hoặc ghi Next 3533); không đổi upstream | Revert dòng comment | `nginx -t` với conf mẫu PASS; grep conf không còn 5233 |
| D1 | DB-REPOINT `Sys_Application.Host` — entity `Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysApplicationEntity.cs:11` `[SugarTable("Sys_Application")]`, `Host` tại `:27`; giá trị DB thật chưa SELECT trong slice | SELECT `Id,Name,Host,zt` WHERE `Id='HOSP'` OR Host chứa `:5233` (lưu trước); backup; chỉ UPDATE Host chứa `:5233` sang URL Next; **giữ dòng app** (menu/quyền còn dùng) | UPDATE khôi phục Host từ backup/SELECT trước | SELECT sau: 0 Host chứa `:5233`, dòng app HOSP còn; menu SSO/Next mở đúng Next |
| D2 | DB-REPOINT `Sys_ShortcutMenu` — entity `Newtouch.HIS.SSO/HIS.SSO.Domain/Entity/SysManage/SysShortcutMenuEntity.cs:17` `[SugarTable("Sys_ShortcutMenu")]`, `AppId` `:33`, `MenuUrl` `:51`; giá trị DB thật chưa SELECT | SELECT `AppId,MenuUrl,COUNT(*)` WHERE `AppId='HOSP'` OR MenuUrl chứa `:5233` GROUP BY; backup; repoint MenuUrl sang Next hoặc xóa từng dòng phím tắt trỏ 5233 theo kết quả SELECT | Khôi phục dòng đã sửa/xóa từ backup | SELECT sau: 0 MenuUrl chứa `:5233`; phím tắt SSO không link chết |
| D3 | DB-KEEP `Sys_Module.UrlAddress` + `Sys_App_Modules` — đường dẫn tương đối trong app, Next dynamic menu đã map (ma trận `docs/test-deploy-matrix.md`) | Không UPDATE/DELETE; chỉ SELECT đếm trước/sau để chứng minh không chạm | Không cần (không sửa) | Đếm dòng trước = sau; dynamic menu Next hiển thị đủ như trước |
| S1 | DELETE solution entry — `Newtouch.HIS.Base/Newtouch.HIS.Base.sln:8` Project `Newtouch.HIS.Base.HOSP.Web` GUID `{09F67705-2AE3-4ECD-9556-37E430771A7A}` + `:27`–`:30` 4 dòng platform cùng GUID | Xóa block Project `:8`–`:9` (kèm EndProject) + đúng 4 dòng `:27`–`:30`; giữ Infrastructure/Base.Web/HOSP.API | Revert commit xóa | `dotnet build` sln Base PASS; grep GUID trong sln = 0 |
| S2 | DELETE docker service — `docker-compose.yml:359`–`:382` service `basehosp` (PROJECT/DLL HOSP.Web `:365`–`:366`, `PORT "5233"` `:367`, image `openhis-basehosp:local` `:369`, `ASPNETCORE_URLS http://+:5233` `:372`, ports `:374`, healthcheck `/Login/Index` `:377`); `hospapi` `:383`–`:404` cổng 5333 độc lập | Xóa nguyên block `basehosp` `:359`–`:382`; giữ `hospapi` nguyên vẹn; profile `all` không còn tham chiếu service đã xóa | Revert commit; image cũ còn thì `compose up basehosp` lại được trước khi prune | `docker compose config` PASS, không còn `basehosp`; `hospapi` health 5333 OK |
| S3 | DELETE launcher — `run-base-hosp.sh:8` cd cây Web, `:11` `ASPNETCORE_URLS=http://127.0.0.1:5233`, `:14` DLL net6.0 HOSP.Web | Xóa nguyên file sau khi rà cron/watchdog ngoài repo (bước 0) | Revert commit khôi phục file | Grep repo + lịch ngoài repo không còn gọi file; cổng 5233 không ai nghe |
| S4 | DELETE launcher staging — `run-hosp-stg.sh:12` cd `~/workspace/openhis-stg/.../HOSP.Web`, `:29` DLL net6.0 HOSP.Web (cổng staging 15233 theo comment `:3`) | Xóa nguyên file; rà lịch ngoài repo như S3 | Revert commit | Như S3 |
| S5 | DELETE setup cổng — `setup.sh:76` `ALL_PORTS` chứa `5233` (giữa 5232 và 5234); `:316` dòng mô tả `Base HOSP 5233` | Bỏ `5233` khỏi `ALL_PORTS` + sửa dòng `:316`; giữ 5333 và các cổng khác | Revert 2 dòng | `bash -n setup.sh` PASS; setup `--all` không chờ cổng 5233 |
| S6 | DELETE sync-assets — `scripts/redesign/sync-assets.sh:24` và `:114` hai entry `"Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web"` (danh sách app + PORTAL_CSS_APPS, vòng lặp `:116`–`:120` có SKIP khi thiếu thư mục) | Gỡ cả 2 entry (giữ entry Base.Web `:25`/`:113`) | Revert 2 dòng | `bash -n` PASS; chạy script không SKIP/lỗi vì HOSP.Web |
| S7 | DELETE tài liệu docker — `DOCKER-SETUP.md:119` dòng `` `basehosp` / `hospapi` \| 5233 / 5333 `` profile `all` | Tách thành chỉ `` `hospapi` \| 5333 `` | Revert dòng | Docs khớp compose sau S2 |
| A1 | KEEP AppId — Next BFF `nextjs/apps/web-base-hosp/src/lib/env.ts:55` mặc định `BASE_API_APP_ID` = `newtouch.base.web`, `src/app/api/thong-bao/route.ts:338` cùng AppId, `.env.local.example:10`; bản gốc `HOSP.Web/appsettings.json:20` sẽ xóa theo cây Web; API appsettings dùng `base.api` riêng | Không đổi AppId, không gỡ đăng ký app/menu DB, giữ friend row His.NextJS; chỉ xóa bản appsettings Web theo cây | Không cần (không sửa); nếu menu/notice vỡ thì kiểm đăng ký DB trước, không đổi AppId | Login/menu GetAppMenuList/notice Next PASS sau xóa; grep BFF còn 2 code ref |

Lưu ý còn nguyên từ r166: launcher API `run-base-api.sh:14`
vẫn trỏ `bin/Release/net6.0/Newtouch.HIS.Base.HOSP.API.dll`
trong khi API net8.0 — parent sửa/verify run-copy trước lệnh
xóa, nếu không probe API hậu-xóa (bước 4) sẽ lộ. Slice này
không sửa launcher runtime.

## Verify r167 tại `839c75502` — KEEP/FREEZE từng entry + API build/run proof (dot-2956)

Quy trình 6 bước: Planning (460/461, chỉ X-34; verify từng
entry KEEP/FREEZE thay vì needle tồn tại, chuẩn bị proof API
build/run sau xóa) → Review (senior tự approve: evidence máy
đọc trong dry-run `--keep`; build Release chỉ dưới flock +
RAM available ≥1400MB, run cổng tạm 15333 + probe hiệu chuẩn
trên 5333 đang sống, không restart/deploy 5333 trong slice;
không gate build toàn sln — lý do dưới) → Development (dry-run
thêm 18 số chốt r167 + `API_PROOF_PLAN` 6 bước + mục này +
lock test dot2956) → Testing (dry-run `--check/--keep` exit 0
drift/missing 0; targeted vitest + eslint; build API thử khi
flock/RAM cho phép — kết quả ở cuối mục) → Review (số đối
chiếu git/filesystem/csproj thật) → Publishing (commit local
chờ parent; không merge/push/xóa MVC/deploy/login, HO71 không
đụng, 7 API tắt giữ nguyên). X-34 giữ PARTIAL, không tự
promote; chốt 461/461 chỉ sau xóa + verify hậu-xóa.

### KEEP/FREEZE từng entry (9/9 OK, missing 0)

| Entry | Evidence tại `839c75502` |
|---|---|
| KEEP HOSP.API | 38 file net8.0, 18 controller, ProjectReference duy nhất → Infrastructure, 11 HintPath + 18 PackageReference, `Hubs/NoticeHub.cs` + `NoticeHubTicketVerifier.cs`, Program `UseUrls(ASPNETCORE_URLS ?? http://127.0.0.1:5333)` + `MapHub<NoticeHub>("/signalr")` + `MapControllers()` |
| KEEP Infrastructure (shared) | 348 file net8.0, 0 ProjectReference, 4 HintPath + 4 PackageReference, entity `SysApplicationEntity` còn; consumer ProjectReference **10 → 9 sau xóa** (HOSP.API + Base.Web + 7 API CIS/EMR/Herp/MRMS/OR/PDS/MRQC đang tắt — tắt không phải xóa, vẫn cần Infrastructure khi bật lại) |
| KEEP Base.Web 5238 | 138 file net6.0, `UseUrls http://127.0.0.1:5238`, ProjectReference Infrastructure, 11 HintPath + 10 PackageReference; portal khác chưa tới lượt |
| KEEP BusinessConfig.SiteBaseHospWebHost | property `Lib.Base/Model/Conf/BusinessConfig.cs:106` còn; SSO appsettings giữ 2 lần (URL repoint + AppAPIHostName `"HOSP"` reflection) |
| KEEP AppId `newtouch.base.web` | Next code 2 ref/2 file + `.env.local.example` 1, API appsettings 0 (`base.api` riêng); không gỡ đăng ký app/menu DB |
| KEEP his-dll-common/Net6 (shared) | 14 DLL tracked, **257 HintPath** toàn repo trỏ `his-dll-common`; bao API 15 HintPath rút 11 DLL duy nhất, tất cả tracked dưới `his-dll-common/Net6`, 0 DLL từ cây Web |
| KEEP Next web-base-hosp 3533 | package `--port 3533`, `src/app/api/health/route.ts` có, Next src code literal cây Web 0 (24 file comment parity) |
| FREEZE 152 test parity | 134 parity-read (base-hosp 95/base-web 37/pds 2; direct 13/indirect 121) + 18 comment-only, 78 subpath literal missing 0, manifest 152 entry hash `04ec3a5e…` khớp, **0/152 entry file mất**; freeze thật (fixture/rewrite) vẫn là việc parent trước xóa |
| FREEZE count-inventory.mjs | đúng 1 ref cây Web; đóng băng/gỡ cùng freeze 152 |

Dependency Web còn sót tại base: `apiClosureWebRefs=0`,
`csprojLiveRefsToWeb=0`, `liveUnclassifiedRefs=0`,
`projectRefsToWeb=0`, `apiRuntimeWebRefs=0` — xóa cây Web +
7 ref DELETE không mất đầu vào build/run nào của API.

### Project graph + API build/run proof sau xóa

Graph: `HOSP.API (net8.0) → Infrastructure (net8.0)` duy nhất,
Infrastructure không ProjectReference tiếp; 15 HintPath/11 DLL
+ 22 PackageReference trong bao. Solution Base hiện 4 project
(Infrastructure/HOSP.Web/Base.Web/HOSP.API), sau gỡ entry Web
còn 3. **Không gate build toàn sln**: Base.Web net6.0 →
Infrastructure net8.0 là mismatch TFM có từ trước xóa
(`slnTfmMismatchAfterDelete=1`, portal khác chưa tới lượt) —
build sln đỏ sau xóa sẽ không phân biệt được lỗi xóa với lỗi
cũ; proof phân biệt là build csproj API + `sln list` graph.

`API_PROOF_PLAN` 6 bước (in bằng `--keep`, parent chạy sau
lệnh xóa, script không tự chạy lệnh nào):

1. Gate: `free -m` available ≥1400MB + `flock -n
   ~/workspace/heavy-gate.lock` trống; thiếu một trong hai thì
   chờ, không ép build, không tạo swap.
2. Build Release dưới flock:
   `flock ~/workspace/heavy-gate.lock timeout 900
   ~/workspace/dotnet8/dotnet build
   Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Newtouch.HIS.Base.HOSP.API.csproj
   -c Release --nologo -m:1` — exit 0/0 error, DLL
   `bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll` tồn tại
   (ghi sha256sum + mtime); dùng SDK `~/workspace/dotnet8`
   (`~/.dotnet` là SDK 6.0.428, build net8.0 đỏ NETSDK1045 —
   đo thật r167); MSB3277 DLL dùng chung là lịch sử,
   error mới chạm cây Web = FAIL. Launcher `run-base-api.sh`
   còn stale `bin/Release/net6.0/...` (r166, parent sửa trước
   deploy — proof này dùng path net8.0 trực tiếp).
3. Graph: `~/workspace/dotnet8/dotnet sln
   Newtouch.HIS.Base/Newtouch.HIS.Base.sln list` đúng 3 project,
   không còn Web.
4. Dependency còn sót: dry-run `--check --keep` với EXPECTED
   hậu-xóa parent cập nhật cùng commit xóa; ref sống = 0,
   KEEP/FREEZE missing = 0.
5. Run cổng tạm từ DLL vừa build (không restart 5333):
   `ASPNETCORE_URLS=http://127.0.0.1:15333 ~/workspace/dotnet8/dotnet
   .../bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll`, env
   DB/Redis/secret theo launcher hiện hành do parent cấp
   (source env file trong shell parent, unset proxy, không ghi
   secret vào lệnh/file).
6. Probe không login/ghi, mốc hiệu chuẩn trên 5333 đang sống
   tại r167: `GET /` **404**, `GET /signalr` **400**,
   `POST /signalr/negotiate?negotiateVersion=1` không auth
   **401**, `GET /api/Auth/GetToken` **405** (route tồn tại).
   Cổng tạm phải khớp 404/400/401/405; refused/500 = FAIL.
   PASS mới deploy/restart 5333 + live-check Next
   health/menu/notice; kill cổng tạm theo exact PID đã verify
   cmdline.

Build API trong slice r167 (trước xóa, tại `839c75502` +
slice này): gate avail 2484MB + flock trống, lệnh bước 2 với
SDK 8.0.428 **PASS exit 0, 0 error, 36 warning** (MSB3277/
CS0108/CS0168/CS8981/NU1902 lịch sử), 24,72s, DLL
`bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll` 256000
byte sha256 `7ead721b…9824f`, log build 0 ref cây Web/cổng
Web; `sln list` 4 project như graph trên. Lần đầu dùng nhầm
`~/.dotnet` SDK 6.0.428 đỏ NETSDK1045 trong 1,23s — đã sửa
proof plan sang `~/workspace/dotnet8/dotnet`. Không
deploy/restart 5333 (probe sau build vẫn 404), không run cổng
tạm trong slice (env/secret parent cấp khi hậu-xóa). Đây là
proof build tại base chưa xóa; hậu-xóa parent chạy lại đủ
6 bước mới chốt 461/461.

1. Ma trận review-100 đã 460/461 tại r167 (chỉ X-34 PARTIAL,
   gate kích hoạt đã đạt) — còn parent verify trước lệnh xóa;
   chốt 461/461 sau xóa + verify hậu-xóa.

## Verify r167 tại `839c75502` — dry-run an toàn + guard allowlist (dot-2958)

Quy trình 6 bước: Planning (chạy dry-run read-only tại base
460/461, đối chiếu output với bảng inventory r164–r166; rà
script tìm API ghi/xóa/mạng/DB) → Review (senior tự approve:
script hiện chỉ `readFileSync` + `execFileSync('git',
['ls-files',…])` + ghi stdout, nhưng chưa có guard cho plan —
entry tương lai chạm API/HO71/ngoài phạm vi vẫn qua `--check`
nếu needle tồn tại, và arg lạ như `--delete` bị lặng lẽ bỏ
qua thành dry-run exit 0; bổ sung guard fail-closed, không
đổi số chốt inventory, không xóa/sửa MVC/launcher) →
Development (allowlist chính-xác + `validateDeletionPlan` +
arg allowlist exit 2 + read() từ chối path thoát repo + sửa
blocker stale "chưa 460/461") → Testing (dry-run `--check`
exit 0, status git sạch trước/sau; targeted vitest dot2958 +
dot2947/dot2936; eslint targeted) → Review (output khớp
DELETE 8/REPOINT 4/DB-REPOINT 2/DB-KEEP 1/KEEP 7/FREEZE 2 =
24 entry, cây Web 309/API 38/Infra 348/Base.Web 138, freeze
152 = 134 parity-read + 18 comment-only) → Publishing
(commit local chờ parent; không merge/push/xóa MVC/deploy/
login/build Next).

Guard r167 (`planGuardViolations=0` chốt trong EXPECTED,
violation vào drift nên `--check` exit 1):

- Mọi entry plan phải khớp allowlist chính-xác theo action
  viết tay độc lập với plan; số entry từng action chốt
  8/4/2/1/7/2 — thêm/bớt entry mà không sửa allowlist +
  inventory doc cùng lúc là fail.
- DELETE/REPOINT chạm cây HOSP.API/Infrastructure/Base.Web
  là violation (DB-REPOINT sửa DB, file entry chỉ là bằng
  chứng entity nên khóa bằng allowlist); path chứa HO71
  (không phân biệt hoa/thường), path tuyệt đối, backslash,
  đoạn `..`, action lạ đều violation.
- Arg ngoài `--json/--check/--freeze/--checklist/--plan`
  (vd `--delete`, `--apply`, `--force`) exit 2 kèm thông báo
  script không có chế độ xóa — không lặng lẽ dry-run.
- `read()` từ chối path tuyệt đối/backslash/`..` ngoài
  repoRoot; script vẫn không có API ghi/xóa/rename/mkdir,
  không fetch/DB/login, exec duy nhất là `git ls-files`.

Residual giữ nguyên: freeze thật 134 parity-read +
count-inventory, legacy route `/Login/UALogin`, URL
production + repoint menu DB, launcher API stale net6.0 —
đều việc parent trước lệnh xóa. X-34 giữ PARTIAL, không tự
promote; xóa thật chỉ parent khi verify xong, chốt 461/461
sau xóa + verify hậu-xóa.

## Blocker còn nguyên (dry-run in 4 BLOCKER)

1. Ma trận review-100 đã 460/461 (chỉ X-34 PARTIAL tại
   `839c75502`) — còn parent verify + blocker 2–4 dưới đây
   (gate xóa; chốt 461/461 sau xóa + verify hậu-xóa).
2. Legacy route `/Login/UALogin` đã wired phía Next
   (dot-2962/2967, `legacyUaLoginWired=1` r170) — còn parent
   live-verify tile SSO sau repoint host, chưa verify chưa xóa.
3. Freeze test parity-read + `count-inventory.mjs` trước khi xóa
   (mới inventory/manifest, chưa fixture/rewrite).
4. URL production Next + menu DB (`Sys_Application.Host`/
   `Sys_ShortcutMenu`) parent repoint, kèm backup/rollback.

Ngoài repo: cron/watchdog/systemd/launcher máy thật còn trỏ
5233/`run-base-hosp.sh` không thấy bằng git — parent rà trước
lệnh xóa. Rollback = revert commit xóa + khôi phục menu DB từ
backup; ZZFAKE=0 trước production.

## Rà r173 slice4 (dot-3003) — launcher net6.0/5233

Base V2.2 `56b6f4ed8`, ma trận **460/461 mục, vòng 173**, chỉ
X-34 PARTIAL. Quy trình 6 bước, senior tự approve: Planning
(rà `run-base-api.sh`/`run-base-hosp.sh`/`run-hosp-stg.sh`/
`setup.sh`/`docker-compose.yml`/`docker/Dockerfile.app`/
`nextjs/deploy/` đối chiếu csproj + DLL thật trên đĩa
run-copy) → Review (phân loại stale-đúng/sai dưới đây, không
xóa MVC, không sửa cây Web) → Development (1 dòng launcher
API + mục này + lock test dot3003) → Testing (targeted
vitest + eslint + `bash -n`) → Review (residual docker ghi
rõ, không promote) → Publishing (commit local chờ parent).

| Nơi | Hiện trạng | Kết luận |
|---|---|---|
| `run-base-api.sh:14` | trỏ `bin/Release/net6.0/Newtouch.HIS.Base.HOSP.API.dll` trong khi `Newtouch.HIS.Base.HOSP.API.csproj` là `net8.0`; DLL net8.0 thật trên run-copy mới hơn (2026-12-27) DLL net6.0 stale (2026-12-16) | **STALE — đã sửa sang `net8.0`** đúng DLL thật, giữ cổng 5333/cd HOSP.API/env nguyên vẹn |
| `run-base-hosp.sh:11,14` | Web 5233, DLL `net6.0/...HOSP.Web.dll`; `HOSP.Web.csproj` vẫn `net6.0` | ĐÚNG hiện tại — KEEP tới commit xóa X-34 (DELETE nguyên file), không sửa |
| `run-hosp-stg.sh:3,29` | staging Web 15233 (prod 5233), DLL Web `net6.0` | ĐÚNG — DELETE cùng X-34, không sửa |
| `setup.sh:76,316,318` | `ALL_PORTS` + chú thích còn 5233 (Base HOSP) và 5333 (HOSP.API), 0 ref `net6.0` | ĐÚNG — bỏ 5233 chỉ trong commit xóa X-34 |
| `docker-compose.yml` `basehosp`/`hospapi` | 5233 Web / 5333 API, DLL đúng tên | ĐÚNG cổng — xóa service `basehosp` chỉ ở X-34, giữ `hospapi` |
| `docker/Dockerfile.app:26,39` | image dùng chung 23 app: `sdk:6.0` + `aspnet:6.0-jammy`, trong khi HOSP.API (và 39 csproj khác) đã `net8.0` | **RESIDUAL ngoài allowed slice này** (file dùng chung mọi portal): `hospapi` docker build/run bằng image 6.0 sẽ không khớp TFM net8.0 — parent cần slice riêng tham số hoá phiên bản dotnet theo service, không sửa lén trong slice base-hosp |
| `nextjs/deploy/run-next-portal.sh:26`, `recovery-next.sh:33` | `web-base-hosp` 3533, 0 ref 5233/`net6.0` | ĐÚNG — KEEP |

Mục này thắng các ghi chú cũ trong tài liệu này về
"launcher API stale net6.0" (r166–r172): từ dot-3003
launcher API đã trỏ net8.0. Residual còn lại của gate
launcher: parent verify run-copy thật (file trên máy chạy
có thể là bản copy riêng ngoài repo) + baseline API +
docker image 6.0 ở trên, trước lệnh xóa. Không deploy/
restart service trong slice này; X-34 giữ PARTIAL, không
tự promote, HO71 không đụng.

## Chốt 461 slice6 (dot-3019) — trạng thái hậu-xóa X-34, đóng khi parent merge+verify

Base V2.2 `2cd7ce9de`, ma trận **460/461 mục**, chỉ X-34
PARTIAL, 77 mục SIGNED-OFF (538 = 460 + 1 + 77;
538 - 77 = 461). Quy trình 6 bước: Planning (đối chiếu
inventory + pack parent-verify r174 tại base: cây Web MVC
309 file còn nguyên, API 38 file net8.0/5333,
Infrastructure 348 file, Next 3533) → Review (senior tự
approve: slice6 chỉ ghi trạng thái hậu-xóa + điều kiện
đóng; **không** xóa MVC, **không** merge/push, **không**
tự promote ma trận goal `verify386` — parent là người
merge các slice xóa, verify hậu-xóa rồi mới promote) →
Development (mục này + lock test dot3019, không literal
tên cây/cổng Web trong test để không thành freeze entry
mới) → Testing (targeted vitest dot3019 + eslint file
test; FAIL-on-base trước khi ghi mục này) → Review (mục
này không phải bằng chứng đã xóa: tại base X-34 **chưa
đóng**, mọi câu hậu-xóa dưới đây là điều kiện/tiêu chí,
chỉ thành sự thật sau parent merge+verify) → Publishing
(commit local branch `dot-3019-basehosp-x34-matrix461`
chờ parent; HO71 không đụng).

### Trạng thái hậu-xóa đích (chỉ đúng sau parent merge+verify)

| Hạng mục | Trạng thái đích |
|---|---|
| Cây Web MVC HOSP.Web | Đã xóa 309 file; DELETE 8 entry xong (cây + 2 launcher + ref sln/compose/setup/sync-assets/DOCKER-SETUP); cổng 5233 đóng, 0 ref sống `HOSP.Web`/5233 ngoài docs lịch sử + test đã freeze/rewrite |
| .NET còn lại của Base HOSP | Chỉ HOSP.API (net8.0, 5333, gồm NoticeHub) + Infrastructure; solution Base còn đúng 3 project; API build Release 0 error, probe khớp baseline 404/400/401/405 |
| Portal duy nhất | Next.js web-base-hosp 3533; `/api/health` 200; SSO host/tile + UALogin đáp Next, không token ở URL đích; menu động + notice sống; session idle không timeout |
| REPOINT/DB | REPOINT 4/4 giữ nguyên (SSO/tile/mobile/nginx); menu DB repoint xong, verify remaining 5233 = 0 cả 8 target, KEEP AppId `newtouch.base.web`/menu/quyền nguyên vẹn, backup/rollback SQL sẵn |
| Freeze/counts | Freeze parity test chạy trên cây thật ENOENT=0; dry-run/evaluator số chốt hậu-xóa xanh (hoặc retired có ghi biên bản); counts test-deploy-matrix parent fix sau merge union |
| Ngoài phạm vi | Base.Web (portal web-base-web) + 10 portal khác giữ nguyên; HO71 không đụng; ZZFAKE=0 trước production |

### Điều kiện đóng X-34 → 461/461 mục (parent thực thi)

1. Parent merge commit xóa (DELETE 8 entry) + các slice
   vòng này, push + ls-remote verify; worker không tự
   xóa/merge/push và không tự promote ma trận goal.
2. Verify hậu-xóa Pha 4 pack r174 PASS toàn bộ: dry-run
   `--check` exit 0 số chốt mới, sln list đúng 3 project,
   compose không còn service Web, ref sống = 0, cổng
   5233 đóng, health 3533 200, build/probe API khớp
   baseline, live desktop+mobile sau login PASS (chức
   năng/nghiệp vụ/giao diện/session, 0 POST ghi ngoài
   ZZFAKE đảo ngược), freeze ENOENT=0.
3. Chỉ khi 1+2 PASS: parent promote X-34 PARTIAL → PASS,
   ma trận **461/461 mục** (460 + 1), cập nhật ma trận
   goal + biên bản hash commit xóa, commit chốt riêng.
4. Bất kỳ mục nào fail: X-34 giữ PARTIAL, ma trận giữ
   460/461 mục, ghi mục fail + bằng chứng, rollback theo
   Pha 5 pack r174 (`git revert` commit xóa + khôi phục
   DB từ backup); không chốt 461/461, không xóa lại tới
   khi fix + chạy lại từ Pha 0.

Counts slice này (branch-local, parent fix sau merge
union như r174): unit-files 764 → 765, unit-test-decls
4995 → 5000 (test dot3019 đúng 5 decl),
family-domain-early 108 → 109; slice6 không sửa
test-deploy-matrix theo allowed-path nên lock counts
dot2548 chỉ xanh lại sau parent fix counts. Residual:
mục này không thay verify thật — READY/xóa/461 vẫn là
quyết định + bằng chứng của parent, không tự nhận.

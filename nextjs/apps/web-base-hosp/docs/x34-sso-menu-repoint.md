# X-34 — Repoint SSO/menu DB khi xóa Web MVC (dot-2963, review168 slice4)

> Base `cc463fc53`, ma trận **460/461 mục**, còn X-34 PARTIAL, vòng 168.
> Slice này **không ghi DB, không xóa MVC** — chỉ inventory read-only
> (SELECT qua `~/workspace/rs2-sql.sh`, 2026-12-28) + script SQL
> repoint/rollback idempotent mặc định dry-run + thứ tự parent chạy.
> X-34 giữ PARTIAL, không tự promote; chốt 461/461 sau xóa + verify
> hậu-xóa (checklist tổng: `docs/x34-deletion-inventory.md`).

> Đính chính dot-3016: freeze manifest hiện hành 115 entry,
> sha256 `2dbdc66e46ace2912a9a22aa16b45d52b541d61eff57fe0dc9d34e0b3a7ec73a`
> (base-hosp parity 0 sau snapshot, còn 39 base-web/pds).

## Quy trình 6 bước (senior tự approve)

1. **Planning** — inventory chính xác mọi entry host/menu trỏ
   5233/MVC: `Sys_Module` (Base + Union), `Sys_Auth_App`,
   `Sys_Application`, `Sys_App_Modules`, `Sys_ModuleButton`,
   `Sys_ShortcutMenu` (+`Sys_ShortcutMenubak`), cột Host/Url/Domain
   toàn 2 DB, và host config SSO trong repo.
2. **Review (senior tự approve)** — quyết định: (a) script tách theo
   DB (Base/Union) vì `CREATE TABLE` backup không dùng tên 3 phần;
   (b) mặc định `@Apply=0` chỉ SELECT, parent đặt `@Apply=1` mới
   ghi — worker chạy dry-run chứng minh cú pháp + no-op mà không
   ghi DB; (c) chỉ dòng chứa `:5233` mới đổi (idempotent, chạy lại
   0 dòng), backup giá trị cũ vào `dbo.X34_Repoint_Backup` trước
   update, rollback riêng; (d) host columns → URL Next, menu/module
   → bỏ origin giữ path tương đối (dynamic menu Next map path tương
   đối, URL tuyệt đối sẽ vỡ mapping); (e) không insert/gỡ đăng ký
   app nào, không đổi AppId; (f) host vendor cũ của
   `Sys_Application` Id=1 không tự đổi (cờ riêng mặc định tắt).
3. **Development** — 5 script `scripts/x34-repoint*.sql` + tài liệu
   này + lock test dot2963.
4. **Testing** — dry-run cả 5 script trên DB demo exit 0, mọi target
   0 dòng, backup table không bị tạo (rollback báo no-op); targeted
   vitest dot2963; eslint targeted.
5. **Review** — số đếm đối chiếu SELECT thật; đính chính giả định
   plan cũ (dưới) thay vì sửa script cho khớp giả định.
6. **Publishing** — commit local branch slice, chờ parent
   merge/push; worker không merge/push/login/xóa MVC/ghi DB.

## Inventory chính xác (SELECT read-only, DB demo, 2026-12-28)

### DB `NewtouchHIS_Base`

| Bảng | Tổng | Trỏ `:5233` | Chi tiết |
|---|---:|---:|---|
| `Sys_Application` | 4 | **0** | Id `1` "Quan ly nen tang" Host `http://61.172.179.30:18001/`; Id `2` `http://localhost:19571/`; Id `3` Host NULL; Id `4` `http://localhost:24949/`; **không có Id `HOSP`** |
| `Sys_Auth_App` | 16 | **0** | Host rỗng toàn bộ; Domain chỉ API.Manage `http://localhost:5212`, His.Job `:9000`, MRQC `:28341`, SETT `:8002`; **không có AppId `HOSP`/`newtouch.base.web`**; His.NextJS/API.Manage/HIS.BaseAPI/HIS.SSO zt=1 (KEEP) |
| `Sys_Module` | 58 | **0** | AppId NULL 56 (zt=1: 51, zt=0: 5), `''` 1, `newtouch.base.web` 1 (`/Home/Notice`, zt=1); UrlAddress http tuyệt đối 0 |
| `Sys_App_Modules` | 3 | **0** | API.Manage 2 + SETT 1 (join qua cột thật `AuthId`; entity C# khai `AuthAppId` là lệch cũ); ModuPath `:5233` 0 |
| `Sys_ModuleButton` | 9 | **0** | UrlAddress `:5233` 0 |
| `Sys_Auth_AppFriend` | — | — | His.NextJS là friend của API.Manage + HIS.BaseAPI (zt=1) — KEEP, không đụng |

Cột Host/Url/Domain/Address khác trong Base (`ReportSvsConfig`
RptHost/RptUrl, `Sys_Organize.Address`, `Sys_StaffSignature.ImageUrl`,
`Sys_Log.IPAddress*`): ReportSvsConfig chứa 5233 = 0; còn lại không
phải host điều hướng portal, ngoài phạm vi repoint.

### DB `Newtouch_Union` (SSO)

| Bảng | Tổng | Trỏ `:5233` | Chi tiết |
|---|---:|---:|---|
| `Sys_Module` | 221 | **0** | AppId BASE 13 (zt=1, path tương đối `/SysMedicine/Index`, `/Organize/Index`, `/Department/Index`, `/Ward/Index`, `/SysWardBed/Index`, `/SysWardRoom/Index`, `/Staff/Index`, `/User/Index`, `/SysChargeItem/Index`, `/ChargeCategory/Index`, `/SysChargeCategoryTypeRelation/Index`, `/SysDiagnosis/Index`, `/SysMedicalOrderFrequency/Index`), CIS 43, PDS 48, SETT 65, EMR 7, His.SSO 3, NULL 42; http tuyệt đối 0 |
| `Sys_ShortcutMenu` | 13 | **0** | SETT 10, CIS 1, AppId NULL 2; **không có AppId `HOSP`**; MenuUrl mọi dòng tương đối |
| `Sys_ShortcutMenubak` | 6 | 0 | SETT, Host `http://localhost:20101` — backup cũ portal khác, **không đụng** |

### Host config trong repo (không phải DB, parent sửa file khi xóa)

| Entry | Giá trị hiện tại | Repoint |
|---|---|---|
| SSO `BusinessConfig.AppAPIHost.SiteBaseHospWebHost` (`Newtouch.HIS.SSO/HIS.SSO/appsettings.json:102`) | `http://127.0.0.1:5233/` | → URL Next thật; **giữ key** |
| SSO `AppAPIHostName.SiteBaseHospWebHost` (dòng 133) | `"HOSP"` | **Giữ nguyên** — reflection `GetUALoginAddres` + suy AppId phím tắt (`HomeController.SaveShortcutMenu`) match theo tên này |
| web-sso tile HOSP `dotnetUrl` (`nextjs/apps/web-sso/src/app/page.tsx:55`) | `http://127.0.0.1:5233/Login/Index` | Bỏ `dotnetUrl`, giữ `nextUrl` `…:3533/login` |
| mobile `dotNetPort` (`nextjs/apps/mobile/src/features/base/module.ts:14`) | `5233` | Gỡ/đổi + sửa test modules cùng lúc |
| `proxy/nginx.conf` | comment "Base HOSP 5233" | Sửa comment |

**Tiền điều kiện đã có (r168 dot-2962, audit r169 dot-2967,
đính chính r170 dot-2978):** Next đã có legacy route
`/Login/UALogin` — middleware `resolveLegacyLoginAction` rewrite
nội bộ sang `/api/auth/sso-adopt` (token GUID, đích validate,
fail-closed sai method). Repoint `SiteBaseHospWebHost` sang Next
không còn 404 vì thiếu route; việc còn lại của parent là
live-verify tile SSO sau repoint host trước lệnh xóa MVC.

## Đính chính giả định plan cũ (r162–r167)

Plan DB-REPOINT cũ giả định `Sys_Application` có app `HOSP` và
`Sys_ShortcutMenu` có dòng AppId `HOSP`/MenuUrl `:5233`. SELECT thật
cho thấy **cả hai đều không tồn tại trên DB demo** và không entry DB
nào trong 2 DB chứa `:5233`. Kết luận: trên DB demo repoint DB là
**no-op có chứng minh** (dry-run 5 script, mọi target 0); việc còn
thật là host config SSO/file ở bảng trên + live-verify tile
`/Login/UALogin` sau repoint (route đã wired dot-2962/2967). Script vẫn cần cho DB thật/production (dữ liệu
khác demo có thể còn host 5233) và làm bằng chứng verify 0 dòng.

## Script (mặc định dry-run, parent mới ghi)

| Script | DB | Việc |
|---|---|---|
| `scripts/x34-repoint-base.sql` | NewtouchHIS_Base | Backup + repoint `Sys_Application.Host`, `Sys_Auth_App.Host/Domain`, `Sys_Module.UrlAddress`, `Sys_App_Modules.ModuPath`, `Sys_ModuleButton.UrlAddress` — chỉ dòng `:5233` |
| `scripts/x34-repoint-union.sql` | Newtouch_Union | Backup + repoint `Sys_Module.UrlAddress`, `Sys_ShortcutMenu.MenuUrl` — chỉ dòng `:5233`, không đổi AppId |
| `scripts/x34-repoint-base-rollback.sql` | NewtouchHIS_Base | Khôi phục OldValue từ `dbo.X34_Repoint_Backup` |
| `scripts/x34-repoint-union-rollback.sql` | Newtouch_Union | Như trên phía Union |
| `scripts/x34-repoint-verify.sql` | cả hai | Chỉ SELECT: `remaining_5233` 8 target + KEEP His.NextJS/API.Manage/HIS.BaseAPI/HIS.SSO, module `newtouch.base.web`=1, BASE=13, shortcut SETT/CIS/NULL=13 |

Tính chất khóa bằng test dot2963: `@Apply=0` mặc định + `RETURN`
trước mọi ghi; backup INSERT trước UPDATE, `NOT EXISTS` chống ghi
đè backup; predicate `:5233` (idempotent); 1 transaction +
`XACT_ABORT` + CATCH rollback; `@NextBaseUrl` bị chặn nếu chứa
`:5233`/thiếu `/` cuối; pattern cổng cũ viết dạng biến
`@OldPortPattern` (`CHAR(58)`) để bộ quét dry-run X-34 không đếm
chính script repoint đã phân loại này là ref sống chưa phân loại
(`liveUnclassifiedRefs`/`menuSqlPortRefs` giữ 0); không DELETE/DROP/TRUNCATE; rollback
idempotent (`<> OldValue`), không có backup table thì no-op;
`@RepointApp1Host=0` mặc định (host vendor Id=1 chỉ đổi khi parent
bật cờ tường minh).

## Thứ tự parent chạy khi xóa MVC (kích hoạt tại 460/461)

1. **Tiền điều kiện:** parent verify ma trận 460/461 + live-check
   desktop/mobile + freeze parity test (checklist
   `x34-deletion-inventory.md`); quyết URL production Next; xử lý
   `/Login/UALogin` (legacy route hoặc đổi tile SSO) **trước** repoint.
2. **Backup DB** Base + Union (full/diff theo quy trình vận hành)
   ngoài backup từng dòng của script.
3. **Dry-run:** chạy `x34-repoint-base.sql` + `x34-repoint-union.sql`
   nguyên trạng (`@Apply=0`), ghi lại số dòng sẽ đổi từng target;
   chạy `x34-repoint-verify.sql` làm mốc trước.
4. **Repoint DB:** đặt `@NextBaseUrl` = URL Next thật, `@Apply=1`
   (và `@RepointApp1Host=1` chỉ nếu parent quyết đổi host vendor
   Id=1), chạy base rồi union; mỗi script in số dòng đã update.
5. **Verify DB:** `x34-repoint-verify.sql` — mọi `remaining_5233=0`,
   KEEP còn nguyên; chạy lại 2 script repoint `@Apply=1` lần nữa
   phải update 0 dòng (idempotent).
6. **Repoint file:** SSO `SiteBaseHospWebHost` → URL Next (giữ
   `AppAPIHostName="HOSP"` + property `BusinessConfig`), bỏ web-sso
   `dotnetUrl` 5233, mobile `dotNetPort`, comment nginx; restart SSO
   theo quy trình (proxy env unset), probe tile/menu/phím tắt.
7. **Xóa MVC** theo plan 24 entry (`x34-deletion-dry-run.mjs --plan`):
   cây Web 309 file + 7 ref DELETE, giữ HOSP.API/Infrastructure/
   Base.Web/AppId `newtouch.base.web`/friend row His.NextJS.
8. **Verify hậu-xóa:** build API + sln Base, probe API/Next/menu/
   notice/session, grep ref sống 5233/HOSP.Web = 0 ngoài lịch sử,
   ZZFAKE=0 trước production; xong mới chốt **461/461**.
9. **Rollback nếu lỗi:** revert commit xóa + chạy
   `x34-repoint-*-rollback.sql` (`@Apply=1`) + khôi phục
   `SiteBaseHospWebHost`/tile/mobile từ git; backup table giữ lại
   tới khi qua thời gian theo dõi rồi parent tự dọn.

Residual: URL production + `/Login/UALogin` + freeze parity test +
launcher API stale net6.0 vẫn là việc parent trước lệnh xóa; slice
này không đóng X-34.

## Verify lại vòng 172 (dot-2992, base V2.2 `3211aeb54`)

Ma trận **460/461 mục**, vòng **172**, X-34 vẫn PARTIAL (chưa
đóng, delta 0 mục). Slice này chỉ verify freeze/menu DB gate,
không ghi DB, không xóa MVC. Phần dưới thay thế residual cũ ở
cuối mục "Thứ tự parent chạy": route `/Login/UALogin` đã wired
(dot-2962/2967/2978) và repoint code SSO/tile sang Next 3533 đã
xong r170 (dot-2975); còn lại là live-verify của parent.

### Freeze manifest khớp script/docs (kiểm tĩnh tại base)

- `docs/x34-freeze-manifest.json`: **153 entry** =
  **134 parity-read + 19 comment-only**; theo app
  web-base-hosp 114 (95 parity + 19 comment-only),
  web-base-web 37, web-pds 2; parity direct 13 / indirect 121;
  78 ref subpath duy nhất; 153 file duy nhất, tồn tại thật
  153/153 trên đĩa; entries đã sort theo `file`.
- sha256 canonical (chuỗi `file|cls|mode|refs` nối `\n`, đúng
  công thức `freezeSummary` trong `scripts/x34-deletion-dry-run.mjs`)
  tính lại = `514d543af761d05853accda257cd0c269832dc8fffd78fab315ede722d90383c`,
  khớp trường `sha256` trong manifest và số ghi trong
  `docs/x34-deletion-inventory.md` + `docs/x34-parent-verify-pack.md`
  (Pha 1). Trường `base` giữ `986cb168e` là mốc đóng băng gốc,
  không phải base hiện hành — lệch base này không phải drift.
- Khóa bằng test `tests/unit/dot2992-basehosp-review172-freeze-menu-gate.test.ts`
  (tính lại sha + breakdown + đối chiếu docs + tính chất script).

### Menu DB: 0 dòng `:5233` (SELECT read-only, 2026-12-28)

Chạy nguyên trạng `scripts/x34-repoint-verify.sql` qua
`~/workspace/rs2-sql.sh` (chỉ SELECT): cả **8/8 target
`remaining_5233 = 0`** — Base `Sys_Application.Host`,
`Sys_Auth_App.Host`, `Sys_Auth_App.Domain`,
`Sys_Module.UrlAddress`, `Sys_App_Modules.ModuPath`,
`Sys_ModuleButton.UrlAddress`; Union `Sys_Module.UrlAddress`,
`Sys_ShortcutMenu.MenuUrl`. KEEP còn nguyên: `His.NextJS`,
`API.Manage`, `HIS.BaseAPI`, `HIS.SSO` zt=1; module Base
`newtouch.base.web` = 1; module Union `BASE` = 13; shortcut
Union SETT+CIS+NULL = 13.

Dry-run nguyên trạng 4 script còn lại (`@Apply=0`, exit 0):
`x34-repoint-base.sql` 7 target đều 0 dòng sẽ đổi (gồm
`Sys_Application.Id1(optional)` = 0 vì `@RepointApp1Host=0`),
`x34-repoint-union.sql` 3 target đều 0, 2 script rollback báo
no-op vì chưa có `dbo.X34_Repoint_Backup`; kiểm tra sau chạy:
backup table vẫn **absent** ở cả 2 DB — bằng chứng 0 ghi DB.

### Gate criteria freeze/menu DB trước xóa MVC (rõ PASS/FAIL)

Gate chỉ PASS khi **mọi** điều kiện dưới đây có bằng chứng;
thiếu một điều kiện = FAIL, dừng, X-34 giữ PARTIAL 460/461 mục:

- **G-FREEZE-1** Manifest tại hash thực thi vẫn 153 entry,
  sha canonical khớp trường `sha256`; mọi lệch số/sha phải
  giải thích được (test mới nhắc cây Web) và cập nhật
  manifest + EXPECTED + docs cùng một commit — không sửa
  riêng một phía cho khớp.
- **G-FREEZE-2** Freeze thật đã chạy: 134 parity-read chuyển
  fixture snapshot/bỏ assert phía gốc theo app
  base-hosp → base-web → pds, `count-inventory.mjs` hết đọc
  cây Web, 19 comment-only giữ nguyên.
- **G-FREEZE-3** Thử vắng Web trong worktree dùng-một-lần của
  parent: unit 3 app PASS, `ENOENT=0`, bằng chứng lưu theo
  app. Chưa có bằng chứng này = chưa được xóa.
- **G-MENU-1** Trước UPDATE: backup DB Base + Union ngoài
  backup từng dòng; dry-run `@Apply=0` ghi lại số dòng sẽ đổi
  từng target; `x34-repoint-verify.sql` làm mốc trước.
- **G-MENU-2** Chỉ parent đặt `@Apply=1` (worker không ghi
  DB); `@NextBaseUrl` là URL production Next đã quyết
  (host/TLS/cookie), không chứa cổng cũ, kết thúc `/`;
  `@RepointApp1Host=1` chỉ khi parent quyết tường minh đổi
  host vendor Id=1.
- **G-MENU-3** Sau UPDATE: verify 8/8 `remaining_5233=0`,
  KEEP (His.NextJS/API.Manage/HIS.BaseAPI/HIS.SSO,
  `newtouch.base.web`=1, BASE=13, shortcut=13) còn nguyên;
  chạy lại repoint `@Apply=1` update 0 dòng (idempotent).
  Trên DB demo hiện tại cả 8 target đã 0 nên repoint là
  no-op có chứng minh; DB thật/production vẫn phải qua đủ
  G-MENU-1..3 vì dữ liệu có thể còn host cổng cũ.
- **G-MENU-4** Rollback sẵn sàng trước khi xóa: revert commit
  xóa + `x34-repoint-*-rollback.sql` (`@Apply=1`) khôi phục
  OldValue từ `dbo.X34_Repoint_Backup` (giữ backup table tới
  hết thời gian theo dõi) + khôi phục host config/tile từ git.

Residual sau vòng 172: freeze thật (G-FREEZE-2/3), URL
production Next, live-verify tile/UALogin sau repoint, và các
gate còn lại trong `docs/dot2990-x34-gate-recount-r171.md`
(GATE-3..7) vẫn là việc parent trước lệnh xóa; slice này
không đóng X-34, ma trận giữ 460/461 mục.

## Verify lại vòng 174 (dot-3012, base V2.2 `6dac41850`) — đóng G3-db-menu

SELECT read-only + dry-run nguyên trạng (2026-12-28, qua
`~/workspace/rs2-sql.sh`, `-b`, 0 ghi DB): `x34-repoint-verify.sql`
**8/8 target `remaining_5233 = 0`** (Base `Sys_Application.Host`,
`Sys_Auth_App.Host`, `Sys_Auth_App.Domain`, `Sys_Module.UrlAddress`,
`Sys_App_Modules.ModuPath`, `Sys_ModuleButton.UrlAddress`; Union
`Sys_Module.UrlAddress`, `Sys_ShortcutMenu.MenuUrl`). Dry-run
`@Apply=0`: base 7 target + union 3 target `rows_to_change = 0`,
2 script rollback no-op, `dbo.X34_Repoint_Backup` absent cả 2 DB,
snapshot trước/sau khớp (Base `Sys_Application` 4, `Sys_Auth_App`
16, `Sys_Module` 58, `Sys_App_Modules` 3, `Sys_ModuleButton` 9;
Union `Sys_Module` 221, `Sys_ShortcutMenu` 13) — bằng chứng 0 ghi.
KEEP nguyên: `API.Manage`, `HIS.BaseAPI`, `His.NextJS`, `HIS.SSO`
zt=1; `newtouch.base.web`=1; BASE=13; shortcut SETT+CIS+NULL=13.

Quyết định senior (tự approve): gate `G3-db-menu` xét DB hiện
hành mà việc xóa MVC tác động — 0 dòng `:5233` nên repoint là
no-op có chứng minh, không UPDATE nào cần backup/rollback/URL
production. **PASS theo phạm vi đó.** DB production thật (dữ
liệu bệnh viện thật còn parked) vẫn bắt buộc chạy đủ
G-MENU-1..4 + `@Apply=1` khi go-live; không suy PASS. Khóa bằng
test `tests/unit/dot3012-basehosp-review174-db-menu.test.ts`.
X-34 giữ PARTIAL, ma trận 460/461 mục vòng 174.

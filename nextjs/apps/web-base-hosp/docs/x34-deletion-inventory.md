# X-34 — Deletion inventory Web MVC HOSP.Web (verify r164, dot-2929)

> Base V2.2 `92bb3d169`. **KHÔNG xóa gì trong slice này.** Xóa thật
> chỉ parent thực thi khi ma trận hiệu dụng 461/461 + parent verify
> (luật 2026-12-22). X-34 giữ PARTIAL, không tự promote.
> Nguồn máy đọc: `scripts/x34-deletion-dry-run.mjs`
> (`--check` / `--plan` / `--checklist` / `--freeze` / `--json`),
> manifest đóng băng `docs/x34-freeze-manifest.json`, chi tiết lịch
> sử r159–r163 trong `docs/test-deploy-matrix.md`.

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

## Blocker còn nguyên (dry-run in 4 BLOCKER)

1. Ma trận review-100 chưa 461/461 + parent verify (gate xóa).
2. Next chưa có legacy route `/Login/UALogin` — repoint SSO tile
   sớm sẽ 404.
3. Freeze test parity-read + `count-inventory.mjs` trước khi xóa
   (mới inventory/manifest, chưa fixture/rewrite).
4. URL production Next + menu DB (`Sys_Application.Host`/
   `Sys_ShortcutMenu`) parent repoint, kèm backup/rollback.

Ngoài repo: cron/watchdog/systemd/launcher máy thật còn trỏ
5233/`run-base-hosp.sh` không thấy bằng git — parent rà trước
lệnh xóa. Rollback = revert commit xóa + khôi phục menu DB từ
backup; ZZFAKE=0 trước production.

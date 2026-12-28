# X-34 — Gói parent-verify xóa Web MVC HOSP.Web (r168, dot-2965)

> Base `cc463fc53`, ma trận hiệu dụng **460/461 mục, chỉ X-34
> PARTIAL** (77 mục signed-off 2026-12-25 đã trừ). Gói này là
> checklist lệnh-chính-xác để **parent** thực thi và ký từng pha;
> worker KHÔNG tự xóa MVC, không merge/push/login/build nặng.
> X-34 giữ PARTIAL, không tự promote.
>
> **Logic gate (tránh vòng tròn):** kích hoạt gói ở 460/461
> (X-21 đã PASS live, chỉ X-34 còn) → parent xóa + verify
> hậu-xóa PASS → mới chốt **461/461**. Không chờ 461/461 trước
> khi xóa vì chính việc xóa + verify là mục cuối.
>
> Nguồn số đếm: `docs/x34-deletion-inventory.md` (r164–r167) +
> dry-run chỉ-đọc `scripts/x34-deletion-dry-run.mjs`
> (`--check`/`--plan`/`--checklist`/`--freeze`/`--json`, arg lạ
> exit 2, guard allowlist 24 entry). Tại `cc463fc53` dry-run
> `--check` exit 0, drift/missing/guard-violation = 0.
> Plan 24 entry = DELETE 8 / REPOINT 4 / DB-REPOINT 2 /
> DB-KEEP 1 / KEEP 7 / FREEZE 2. Tài liệu này không sửa các
> docs X-34 khác (tránh chồng slice r168 khác).

> Đính chính dot-3016 (base `2cd7ce9de`): base-hosp 96
> parity-read + count-inventory đã freeze snapshot
> `fixtures/x34-web-snapshot`; manifest hiện hành 115 =
> 39 parity-read (base-web 37 + pds 2) + 76 comment-only,
> sha256 canonical
> `2dbdc66e46ace2912a9a22aa16b45d52b541d61eff57fe0dc9d34e0b3a7ec73a`.
> Pha 1 còn freeze 39 parity-read base-web/pds + thử vắng Web.

## Quy trình 6 bước (senior tự approve)

1. **Planning** — gom inventory r164–r167 thành một gói thực
   thi theo pha, mỗi pha có lệnh, bằng chứng phải lưu, tiêu
   chí dừng; đối chiếu file:dòng thật tại `cc463fc53`.
2. **Review (senior tự approve)** — quyết định: (a) tách 3
   commit (freeze+repoint code → xóa cây+ref → chốt ma trận)
   để rollback từng lớp; (b) repoint menu DB **trước** lệnh
   xóa (Next đã sống, kiểm menu được khi Web còn đó làm
   đường lui); (c) build/run proof API lấy **baseline trước
   xóa** rồi lặp lại nguyên lệnh hậu-xóa, so mã HTTP chứ
   không đoán 200; (d) dry-run `--check` hậu-xóa sẽ fail theo
   thiết kế (số chốt pre-delete) — parent cập nhật EXPECTED/
   manifest cùng commit xóa, không coi đó là regression.
3. **Development** — chỉ tài liệu này + lock test dot2965.
4. **Testing** — dry-run `--check` exit 0 tại base; targeted
   vitest dot2965; eslint targeted file test.
5. **Review** — số đếm khớp dry-run `--plan`/`--checklist`
   thật (309/38/348/138, freeze 153, plan 24, blocker 4).
7. **Đính chính r170 (dot-2978, base `cdfde5052`)** — blocker
   UALogin cũ stale: route `/Login/UALogin` đã wired r168
   dot-2962 (middleware `resolveLegacyLoginAction` → rewrite
   `/api/auth/sso-adopt`) + audit r169 dot-2967; dry-run nay
   dò wiring máy-đọc (`legacyUaLoginWired=1`) thay literal
   sai. Pha 2 sửa SDK `~/workspace/dotnet8` (SDK `~/.dotnet`
   6.0.428 build net8.0 đỏ NETSDK1045, đo r167) và bỏ gate
   build toàn sln (mismatch TFM Base.Web net6.0 →
   Infrastructure net8.0 có từ trước xóa; proof phân biệt là
   build csproj API + `sln list`, khớp `API_PROOF_PLAN`).
6. **Publishing** — commit local branch slice, chờ parent;
   xóa thật chỉ parent chạy gói này khi đủ điều kiện Pha 0.

## Đính chính r172 (dot-2994, base `3211aeb54`, 460/461 mục vòng 172)

> Thay trạng thái gate cũ ở Pha 0/S4 khi mâu thuẫn: dry-run
> `--check` đã xanh (dot-2984), UALogin + tile SSO live PASS
> r171 (tile popup Next 3533 desktop, home desktop+mobile,
> idle 11,9 phút, URL đích không `access_token`) — phần
> live-verify S4 đóng. Residual mới tách riêng: slash cuối
> `/LoGiN/UaLoGiN/` 308 Location còn `Access_Token` cùng host;
> slice1 r172 chưa merge tại base này nên là blocker
> `G3-ualogin-slash-token` trong evaluator
> `scripts/x34-parent-verify-r169.mjs` (fail-closed tới khi
> fix merge + live re-probe sạch token mọi hop). Blocker còn
> lại: freeze thật S3, mobile `dotNetPort`/nginx comment,
> menu DB SELECT/backup/rollback S6, API baseline + launcher
> `run-base-api.sh:14` net6.0 stale S7, URL production S5,
> ZZFAKE/cron S12. Verdict **NOT_READY**; không tự promote/
> xóa MVC; READY chỉ khi mọi gate PASS, xóa + verify hậu-xóa
> mới chốt 461/461 mục.

## Đính chính r173 (dot-3004, base `56b6f4ed8`, 460/461 mục vòng 173)

> Trạng thái này thắng đính chính r172 khi mâu thuẫn. Các slice
> r172 đã merge vào base: slash-token dot-2997 + live r172 PASS
> (302 sạch token, không 308) → `G3-ualogin-slash-token` PASS,
> hết blocker slash; freeze/menu dot-2992 verify manifest 153
> khớp sha + menu DB demo 8/8 `remaining_5233=0` (repoint
> dry-run no-op, 0 ghi) nhưng freeze thật + DB đích/production
> chưa ký; mobile/nginx/launcher dot-2993 chỉ gate/comment
> (mobile `dotNetPort` 0 consumer runtime, nginx 0 upstream
> 5233, comment launcher API 5333) — giá trị mobile/nginx
> comment và DLL `net6.0` stale dòng 14 launcher vẫn còn.
> Evaluator r173: **7 PASS / 4 PENDING / 0 FAIL, verdict
> NOT_READY**; blocker còn đúng 4: `G1-freeze` (Pha 1),
> `G3-tile` (Pha 3 atomic mobile/nginx/needle), `G3-db-menu`
> (Pha 3 URL production + G-MENU-1..4 DB đích),
> `G2-api-baseline` (Pha 2 sửa launcher net8.0 + baseline).
> Lệnh parent từng pha + rollback: Pha 0–6 dưới đây, tóm tắt
> lệnh ở mục r173 của `docs/x34-parent-verify-r169.md`.
> Không tự promote/xóa MVC; READY khi mọi gate PASS, xóa +
> verify hậu-xóa mới chốt 461/461 mục.

## Pha 0 — Điều kiện kích hoạt + tiêu chí DỪNG ngay

Chạy trước, lưu output vào biên bản parent:

```bash
git rev-parse HEAD            # ghi hash thực thi, so cc463fc53 trở đi
node nextjs/apps/web-base-hosp/scripts/x34-deletion-dry-run.mjs --check
echo "exit=$?"                # phải 0, drift/missing/guard = 0
node nextjs/apps/web-base-hosp/scripts/x34-deletion-dry-run.mjs --plan
node nextjs/apps/web-base-hosp/scripts/x34-deletion-dry-run.mjs --checklist
```

DỪNG (không sang pha sau, ghi lý do, X-34 giữ PARTIAL) nếu
bất kỳ điều nào sau đây đúng:

| # | Tiêu chí dừng |
|---|---|
| S1 | Ma trận ≠ 460/461 (còn mục PARTIAL khác ngoài X-34) hoặc 77 signed-off bị mở lại |
| S2 | Dry-run `--check` exit ≠ 0, drift/missing/guard-violation ≠ 0, ref sống chưa phân loại ≠ 0 |
| S3 | Freeze chưa xong: còn parity-read đọc cây Web, thử vắng Web ENOENT > 0 (Pha 1) |
| S4 | Legacy route `/Login/UALogin` mất wiring (`legacyUaLoginWired≠1` trong dry-run) **hoặc** chưa live-verify tile SSO sau repoint host — tile có thể 404 |
| S5 | URL production Next (host/TLS/cookie) chưa quyết → chưa chốt được giá trị repoint SSO/menu |
| S6 | SELECT menu DB ra dòng ngoài dự kiến (Host/MenuUrl lạ, số dòng ≠ biên bản) hoặc chưa có backup + rollback SQL |
| S7 | Baseline build/run API (Pha 2) fail, hoặc launcher API stale net6.0 chưa sửa/verify run-copy |
| S8 | Live-check desktop/mobile sau login chưa PASS, session idle timeout, hoặc có POST ghi ngoài ZZFAKE đảo ngược được |
| S9 | Login probe fail 1 lần → dừng điều tra, không retry (luật khóa tài khoản demo) |
| S10 | RAM dưới gate build của portal / có build khác đang chạy — xếp hàng, không ép build |
| S11 | Bất kỳ bước nào chạm HO71, cây HOSP.API/Infrastructure/Base.Web theo hướng DELETE/REPOINT, hoặc AppId `newtouch.base.web` |
| S12 | ZZFAKE ≠ 0 khi xét production; cron/watchdog/systemd ngoài repo còn trỏ 5233/`run-base-hosp.sh` chưa rà |

4 blocker dry-run in ra tại base (gate parent + live-verify
UALogin sau repoint S4 + freeze S3 + URL/menu S5/S6; r170
blocker UALogin không còn là "chưa có route") — việc parent đóng trước lệnh xóa, không phải lý do
worker tự xóa hay tự promote.

## Pha 1 — Freeze 153 parity test (trước mọi lệnh xóa)

Số chốt: **153 = 134 parity-read** (web-base-hosp 95 +
web-base-web 37 + web-pds 2; direct 13 / indirect 121;
78 subpath, literal missing 0) **+ 19 comment-only**;
manifest `docs/x34-freeze-manifest.json` 153 entry (entry
comment-only dot2962 thêm r169 dot-2969; xem đính chính
r169 trong `docs/x34-deletion-inventory.md`), base
`986cb168e`, sha256 canonical
`514d543af761d05853accda257cd0c269832dc8fffd78fab315ede722d90383c`;
cộng `scripts/count-inventory.mjs` (1 ref cây Web).

Thứ tự parent làm (commit riêng, trước commit xóa):

1. Theo từng app base-hosp → base-web → pds: mỗi parity-read
   chuyển sang fixture snapshot của file gốc cần assert, hoặc
   bỏ assert phía gốc giữ assert phía Next; 19 comment-only
   giữ nguyên. Không sửa EXPECTED/manifest cho khớp nếu chưa
   giải thích được lệch.
2. `count-inventory.mjs`: đóng băng số đếm/fixture hoặc gỡ
   phần đọc cây Web.
3. Thử vắng Web **trong worktree dùng-một-lần của parent**
   (không đụng cây thật ở worktree chính):

   ```bash
   git worktree add --detach /tmp/x34-absent <hash-thực-thi>
   rm -rf /tmp/x34-absent/Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web
   # chạy unit 3 app trong worktree đó (lệnh test của từng app),
   # grep output: ENOENT phải = 0, unit PASS cả 3 app
   git worktree remove /tmp/x34-absent
   ```

4. Bằng chứng lưu: danh sách 134 file đã freeze theo app,
   output unit 3 app + `ENOENT=0`, diff manifest/EXPECTED
   (nếu đổi) kèm lý do. Chưa đủ → S3 dừng.

## Pha 2 — KEEP API build/run proof (baseline → hậu-xóa)

KEEP nguyên vẹn: HOSP.API **38 file net8.0 cổng 5333** (gồm
`Hubs/NoticeHub.cs` `/signalr` + ticket verifier Next đang
dùng — trùng tên hub Web bị xóa, cấm xóa theo grep tên),
Infrastructure **348**, Base.Web **138 cổng 5238** (portal
khác, chưa tới lượt), `BusinessConfig.SiteBaseHospWebHost`
property, AppId `newtouch.base.web` trong Next BFF (2 code
ref) + friend row His.NextJS + đăng ký app/menu DB,
`his-dll-common/Net6`, Next web-base-hosp cổng 3533.
Chứng minh tham chiếu đã có: API closure 2 project
(API → Infrastructure), 15 HintPath đều dưới
`his-dll-common/Net6`, 22 PackageReference, chạm cây Web 0;
0 ProjectReference tới Web; compose `hospapi` độc lập
`basehosp`; `Program.cs` API `UseUrls(ASPNETCORE_URLS ??
http://127.0.0.1:5333)`, `MapHub<NoticeHub>("/signalr")`,
`MapControllers()`.

Trước xóa, parent sửa/verify launcher API stale:
`run-base-api.sh` còn trỏ `bin/Release/net6.0/...HOSP.API.dll`
trong khi API net8.0 (1 file stale toàn repo) — sửa sang
net8.0 ở commit riêng hoặc xác nhận run-copy không dùng
launcher này; chưa xong → S7.

Baseline (trước xóa) và lặp lại **nguyên lệnh** hậu-xóa,
so kết quả từng dòng:

```bash
# Build API-only dưới flock + RAM gate S10 (available >=1400MB).
# SDK BẮT BUỘC ~/workspace/dotnet8: ~/.dotnet là SDK 6.0.428,
# build net8.0 đỏ NETSDK1045 (đo thật r167).
flock ~/workspace/heavy-gate.lock timeout 900 ~/workspace/dotnet8/dotnet build \
  Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Newtouch.HIS.Base.HOSP.API.csproj \
  -c Release --nologo -m:1
# Graph solution (KHÔNG gate build toàn sln: Base.Web net6.0 ->
# Infrastructure net8.0 mismatch TFM có từ trước xóa, đỏ không
# phân biệt được lỗi xóa; hậu-xóa list phải đúng 3 project)
~/workspace/dotnet8/dotnet sln Newtouch.HIS.Base/Newtouch.HIS.Base.sln list
# Run probe cổng tạm (không tranh 5333), env DB/Redis/secret
# parent cấp như launcher, proxy env unset, không ghi secret
ASPNETCORE_URLS=http://127.0.0.1:15333 ~/workspace/dotnet8/dotnet \
  Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll &
# Probe hiệu chuẩn r167 trên 5333, cổng tạm phải khớp nguyên:
# GET / 404, GET /signalr 400, POST negotiate không auth 401,
# GET /api/Auth/GetToken 405. Refused/500 = FAIL.
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:15333/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:15333/signalr
curl -s -o /dev/null -w '%{http_code}\n' -X POST 'http://127.0.0.1:15333/signalr/negotiate?negotiateVersion=1'
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:15333/api/Auth/GetToken
# Dừng tiến trình probe bằng đúng PID đã verify cmdline.
```

Cộng probe sống qua harness live-checker của parent (login
theo luật S9, menu dynamic, notice, session idle desktop +
mobile, 0 POST ghi ngoài ZZFAKE) trước và sau xóa; lệch
baseline bất kỳ → dừng/rollback theo Pha 6.

## Pha 3 — Repoint (commit riêng, trước commit xóa)

| Ref | File:dòng tại base | Việc chính xác |
|---|---|---|
| SSO host | `Newtouch.HIS.SSO/HIS.SSO/appsettings.json:102` | Chỉ đổi **giá trị** `SiteBaseHospWebHost` từ `http://127.0.0.1:5233/` sang URL Next thật (staging `http://127.0.0.1:3533/`). GIỮ key, GIỮ `AppAPIHostName.SiteBaseHospWebHost="HOSP"` (dòng 133, reflection `GetUALoginAddres` match theo tên rồi ghép `Login/UALogin?...`), GIỮ property ở `Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Conf/BusinessConfig.cs:106`. Điều kiện S4/S5 phải đóng trước |
| web-sso tile | `nextjs/apps/web-sso/src/app/page.tsx:55` | Bỏ `dotnetUrl` 5233 của tile HOSP, giữ `nextUrl` Next `/login` |
| mobile | `nextjs/apps/mobile/src/features/base/module.ts:14` | Gỡ/đổi `dotNetPort: 5233` + sửa `src/lib/__tests__/modules.test.ts` expect 5233 cùng commit |
| nginx | `proxy/nginx.conf:4` | Chỉ comment liệt kê cổng (không upstream 5233 thật) — sửa comment |

Menu DB (parent chạy DB thật, `sqlcmd -b`, xác định DB chứa
bảng từ connection config và ghi vào biên bản — gói này
không đoán tên DB):

```sql
-- 1) Kiểm trước (chỉ SELECT), lưu kết quả:
SELECT Id, Name, Host, zt FROM Sys_Application
 WHERE Id = 'HOSP' OR Host LIKE '%:5233%';
SELECT AppId, MenuUrl, COUNT(*) AS n FROM Sys_ShortcutMenu
 WHERE AppId = 'HOSP' OR MenuUrl LIKE '%:5233%'
 GROUP BY AppId, MenuUrl;
-- 2) Backup đúng các dòng sẽ sửa (bảng backup có ngày hoặc
--    export file) + viết rollback SQL khôi phục Host/MenuUrl
--    gốc TRƯỚC khi UPDATE. Chưa có → S6 dừng.
-- 3) UPDATE chỉ dòng Host/MenuUrl chứa :5233 sang URL Next;
--    GIỮ dòng app HOSP (menu/quyền còn dùng), kiểm @@ROWCOUNT
--    bằng đúng số dòng SELECT ở bước 1.
-- 4) SELECT lại: còn 0 dòng chứa :5233; menu/phím tắt mở
--    được Next. DB-KEEP: Sys_Module.UrlAddress +
--    Sys_App_Modules giữ nguyên (Next dynamic menu đã map);
--    không gỡ AppId newtouch.base.web / friend row.
```

## Pha 4 — Xóa MVC (commit xóa riêng, chỉ parent)

Chỉ khi Pha 0–3 ký đủ. Thứ tự trong một commit xóa:

```bash
# 1) Cây Web MVC 309 file (Views 132/Areas 74/Controllers 52/
#    wwwroot 37/Shims 5/Hubs 2/Helpers 2/Configs 1/Models 1/
#    csproj net6.0/Program.cs/appsettings.json)
git rm -r Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web
# 2) Launcher Web (nguyên file) — đã rà cron/watchdog ngoài repo (S12)
git rm run-base-hosp.sh run-hosp-stg.sh
git status --short   # đối chiếu: đúng cây Web + 2 launcher, không lan API/Infra/Base.Web/HO71
```

3. **Solution** `Newtouch.HIS.Base/Newtouch.HIS.Base.sln`:
   xóa block Project HOSP.Web (dòng 8) + 4 dòng
   `ProjectConfigurationPlatforms` cùng GUID
   `{09F67705-2AE3-4ECD-9556-37E430771A7A}` (dòng 27–30);
   giữ Infrastructure/Base.Web/HOSP.API. Sót 1 dòng GUID là
   sln build lỗi.
4. **Docker** `docker-compose.yml:359`: xóa nguyên block
   service `basehosp` (PROJECT/DLL HOSP.Web, PORT/ports 5233,
   image `openhis-basehosp:local`, healthcheck
   `/Login/Index`); giữ `hospapi` 5333 nguyên vẹn.
5. **setup.sh**: bỏ `5233` khỏi `ALL_PORTS` (dòng 76) + sửa
   dòng mô tả cổng Base HOSP 5233 (dòng 316).
6. **scripts/redesign/sync-assets.sh**: gỡ 2 entry cây Web
   (dòng 24, 114).
7. **DOCKER-SETUP.md:119**: tách dòng `` `basehosp` /
   `hospapi` `` thành chỉ `hospapi` 5333.
8. Cập nhật số chốt dry-run trong cùng commit: EXPECTED/
   manifest/docs chuyển sang trạng thái hậu-xóa (webFiles 0,
   ref DELETE đã hết) — không để `--check` đỏ vì số chốt cũ,
   cũng không nới guard allowlist.

Cấm trong commit xóa: sửa logic API/Next, gỡ AppId/menu DB,
đụng HO71, cap SQL, đổi secret/launcher API (đã tách Pha 2).

## Pha 5 — Verify hậu-xóa → chốt 461/461

Tất cả PASS mới chốt 461/461; một mục fail → Pha 6.

```bash
node nextjs/apps/web-base-hosp/scripts/x34-deletion-dry-run.mjs --check  # exit 0 với số chốt mới
git grep -n "HOSP\.Web" -- ':!nextjs/apps/web-base-hosp/docs'  # ref sống = 0 (historical docs còn lại là lịch sử)
docker compose config >/dev/null   # không còn service basehosp, hospapi còn
# Lặp nguyên lệnh Pha 2: build API (dotnet8, flock/RAM) + sln list 3 project, run probe 404/400/401/405 so baseline
# Next: targeted vitest + eslint, /api/health trên 3533
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3533/api/health
ss -ltn | grep 5233 || echo "5233 da dong"   # listener Web đã hết
```

Cộng: live-check desktop + mobile sau login (chức năng/
nghiệp vụ/giao diện/session idle không timeout, menu dynamic
+ notice còn sống, 0 POST ghi ngoài ZZFAKE), tile SSO mở
Next không 404, unit 3 app freeze PASS ENOENT=0 trên cây
thật, ZZFAKE=0 trước production (S12). Parent ghi biên bản
từng mục + hash commit xóa, cập nhật ma trận X-34 PASS →
**461/461**, push ls-remote verify, xóa branch đã merge.

## Pha 6 — Rollback

Kích hoạt khi: build/run API lệch baseline, login/menu/
notice vỡ, tile 404, unit ENOENT > 0, hoặc SELECT hậu-UPDATE
còn dòng `:5233` ngoài dự kiến mà không sửa tiến được an
toàn trong cùng cửa sổ thay đổi.

1. `git revert <commit-xóa>` (không reset --hard lịch sử đã
   push); nếu repoint code cũng là nguyên nhân, revert tiếp
   commit repoint theo thứ tự ngược.
2. Khôi phục menu DB từ backup Pha 3 bằng rollback SQL đã
   viết trước; SELECT xác nhận Host/MenuUrl gốc trở lại.
3. Khôi phục giá trị SSO `SiteBaseHospWebHost` gốc nếu đã
   đổi; khởi động lại Web 5233 bằng launcher đã khôi phục
   (chỉ khi thật cần đường lui), probe `/Login/Index`.
4. X-34 quay lại PARTIAL, ma trận 460/461, ghi rõ mục fail +
   bằng chứng; không chốt 461/461, không xóa lại cho tới khi
   nguyên nhân có fix + freeze/baseline chạy lại từ Pha 0.

## Bảng ký parent (điền khi thực thi)

| Pha | Bằng chứng phải lưu | Ký/ngày |
|---|---|---|
| 0 Gate + dừng | output dry-run `--check/--plan/--checklist`, hash thực thi, S1–S12 rà | |
| 1 Freeze 153 | 134 file theo app, unit 3 app ENOENT=0 vắng Web, count-inventory | |
| 2 API baseline | build API dotnet8 + sln list, probe 404/400/401/405, launcher net8.0, live-check trước | |
| 3 Repoint | diff SSO/tile/mobile/nginx, SELECT+backup+rollback SQL, SELECT hậu-UPDATE | |
| 4 Xóa | `git status` trước commit, hash commit xóa, diff sln/docker/setup/sync/docs | |
| 5 Hậu-xóa | dry-run số chốt mới, grep ref sống, compose config, build/run so baseline, health, live desktop/mobile, ZZFAKE=0 | |
| 6 Rollback (nếu có) | mục fail, revert hash, SELECT khôi phục DB | |

## Cập nhật r174 (dot-3013) — lệnh xóa X-34 chi tiết, senior tự approve

Base V2.2 `6dac41850`, ma trận **460/461 mục, vòng 174**, chỉ
X-34 PARTIAL, delta 0. Mục này là bản áp vào repo của pack
slice5 vòng174 (dot-3010 bị execution-risk block, worktree
wt-3010 giữ nguyên; respawn dot-3013). Worker KHÔNG tự xóa
MVC, không merge/push/deploy, HO71 không đụng — mọi lệnh xóa
dưới đây chỉ parent thực thi sau merge vòng174 khi Pha 0 xanh.
Tại base `6dac41850` pack **chưa READY**: dry-run `--plan`
đúng plan 24 entry (DELETE 8/REPOINT 4/DB-REPOINT 2/DB-KEEP 1/
KEEP 7/FREEZE 2) nhưng còn drift 10 dòng stale sau r173
(freeze 135/96/122/115 thay 134/95/121/114, manifest sha lệch,
apiLauncherStale expected 1 got 0, net8Refs expected 0 got 1,
keepFreezeMissing 1) — slice anh em r174/integration phải
đóng, `--check` chưa exit 0 thì DỪNG, không xóa.

Quy trình 6 bước: Planning (đối chiếu inventory tại base:
cây Web **309 file** Views 132/Areas 74/Controllers 52/
wwwroot 37/Shims 5/Hubs 2/Helpers 2/Configs 1/Models 1/
csproj/Program.cs/appsettings.json; plan **24 entry** =
**DELETE 8**/REPOINT 4/DB-REPOINT 2/DB-KEEP 1/KEEP 7/FREEZE 2;
bảng **15 entry** R1–R4 + D1–D3 + S1–S7 + A1 là khung lệnh
parent) → Review (REPOINT 4/4 đã xong: SSO/tile dot-2975,
mobile/nginx dot-3000 r173, launcher API net8.0 dot-3003;
lệnh xóa chỉ còn DELETE 8 + DB verify/repoint + verify
hậu-xóa; thứ tự senior chốt: gate → DB → sửa 5 file ref →
`git rm` cây+launcher cuối → verify → chốt 461/461; mọi lệnh
sửa file có assert đếm trước/sau, lệch là dừng) →
Development (mục r174 này + test dot3013 khóa 309/DELETE 8/
15 entry, không literal tên cây/cổng Web trong test) →
Testing (targeted vitest dot3013 + eslint file test; assert
đếm thật tại base: sln GUID 5 dòng, compose block 24 dòng,
setup `23 apps` x5, sync-assets 2 entry, DOCKER-SETUP
`23 app` x8, SSO `:102` 3533/ + `:133` HOSP, mobile/nginx/
tile 0 ref cổng Web) → Review (không PASS giả: evaluator/
freeze/API baseline/DB đích vẫn là gate parent, pack chưa
READY tại base) → Publishing (commit local branch dot-3013
cho parent; không merge/push/deploy/xóa MVC, HO71 không
đụng; counts test-deploy-matrix parent fix sau merge vòng
như r173).

### Pha 0 — Gate kích hoạt (sau merge vòng174, tất cả phải xanh)

```bash
git rev-parse HEAD   # ghi hash thực thi (sau merge r174)
git status --short   # phải sạch
node nextjs/apps/web-base-hosp/scripts/x34-deletion-dry-run.mjs --check
echo "exit=$?"       # PHẢI 0, drift/missing/guard = 0
node nextjs/apps/web-base-hosp/scripts/x34-parent-verify-r169.mjs --check
echo "exit=$?"       # PHẢI 0 = READY (mọi gate PASS)
git ls-files Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web | wc -l   # = 309
```

DỪNG ngay (X-34 giữ PARTIAL 460/461) nếu: ma trận ≠ 460/461
hoặc còn PARTIAL khác; dry-run/evaluator chưa xanh (kể cả
drift freeze/launcher ở base `6dac41850` chưa được r174 đóng);
freeze thử vắng Web còn ENOENT > 0; API baseline Pha 2 chưa
PASS; SELECT DB ra dòng ngoài dự kiến hoặc chưa backup/
rollback; URL production Next chưa quyết; live desktop/mobile
sau login chưa PASS hoặc session timeout; login probe fail
1 lần (không retry); RAM dưới gate build/có build khác chạy;
cron/watchdog/systemd ngoài repo còn trỏ 5233/
`run-base-hosp.sh`; ZZFAKE ≠ 0 khi xét production; bất kỳ
bước nào chạm HO71/API/Infrastructure/Base.Web/AppId
`newtouch.base.web` theo hướng xóa.

### Pha 1 — Verify REPOINT 4/4 + DB (trước lệnh xóa, Web còn làm đường lui)

15 entry trạng thái tại base: R1 SSO
`Newtouch.HIS.SSO/HIS.SSO/appsettings.json:102`
`"SiteBaseHospWebHost": "http://127.0.0.1:3533/"` (giữ slash
cuối, giữ `:133` `"HOSP"`, giữ property BusinessConfig:106);
R2 tile web-sso chỉ `nextUrl` Next `/login`; R3 mobile gỡ
`dotNetPort` 5233 giữ `apiPort: 5333`; R4 nginx comment hết
5233 giữ 3533, 0 upstream 5233. Verify:

```bash
grep -n 'SiteBaseHospWebHost' Newtouch.HIS.SSO/HIS.SSO/appsettings.json
grep -rn '5233' nextjs/apps/mobile/src/features/base/module.ts \
  proxy/nginx.conf nextjs/apps/web-sso/src/app/page.tsx && echo STOP || echo OK
```

Production đổi URL: sửa giá trị `:102` + needle dry-run +
`BASE_HOSP_NEXT_URL` tile cùng lúc, live-verify tile/UALogin
lại trước xóa. D1/D2 DB-REPOINT + D3 DB-KEEP bằng script sẵn
có (mặc định `@Apply=0` chỉ SELECT; demo DB đã
remaining_5233=0, DB đích/production parent chạy thật):

```bash
# sqlcmd -b, DB đích parent xác định từ connection config, ghi biên bản
# 1) x34-repoint-verify.sql            -> 8 target remaining_5233 = 0?
# 2) x34-repoint-base.sql  @Apply=0    -> đếm rows_to_change, lưu output
#    x34-repoint-union.sql @Apply=0    -> như trên
# 3) Đặt @NextBaseUrl = URL Next thật (kết thúc /), @Apply=1, chạy cả 2
#    (backup tự ghi dbo.X34_Repoint_Backup trước UPDATE)
# 4) x34-repoint-verify.sql            -> remaining_5233 = 0 cả 8,
#    KEEP His.NextJS/API.Manage/HIS.BaseAPI/HIS.SSO + module
#    newtouch.base.web còn nguyên; @@ROWCOUNT khớp bước 2
```

Lệch bất kỳ → dừng, rollback DB bằng
`x34-repoint-base-rollback.sql` + `x34-repoint-union-rollback.sql`
(`@Apply=0` xem trước, `@Apply=1` khôi phục từ backup).

### Pha 2 — API baseline (trước xóa, lặp nguyên lệnh hậu-xóa)

KEEP nguyên: HOSP.API 38 file net8.0 cổng 5333 (gồm
NoticeHub `/signalr` trùng tên hub Web), Infrastructure 348,
Base.Web 138 cổng 5238, `run-base-api.sh` đã net8.0
(dot-3003, parent verify run-copy thật).

```bash
free -m   # available >= 1400MB, flock trống; thiếu thì chờ
flock ~/workspace/heavy-gate.lock timeout 900 ~/workspace/dotnet8/dotnet build \
  Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Newtouch.HIS.Base.HOSP.API.csproj \
  -c Release --nologo -m:1        # exit 0, 0 error
~/workspace/dotnet8/dotnet sln Newtouch.HIS.Base/Newtouch.HIS.Base.sln list
# trước xóa: 4 project; hậu-xóa: đúng 3 (không gate build toàn sln:
# Base.Web net6.0 -> Infrastructure net8.0 mismatch có từ trước)
ASPNETCORE_URLS=http://127.0.0.1:15333 ~/workspace/dotnet8/dotnet \
  Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll &
# env DB/Redis/secret parent cấp như launcher, proxy unset, không ghi secret
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:15333/                 # 404
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:15333/signalr          # 400
curl -s -o /dev/null -w '%{http_code}\n' -X POST 'http://127.0.0.1:15333/signalr/negotiate?negotiateVersion=1'  # 401
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:15333/api/Auth/GetToken # 405
# dừng probe bằng đúng PID đã verify cmdline; refused/500 = FAIL/dừng
```

### Pha 3 — DELETE 8 entry, một commit xóa (chỉ parent)

Thứ tự: sửa 5 file ref (S1 solution, S2 docker, S5 setup,
S6 sync-assets, S7 DOCKER-SETUP) → `git rm` launcher (S3/S4)
→ `git rm` cây Web 309 file cuối. Mọi assert lệch = dừng,
`git checkout -- <file>` khôi phục file đó, điều tra.

```bash
# S1 solution: xóa Project block dòng 8-9 + 4 dòng platform 27-30,
# GUID {09F67705-2AE3-4ECD-9556-37E430771A7A} nhắc 5 dòng -> 0
python3 - <<'PY'
p='Newtouch.HIS.Base/Newtouch.HIS.Base.sln'; s=open(p).read().splitlines(True)
g='{09F67705-2AE3-4ECD-9556-37E430771A7A}'
assert sum(g in l for l in s)==5, 'GUID count != 5'
out=[]; i=0
while i < len(s):
    if g in s[i] and s[i].startswith('Project('):
        assert s[i+1].strip()=='EndProject'; i+=2; continue
    if g in s[i]: i+=1; continue
    out.append(s[i]); i+=1
assert len(s)-len(out)==6
open(p,'w').writelines(out)
PY
grep -c '09F67705' Newtouch.HIS.Base/Newtouch.HIS.Base.sln || echo "GUID=0 OK"

# S2 docker: xóa block basehosp dòng 359-382 (24 dòng gồm trống cuối),
# giữ hospapi 5333 ngay sau; 0 depends_on trỏ basehosp (đã verify)
python3 - <<'PY'
p='docker-compose.yml'; s=open(p).read().splitlines(True)
a=[i for i,l in enumerate(s) if l.rstrip()=='  basehosp:']
b=[i for i,l in enumerate(s) if l.rstrip()=='  hospapi:']
assert len(a)==1 and len(b)==1 and b[0]-a[0]==24, (a,b)
open(p,'w').writelines(s[:a[0]]+s[b[0]:])
PY
grep -n 'basehosp' docker-compose.yml && echo STOP || echo OK
docker compose --profile all config --services | grep -x hospapi

# S5 setup.sh: ALL_PORTS dòng 76 bỏ 5233, mô tả dòng 316, 23 apps x5 -> 22
test "$(grep -c '23 apps' setup.sh)" = 5
sed -i 's/5232 5233 5234/5232 5234/; s/Base HOSP 5233, //; s/23 apps/22 apps/g' setup.sh
grep -n '5233' setup.sh && echo STOP || echo OK
bash -n setup.sh

# S6 sync-assets: gỡ đúng 2 entry cây Web (dòng 24, 114), mảng 10->9
test "$(grep -c 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web' scripts/redesign/sync-assets.sh)" = 2
sed -i '\|Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web|d' scripts/redesign/sync-assets.sh
grep -c 'HOSP.Web' scripts/redesign/sync-assets.sh || echo "0 OK"
bash -n scripts/redesign/sync-assets.sh

# S7 DOCKER-SETUP: dòng 119 chỉ hospapi; đếm 23 app x8 -> 22,
# 19/23 -> 18/22, 20 profile all -> 19
test "$(grep -o '23 app' DOCKER-SETUP.md | wc -l)" = 8
python3 - <<'PY'
p='DOCKER-SETUP.md'; s=open(p).read()
old='| `basehosp` / `hospapi` | 5233 / 5333 | Base HOSP Web / API | profile `all` |'
assert s.count(old)==1
s=s.replace(old,'| `hospapi` | 5333 | Base HOSP API | profile `all` |')
s=s.replace('19/23','18/22').replace('20 profile','19 profile')
s=s.replace('23 app','22 app')
assert '23 app' not in s and 'basehosp' not in s
open(p,'w').write(s)
PY

# S3+S4 launcher nguyên file (đã rà cron/watchdog ngoài repo ở Pha 0)
git rm run-base-hosp.sh run-hosp-stg.sh
# Entry 1: cây Web MVC 309 file
git rm -r Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web

# Đối chiếu trước commit: đúng 311 file xóa (309+2) + 5 file sửa ref
# (+ số chốt dry-run/manifest/docs hậu-xóa parent cập nhật cùng commit,
#  webFiles 0, không nới guard allowlist); không lan API/Infra/Base.Web/HO71
git status --short | wc -l
git diff --cached --stat | tail -1
git diff --stat
```

Cấm trong commit xóa: sửa logic API/Next, gỡ AppId/menu DB,
đụng HO71, đổi secret/launcher API, cap SQL.

### Pha 4 — Verify hậu-xóa → chốt 461/461

Tất cả PASS mới chốt; một mục fail → Pha 5 rollback.

```bash
node nextjs/apps/web-base-hosp/scripts/x34-deletion-dry-run.mjs --check  # exit 0 số chốt mới
~/workspace/dotnet8/dotnet sln Newtouch.HIS.Base/Newtouch.HIS.Base.sln list  # đúng 3 project
docker compose --profile all config >/dev/null   # không basehosp, hospapi còn
bash -n setup.sh scripts/redesign/sync-assets.sh
git grep -n 'HOSP\.Web' -- ':!nextjs/apps/web-base-hosp/docs' ':!nextjs/apps/web-base-hosp/tests' || echo "ref song=0"
ss -ltn | grep ':5233' && echo STOP || echo "5233 da dong"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3533/api/health   # 200
# Lặp NGUYÊN lệnh Pha 2: build API + probe 15333 404/400/401/405 so baseline
```

Cộng live-check parent/web-checker: desktop + mobile sau
login (chức năng/nghiệp vụ/giao diện, session idle không
timeout, menu dynamic + notice sống, tile SSO mở Next không
404, UALogin không token ở URL đích, 0 POST ghi ngoài ZZFAKE
đảo ngược), unit 3 app freeze PASS ENOENT=0 trên cây thật,
ZZFAKE=0 trước production. Parent ghi biên bản + hash commit
xóa, cập nhật ma trận X-34 PASS → **461/461 mục**, commit
chốt riêng, push + ls-remote verify, xóa branch đã merge.

### Pha 5 — Rollback

Kích hoạt khi build/run API lệch baseline, login/menu/notice
vỡ, tile 404, ENOENT > 0, DB còn dòng `:5233` ngoài dự kiến
không sửa tiến an toàn được trong cửa sổ thay đổi:

1. `git revert <commit-xóa>` (không reset --hard lịch sử đã
   push); repoint code là nguyên nhân thì revert tiếp theo
   thứ tự ngược.
2. DB: `x34-repoint-*-rollback.sql` `@Apply=1` khôi phục từ
   `X34_Repoint_Backup`; chạy `x34-repoint-verify.sql` xác
   nhận Host/MenuUrl gốc trở lại.
3. SSO `SiteBaseHospWebHost` trả giá trị gốc nếu đã đổi;
   khởi động lại Web 5233 bằng launcher đã khôi phục (chỉ khi
   thật cần đường lui), probe `/Login/Index`.
4. X-34 về PARTIAL, ma trận 460/461, ghi mục fail + bằng
   chứng; không xóa lại tới khi fix + chạy lại từ Pha 0.

### Test khóa pack r174 (dot-3013)

`tests/unit/dot3013-basehosp-review174-delete-pack.test.ts`
đọc mục r174 này + inventory, assert: `309 file`, `DELETE 8`,
`15 entry`, plan `24 entry`, từng lệnh `git rm -r` cây Web/
2 launcher, GUID sln, block compose 24 dòng, setup/sync/
DOCKER assert đếm, REPOINT 4/4 + DB script `@Apply=0/1`,
probe `404/400/401/405`, health 3533, `461/461`, rollback
`git revert`, tiêu chí DỪNG + drift base `6dac41850`; đồng
thời assert pack không ghi READY tại base.

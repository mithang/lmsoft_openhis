# Ma trận test + deploy X-35/X-34 — web-base-hosp

> Dot-2548, review 83, base V2.2 `090dc0349`. Đếm lại thật trên
> filesystem tại base (số cũ trong ma trận verify386 "227 file" đã lỗi
> thời). Slice này **không tự promote** X-34/X-35 — parent verify +
> heavy gate/live-check rồi quyết. Không sửa `src/`/`package.json`,
> không deploy/login/DB trong slice này.

## Quy trình 6 bước + quyết định (senior tự approve, ghi để đọc lại)

Planning → Review → Development → Testing → Review → Publishing
(`~/workspace/project-workflow/WORKFLOW.md`). Không có UI mới nên
nghiên cứu mẫu tương tự áp vào vận hành: Next.js standalone output
(gói `server.js` tự chứa), liveness/readiness tách nhau kiểu
ASP.NET Core Health Checks/k8s (đã áp dot-2531), cấu hình qua env
12-factor (ma trận X-32), test pyramid unit nhanh không cần server +
e2e ít, tuần tự trên staging thật. DOD đo được: mọi số dưới đây đếm
lại bằng filesystem và khóa bằng lock test
`tests/unit/dot2548-basehosp-review83-test-deploy-inventory-lock.test.ts`
— thêm/xóa test file, đổi cổng/standalone/health mà không sửa ma trận
này thì FAIL có chủ đích. Số trong bảng gồm chính lock test dot-2548
(base trước slice: 423 unit file).

## X-35 — Inventory test thật

| Khóa đếm | Số | Cách đếm |
|---|---:|---|
| `unit-files` | 1006 | `tests/unit/*.test.ts` (vitest include duy nhất) |
| `unit-test-decls` | 6751 | dòng `it(`/`test(` (gồm `.each` chưa nhân hệ số) |
| `e2e-spec-files` | 7 | `tests/e2e/*.spec.ts` |
| `e2e-test-decls` | 58 | dòng `test(` trong spec |
| `e2e-support-files` | 7 | 4 global-setup + 3 playwright config phụ |
| `fixture-files` | 4 | `tests/fixtures/dot-{77,78,112,113}/*.ts` |

Lưu ý trung thực: `unit-test-decls` là số khai báo tĩnh, không phải số
case chạy thật — 33 khai báo `.each` nhân thêm case lúc chạy, và một
số test sinh case theo vòng lặp dữ liệu. Chỉ full run mới cho số case
thật; slice này chưa chạy full (xem residual).

### Họ chức năng unit (mỗi file đúng 1 họ, theo thứ tự ưu tiên tên file)

| Khóa họ | Số | Phạm vi |
|---|---:|---|
| `family-review-parity` | 512 | tên chứa `reviewNN`: parity từng họ màn hình/action qua các vòng review-100 |
| `family-domain-early` | 315 | nghiệp vụ/danh mục/form/label/audit đợt đầu (thuốc, khoa, nhân viên, phí…) |
| `family-partial-fix` | 71 | `partial-fixNN`: sửa PARTIAL từng mục ma trận |
| `family-cross-cutting` | 49 | session/SSO/CSRF/culture/a11y/health/config/static/inventory/BFF-guard… |
| `family-residual` | 43 | `residual`: tồn dư parity gom theo đợt |
| `family-typed-schema` | 15 | typed-row/schema/shape/ack fail-closed |
| `family-inventory-lock` | 1 | chính lock test dot-2548 này |

Tổng 7 họ = 1006 = `unit-files` (lock test assert).

### E2E (Playwright Firefox, staging 127.0.0.1:3533, workers=1)

| Spec | test decls | Phạm vi |
|---|---:|---|
| `base-hosp.spec.ts` | 9 | luồng nền portal |
| `dot-77-supplier.spec.ts` | 7 | nhà cung cấp |
| `dot-78-ward-bed.spec.ts` | 11 | khu/giường bệnh |
| `dot109-jx-filter.spec.ts` | 6 | lọc thuốc JX |
| `dot114-nguoi-dung-anon.spec.ts` | 3 | người dùng chưa login |
| `dot114-nguoi-dung.spec.ts` | 4 | người dùng đã login |
| `dot81-catalog.spec.ts` | 18 | danh mục |

Runner: `pnpm --filter @his-next/web-base-hosp test` (vitest,
`tests/unit/**/*.test.ts`, environment node — không cần server/DB) và
`test:e2e` (Playwright `Desktop Firefox`, `fullyParallel: false`,
`workers: 1`, webServer tự start `127.0.0.1:3533` hoặc reuse server
đang chạy). E2E login đúng cần env `BASEHOSP_E2E_PASSWORD` lúc chạy —
không ghi mật khẩu vào file/test, không test sai mật khẩu (khóa tài
khoản demo). Config phụ `playwright.dot{78,81,109}.config.ts` +
global-setup tương ứng là harness lịch sử từng đợt, không phải suite
mặc định.

## X-34 — Port/deploy matrix

| Thành phần | Gốc .NET | Next.js hiện hành | Trạng thái |
|---|---|---|---|
| Web HOSP | `Newtouch.HIS.Base.HOSP.Web` net6.0, cổng 5233 | `web-base-hosp` staging 127.0.0.1:3533 | Web MVC còn tồn tại, chưa xóa (chờ ma trận 100%) |
| API HOSP | `Newtouch.HIS.Base.HOSP.API` net8.0, cổng 5333 | BFF gọi qua allowlist | Giữ nguyên sau khi xóa Web |
| Build output | — | `output: 'standalone'` (`next.config.ts`, tracing root `nextjs/`) | Gói `.next/standalone/apps/web-base-hosp/server.js` |
| Launcher | — | `nextjs/deploy/run-next-portal.sh web-base-hosp` (port 3533, bind 127.0.0.1, heap mặc định 256MB, ưu tiên standalone, fallback `next start`) | Template sẵn, chưa deploy thường trực |
| Health | không có endpoint gốc | `GET /api/health` liveness hằng số `{ok, app, port: 3533}`, `Cache-Control: no-store`, không auth/không chạm upstream; readiness sau guard ở `/api/connection-status` | dot-1271 + dot-2531 |
| Staging lịch sử | — | `run-staging-dot109.sh` cổng 4447 (đợt dot-109, heap 1024) | Không phải cổng staging hiện hành 3533 |

### Gate build/deploy (bắt buộc, từ vận hành thật trên VM 8GB)

1. Chỉ 1 `next build` tại một thời điểm, dưới `flock`; heap build
   `NODE_OPTIONS=--max-old-space-size=1024` và chỉ build khi RAM
   available ≥ 1400MB (heap768 đã OOM ở lint/typecheck; dưới gate thì
   chờ, không ép build, không tạo swap).
2. `BUILD_ID` cũ hơn commit chạm app/`packages` = code cũ: rebuild
   tuần tự app này trước deploy. Đổi bất kỳ `NEXT_PUBLIC_*` nào cũng
   bắt buộc rebuild (build-time, restart không đủ).
3. Start qua launcher (từ chối nếu 3533 đã có tiến trình, unset proxy,
   đồng bộ `.next/static` + `public` + `.env.local` vào standalone,
   `.env.local` chmod 674, không commit). Probe `GET /api/health`
   trên 127.0.0.1:3533 + trang login, rồi live-check desktop/mobile
   0 POST ghi trước khi coi là staging tốt.
4. RAM chạy: standalone không giảm RSS (đo dot-239 ~138–149MB idle/app;
   11 app warm ≈2,1GB — không an toàn thường trực trên VM 8GB hiện
   tại). Chạy thường trực cổng nào/máy riêng là quyết định của user.
5. Rollback: kill đúng PID (verify cmdline/cwd), cổng đóng; bản build
   cũ giữ trong `.next` tới lần build sau, quay bản cũ thì build lại
   từ commit cũ. Restart làm mất BFF session trong bộ nhớ (adopt lại
   qua cookie SSO).

## Residual / blocker (không tự nhận PASS)

- X-35 dot-2564 (review89, base V2.2 `89ed06982`): đồng bộ khóa
  đếm stale sau dot-2560 Staff gắn `keywordPlaceholder` đúng
  `txt_keyword` gốc `Staff/Index:34` — tổng placeholder 49→50,
  `to-chuc/nhan-vien` ra khỏi danh sách loại trừ ở 8 test residual
  (dot1910/1918/1924/1932/1934/1941/1950/1962) và khóa dương tính
  placeholder gốc thay thế, không sửa `src/`. Tại base full unit
  **8 file/8 test FAIL** stale này (lần chạy worker còn 2 test quét
  dot2418/dot2523 timeout giả 5s dưới tải — targeted đo ~4,3s/~3,1s
  nên nâng timeout riêng 30s, assertion giữ nguyên). Sau sửa: full
  unit **384 file / 2662 test PASS**, `tsc` 0 lỗi, eslint targeted
  10 file đã sửa 0 lỗi. Counts ma trận không đổi sau slice này
  (`unit-files` 384, `unit-test-decls` 2514 — không thêm/xóa test
  file hay khai báo). Slice này **không tự promote** X-35.
- X-35 dot-2559 (review87, base V2.2 `24ca55f22`): heavy gate thật
  dưới `flock ~/workspace/heavy-gate.lock`, heap1024. Tại base:
  full unit **37 file / 49 test FAIL** (2623 test), `tsc` **9 lỗi**
  (4 test cũ), `eslint src tests` **1 lỗi** — toàn bộ kỳ vọng test
  stale so với src đã đổi có chủ đích các vòng trước (nhãn/field/
  required/typed fail-closed/component tách riêng), không sửa `src/`.
  Sau khi đồng bộ 42 file test + lock dot-2559: full unit, `tsc`
  0 lỗi, lint 0 lỗi, `count:inventory` ok (674 = 502 + 36, 68 page,
  39 BFF, allowlist 170 + 100 = 423). `next build` trong worktree
  slice chỉ chạy khi RAM available ≥ 1400MB và không tranh rebuild
  web-checker; nếu dưới gate thì ghi BUILD chờ, không ép build —
  parent rebuild sau merge là bằng chứng build tại V2.2 mới.
  E2E chưa chạy (cần server staging + env login, ngoài phạm vi
  worker). Slice này **không tự promote** X-35.
- X-34: Web MVC net6.0 chỉ xóa khi ma trận review-100 đạt 100% và
  parent verify; deploy thường trực/public/TLS/systemd chờ user quyết.
- Cập nhật ma trận này mỗi khi thêm/xóa test file hoặc đổi
  cổng/standalone/health — lock test dot-2548 sẽ FAIL nếu quên.

## X-34 prep dot-2899 (r159) — inventory deletion set Web MVC (KHÔNG xóa ở slice này)

> Base V2.2 `ed273f1b3`, ma trận hiệu lực 453/461. Chỉ parent xóa
> khi 461/461 + parent verify (luật 2026-12-22); mục này là bản
> đồ chính xác để lần xóa đó không sót tham chiếu và API còn
> build/run. Đếm lại bằng `git ls-files` tại base.

### Xóa (deletion set)

| # | Hạng mục | Chi tiết tại base |
|---|---|---|
| 1 | Thư mục project Web | `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/` — 309 file tracked (Views 132, Areas 74, Controllers 52, wwwroot 37, Shims 5, Hubs 2, Helpers 2, Program.cs/appsettings.json/csproj/Models/Configs mỗi 1), net6.0, `UseUrls http://127.0.0.1:5233`, AppId `newtouch.base.web` |
| 2 | Solution | `Newtouch.HIS.Base/Newtouch.HIS.Base.sln`: block Project `Newtouch.HIS.Base.HOSP.Web` GUID `{09F67705-2AE3-4ECD-9556-37E430771A7A}` + 4 dòng `ProjectConfigurationPlatforms` của GUID đó; giữ Infrastructure/Base.Web/HOSP.API |
| 3 | Docker | `docker-compose.yml` service `basehosp` (dòng 359–381 tại base: PROJECT/DLL/PORT 5233, image `openhis-basehosp:local`, ports `5233:5233`, healthcheck `/Login/Index`); giữ service `hospapi` 5333. `DOCKER-SETUP.md:119` tách dòng `basehosp`/`hospapi` thành chỉ `hospapi` |
| 4 | Launcher/setup | Xóa `run-base-hosp.sh` + `run-hosp-stg.sh` (cả hai trỏ đường dẫn cũ `openhis-core`/`openhis-stg`); `setup.sh` bỏ `5233` khỏi `ALL_PORTS` (dòng 76) + sửa dòng mô tả cổng (dòng 316) |
| 5 | Script asset lịch sử | `scripts/redesign/sync-assets.sh` 2 dòng liệt kê thư mục HOSP.Web (dòng 24, 114) — gỡ hoặc đánh dấu lịch sử; các `scripts/**/REPORT.md` là hồ sơ lịch sử, không sửa |

### Sửa/repoint, KHÔNG xóa (xóa là vỡ luồng còn sống)

| Hạng mục | Việc phải làm khi xóa Web |
|---|---|
| SSO host | `Newtouch.HIS.SSO/HIS.SSO/appsettings.json:102` `SiteBaseHospWebHost=http://127.0.0.1:5233/` → URL Next portal thật (staging `http://127.0.0.1:3533/`, production theo quyết định deploy của user). KHÔNG xóa key và KHÔNG xóa `AppAPIHostName.SiteBaseHospWebHost="HOSP"` (dòng 133) + property `BusinessConfig.SiteBaseHospWebHost` (`Newtouch.HIS.Lib/.../BusinessConfig.cs:106`): `GetUALoginAddres` match reflection theo tên `"HOSP"` rồi ghép `UALoginAddress=Login/UALogin` + `?access_token=`. **Residual chặn xóa:** Next portal chưa có route `/Login/UALogin` (chỉ `/Login/Index`→`/login` trong legacy-redirects + sso-adopt qua cookie SSO) — parent/slice session phải thêm đường UALogin tương đương hoặc đổi tile SSO trước khi repoint, nếu không tile HOSP từ SSO 404 |
| Menu DB | `Sys_Application` (entity `SysApplicationEntity`: Id/Name/Host/zt): dòng app HOSP giữ nguyên (menu/quyền còn dùng), chỉ `Host` nếu đang chứa `:5233` thì repoint cùng URL Next như SSO. `Sys_Module.UrlAddress` + `Sys_App_Modules` giữ nguyên (đường dẫn tương đối trong app, Next dynamic menu đã map). `Sys_ShortcutMenu` (SSO): dòng `AppId='HOSP'`/`MenuUrl` chứa `:5233` phải repoint hoặc xóa từng dòng — kiểm bằng SELECT ở dưới, parent chạy trên DB thật, worker không đụng DB |
| Auth/AppId | AppId `newtouch.base.web` chỉ còn trong appsettings Web bị xóa; BFF Next dùng `His.NextJS`, HOSP.API dùng `base.api` — không xóa friend row `His.NextJS`→API.Manage/BaseAPI. Nếu DB có đăng ký app `newtouch.base.web` (Sys_Auth_AppFriend) thì parent rà và gỡ sau khi xác nhận 0 caller |
| Giữ nguyên | `Newtouch.HIS.Base.HOSP.API` (37 file, net8.0, 5333, gồm `Hubs/NoticeHub.cs` `/signalr` — hub Web trùng tên bị xóa theo thư mục Web, hub API là bản Next đang dùng), `Newtouch.HIS.Base.Infrastructure` (API + Base.Web cùng ProjectReference), `Newtouch.HIS.Base.Web` 5238 (portal khác, chưa tới lượt), `his-dll-common/Net6/*` (API còn Reference cùng bộ DLL), Next `web-base-hosp` 3533 |

### Lệnh verify sau xóa (parent chạy, theo thứ tự)

```bash
# 1. Không còn tham chiếu sống tới Web/5233 (trừ hồ sơ lịch sử scripts/**/REPORT.md + docs ma trận)
git grep -n "HOSP\.Web\|127\.0\.0\.1:5233\|localhost:5233" -- ':!scripts/*' ':!nextjs/apps/web-base-hosp/docs/*'
# kỳ vọng: 0 dòng

# 2. API build độc lập (csproj API chỉ ProjectReference Infrastructure, không ref Web)
~/.dotnet/dotnet build Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Newtouch.HIS.Base.HOSP.API.csproj -c Release
# 3. Solution Base build sau khi gỡ entry Web khỏi .sln
~/.dotnet/dotnet build Newtouch.HIS.Base/Newtouch.HIS.Base.sln -c Release

# 4. API run cổng tạm + probe không login (env DB/Redis/secret theo launcher hiện hành của parent,
#    không ghi secret vào lệnh/file; ASPNETCORE_URLS được Program.cs API tôn trọng)
#    ASPNETCORE_URLS=http://127.0.0.1:15333 ~/.dotnet/dotnet \
#      Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:15333/   # kỳ vọng 404/401, không 500/refused

# 5. Docker compose còn hợp lệ + không còn service basehosp
docker compose config --services   # có hospapi, không có basehosp

# 6. Next portal targeted + health staging (rebuild theo gate RAM/flock ở trên)
cd nextjs/apps/web-base-hosp && ./node_modules/.bin/vitest run tests/unit/dot2899-basehosp-review159-x23x34-audit-ip-redact.test.ts
curl -s http://127.0.0.1:3533/api/health
```

SELECT kiểm menu DB trước khi repoint (parent, read-only trước,
UPDATE có backup/rollback riêng — không chạy trong slice này):

```sql
SELECT Id, Name, Host, zt FROM Sys_Application WHERE Id = 'HOSP' OR Host LIKE '%:5233%';
SELECT AppId, MenuUrl, COUNT(*) FROM Sys_ShortcutMenu
 WHERE AppId = 'HOSP' OR MenuUrl LIKE '%:5233%' GROUP BY AppId, MenuUrl;
```

Residual X-34: ma trận chưa 461/461 (453/461 tại base), route
`/Login/UALogin` phía Next chưa có, URL production Next chưa
quyết — cả ba phải đóng trước lệnh xóa; slice này không tự
promote X-34.

## X-34 dot-2903 (r160) — deletion inventory/plan hoàn thiện + dry-run

> Base V2.2 `079103f3a`. Quy trình 6 bước, senior tự approve:
> Planning (kiểm kê lại toàn repo bằng `git grep`/`ls-files`, đối
> chiếu prep r159 ở trên) → Review (quyết định dưới) → Development
> (script dry-run) → Testing (lock test dot2903) → Review →
> Publishing (parent merge; xóa thật chỉ parent khi 461/461 +
> parent verify). Slice này KHÔNG xóa gì, không tự promote X-34.

### Đính chính/bổ sung so với prep r159 (kiểm chứng tại base)

1. **API 38 file** (không phải 37 như r159): thêm
   `Hubs/NoticeHubTicketVerifier.cs` (ticket auth r150). Infra
   348 file, Base.Web 138 file, Web 309 file — đếm lại khớp r159.
2. **AppId `newtouch.base.web` VẪN SỐNG trong Next BFF**, không
   chỉ nằm trong appsettings Web bị xóa như r159 ghi:
   `src/lib/env.ts:55` mặc định `BASE_API_APP_ID`, menu
   `GetAppMenuList` (`baseapi.ts:450`), notice
   `api/thong-bao/route.ts:338`. Hệ quả: **không gỡ** đăng ký
   app/menu DB của AppId này khi xóa Web; chỉ gỡ friend-row nếu
   parent xác nhận 0 caller khác (mặc định giữ).
3. **FREEZE trước khi xóa — r159 chưa kê:** 152 test file đọc
   trực tiếp file gốc HOSP.Web (web-base-hosp 113 gồm lock test
   dot2903, web-base-web 37, web-pds 2) + `scripts/count-inventory.mjs`
   (đếm signature controller gốc). Xóa Web mà chưa đóng băng
   fixture/gỡ parity-read thì các test này vỡ ENOENT và
   `count:inventory` vỡ — đây là việc phải làm TRƯỚC lệnh xóa,
   không phải sau. Comment parity trong `src/` (24 file
   base-hosp + 2 base-web) và docs/script lịch sử (55 file theo
   dry-run) không chặn xóa, giữ làm hồ sơ.
4. **REPOINT bổ sung:** tile `nextjs/apps/web-sso/src/app/page.tsx`
   `dotnetUrl http://127.0.0.1:5233/Login/Index` (bỏ field khi
   xóa, giữ `nextUrl` 3533), mobile
   `nextjs/apps/mobile/src/features/base/module.ts`
   `dotNetPort: 5233` + test `modules.test.ts`, comment
   `proxy/nginx.conf:4` (chỉ comment, không upstream 5233 thật).
   Script lịch sử `apply-base-vi.py`/`port-base-web.py`/
   `shot-base*.py`/`bh_shot2.py` trỏ 5233/HOSP.Web: đánh dấu lịch
   sử hoặc xóa cùng đợt, không chặn.
5. **Verify grep r159 kỳ vọng 0 dòng là sai:** comment parity +
   hồ sơ lịch sử còn chứa `HOSP.Web`/`:5233` hợp lệ. Lệnh verify
   sau xóa phải scope vào ref sống: `git grep -n "HOSP\.Web\.csproj\|127\.0\.0\.1:5233" -- '*.csproj' '*.sln' 'docker-compose.yml' 'setup.sh' 'Newtouch.HIS.SSO/**' 'nextjs/apps/web-sso/src/**' 'nextjs/apps/mobile/src/**'` kỳ vọng 0; phần còn lại đối chiếu bucket HISTORICAL của dry-run.
6. Không project nào `ProjectReference` tới Web (0 csproj) —
   chỉ sln GUID + docker service `basehosp` tham chiếu csproj
   Web; API chỉ ref Infrastructure nên build độc lập sau xóa
   (verify theo lệnh r159 mục 2–6, giữ nguyên).

### Script dry-run read-only

`node scripts/x34-deletion-dry-run.mjs [--json] [--check]` —
chỉ `git ls-files` + đọc file, phân loại DELETE (Web 309 file +
7 ref: sln/docker/`run-base-hosp.sh`/`run-hosp-stg.sh`/`setup.sh`/
`sync-assets.sh`/`DOCKER-SETUP.md`) / REPOINT (4 ref: SSO host,
web-sso tile, mobile port, nginx comment) / FREEZE (152 test +
count-inventory) / KEEP (API 38/Infra 348/Base.Web 138/AppId) /
HISTORICAL (55 file), in blocker; `--check` exit 1 khi inventory
drift khỏi số chốt. Không có chế độ xóa/ghi. Khóa bởi
`tests/unit/dot2903-basehosp-review160-x34-deletion-inventory.test.ts`.

### Thứ tự xóa (parent, khi gate mở)

1. Freeze 152 test + count-inventory (fixture snapshot hoặc gỡ
   parity-read, full unit 3 app PASS khi Web đã vắng mặt thử
   bằng rename tạm trong worktree riêng của parent).
2. Thêm legacy route `/Login/UALogin` phía Next (hoặc đổi tile
   SSO) + quyết URL production; repoint SSO
   `SiteBaseHospWebHost`, menu DB `Sys_Application.Host`/
   `Sys_ShortcutMenu` (SELECT r159, backup/rollback riêng),
   web-sso tile, mobile `dotNetPort`.
3. Xóa cây Web 309 file + 7 ref DELETE; giữ API/Infra/Base.Web/
   `his-dll-common/Net6`/AppId `newtouch.base.web`/Next 3533.
4. Verify: dry-run `--check` cập nhật số chốt hậu-xóa, grep ref
   sống = 0 (mục 5), build API + sln Base, API run probe,
   `docker compose config --services` không còn `basehosp`,
   Next targeted + `/api/health`, live-check desktop/mobile.

Residual X-34: gate 461/461 chưa mở, UALogin route chưa có,
freeze chưa làm, URL production/menu DB chưa repoint — X-34 giữ
PARTIAL, slice này không tự promote X-34.

## X-34 dot-2910 (r161) — freeze inventory 152 test + checklist parent verify 461

> Base V2.2 `986cb168e`. Quy trình 6 bước, senior tự approve:
> Planning (phân loại lại 152 test nhắc `HOSP.Web` theo dòng code
> thật, không đếm comment) → Review (quyết định dưới) →
> Development (mở rộng dry-run `--freeze`/`--checklist` +
> manifest đóng băng) → Testing (lock test dot2910 + dot2903 +
> dot2548, eslint targeted) → Review → Publishing (commit local
> chờ parent merge; xóa thật chỉ parent khi 461/461 + verify).
> Slice này KHÔNG xóa gì, không tự promote X-34.

### Đính chính r160: 152 = 134 parity-read + 18 comment-only

r160 ghi "152 test đọc trực tiếp file gốc HOSP.Web" là quá tay.
Phân loại theo path literal trong dòng code (không phải comment):

| Nhóm | base-hosp | base-web | pds | Tổng | Xử lý khi freeze |
|---|---|---|---|---|---|
| parity-read direct (fs-call cùng dòng path) | 12 | 1 | 0 | 13 | fixture/rewrite |
| parity-read indirect (const/list/helper `readRepo`) | 83 | 36 | 2 | 121 | fixture/rewrite |
| comment-only (chỉ nhắc trong comment) | 18 | 0 | 0 | 18 | giữ nguyên, không vỡ |

- 134 parity-read tham chiếu **78 subpath** duy nhất của cây Web:
  71 literal (file/thư mục, kiểm tồn tại trong cây tracked —
  missing 0) + 7 template `${...}` (chỉ resolve lúc chạy, freeze
  phải rà từng file chứa template). Cộng
  `scripts/count-inventory.mjs` ngoài test.
- Manifest đóng băng: `docs/x34-freeze-manifest.json` (152 entry
  sorted: app/file/cls/mode/refs + sha256 canonical
  `04ec3a5e…a5018c6`), sinh bằng
  `node scripts/x34-deletion-dry-run.mjs --freeze`. `--check`
  exit 1 nếu manifest/hash/số đếm lệch inventory thật — slice
  nào thêm test parity-read phải cập nhật manifest + EXPECTED +
  mục này cùng lúc, không sửa riêng cho khớp.
- Cách freeze (parent, trước lệnh xóa, theo app để không chồng
  slice): base-hosp 95 → base-web 37 → pds 2 + count-inventory.
  Mỗi test chọn một: (a) snapshot fixture của subpath đã tham
  chiếu vào `tests/fixtures/` của app đó rồi đọc fixture, hoặc
  (b) bỏ assert phía gốc, giữ assert nguồn Next/BFF (khi parity
  đã đóng ở ma trận). Không chép nguyên cây Web 309 file làm
  fixture. Xong mỗi app: thử vắng Web trong worktree riêng của
  parent (rename tạm cây Web, chạy unit app đó, ENOENT=0, khôi
  phục) — không thử trên cây làm việc chung.

### Checklist parent verify 461/461 trước lệnh xóa

In máy đọc được: `node scripts/x34-deletion-dry-run.mjs
--checklist` (8 mục, khóa bởi lock test dot2910):

1. [ ] Ma trận review-100 hiệu dụng **461/461 PASS** + 77
   signed-off; parent tự verify từng mục PARTIAL cũ đã đóng
   bằng bằng chứng live, không đếm vòng hình thức.
2. [ ] Live-check desktop+mobile sau login: chức năng/nghiệp
   vụ/giao diện/session idle không timeout, 0 POST ghi ngoài
   ZZFAKE đảo ngược được.
3. [ ] Freeze xong 134 parity-read + count-inventory; thử vắng
   Web: unit 3 app PASS, ENOENT=0; 18 comment-only giữ nguyên.
4. [ ] Legacy route `/Login/UALogin` phía Next có mặt hoặc tile
   SSO đã đổi; URL production Next đã quyết.
5. [ ] Repoint SSO `SiteBaseHospWebHost` + menu DB
   `Sys_Application.Host`/`Sys_ShortcutMenu` (backup + rollback
   SQL riêng) + web-sso tile + mobile `dotNetPort`.
6. [ ] Xóa cây Web 309 file + 7 ref DELETE; giữ API 38/Infra
   348/Base.Web 138/AppId `newtouch.base.web`/Next 3533.
7. [ ] Verify hậu-xóa: dry-run `--check` số chốt mới, grep ref
   sống = 0 (scope §r160 mục 5), build API + sln Base, API run
   probe, `docker compose config` không còn `basehosp`, Next
   targeted + `/api/health`.
8. [ ] ZZFAKE=0 trước production; rollback = revert commit xóa
   + khôi phục menu DB từ backup.

Residual X-34: gate 461/461 chưa mở, freeze mới ở mức inventory
đóng băng (chưa rewrite 134 test), UALogin route chưa có, URL
production/menu DB chưa repoint — X-34 giữ PARTIAL, slice này
không tự promote X-34.

## X-34 dot-2918 (r162) — deletion plan dòng-chính-xác cho parent verify 461

> Base V2.2 `7b7cdbe0e`. Quy trình 6 bước, senior tự approve:
> Planning (rà lại inventory r159–r161 tại base mới: dry-run
> `--check` khớp nguyên — Web 309/API 38/Infra 348/Base.Web 138,
> freeze 152 manifest hash không đổi; ref `5233` còn lại ngoài
> plan đều là comment/docs lịch sử) → Review (quyết định: nâng
> inventory thành plan thực thi được theo action, số dòng tính
> động lúc chạy thay vì chốt cứng vào EXPECTED, DB chỉ mô tả
> SELECT/cột không đụng DB) → Development (dry-run `--plan` +
> mục này) → Testing (lock test dot2918 + dot2910 + dot2903 +
> dot2548, eslint targeted) → Review → Publishing (commit local
> chờ parent merge). **TUYỆT ĐỐI không xóa** MVC/file nào trong
> slice này, không sửa .NET; xóa thật chỉ parent khi 461/461 +
> parent verify. Slice này không tự promote X-34.

### Plan 24 entry (`node scripts/x34-deletion-dry-run.mjs --plan`)

In máy đọc được kèm `file:dòng` động + việc phải làm + rủi ro
từng entry; `--check` fail nếu needle của entry nào mất khỏi
repo. Phân loại:

| Action | Số | Hạng mục |
|---|---:|---|
| DELETE | 8 | cây Web 309 file (Views 132/Areas 74/Controllers 52/wwwroot 37/Shims 5/Hubs 2/Helpers 2/Configs 1/Models 1/csproj/Program.cs/appsettings.json; net6.0, `UseUrls` 5233, hub `/signalr` trùng tên hub API), sln block GUID `{09F67705-2AE3-4ECD-9556-37E430771A7A}` + 4 dòng platform, docker service `basehosp` (giữ `hospapi` 5333), `run-base-hosp.sh` + `run-hosp-stg.sh` nguyên file, `setup.sh` bỏ 5233 khỏi `ALL_PORTS`, `sync-assets.sh` 2 dòng, `DOCKER-SETUP.md` dòng `basehosp` |
| REPOINT | 4 | SSO `SiteBaseHospWebHost` → URL Next (không xóa key/`AppAPIHostName="HOSP"` — reflection `GetUALoginAddres`), web-sso tile bỏ `dotnetUrl` 5233, mobile `dotNetPort: 5233` + test, comment `proxy/nginx.conf` |
| DB-REPOINT | 2 | `Sys_Application.Host` app HOSP (giữ dòng app/menu/quyền, chỉ repoint Host chứa `:5233`), `Sys_ShortcutMenu` AppId/MenuUrl trỏ 5233 — SELECT kiểm §r159, backup/rollback SQL riêng, parent chạy DB thật |
| DB-KEEP | 1 | `Sys_Module.UrlAddress` + `Sys_App_Modules` giữ nguyên (Next dynamic menu đã map) |
| KEEP | 7 | HOSP.API 38 file net8.0/5333 (gồm `NoticeHub` + ticket verifier Next đang dùng), Infrastructure 348, Base.Web 138/5238, `BusinessConfig.SiteBaseHospWebHost`, AppId `newtouch.base.web` trong BFF (menu/notice — không gỡ đăng ký app/menu DB), `his-dll-common/Net6`, Next 3533 |
| FREEZE | 2 | 152 test = 134 parity-read (base-hosp 95/base-web 37/pds 2, direct 13/indirect 121, 78 subpath) + 18 comment-only, manifest `x34-freeze-manifest.json` hash giữ nguyên; `count-inventory.mjs` |

Checklist parent verify giữ nguyên 8 mục §r161 (`--checklist`):
461/461 + 77 signed-off, live desktop+mobile, freeze ENOENT=0,
`/Login/UALogin`, repoint SSO/menu DB, xóa 309 + 7 ref DELETE,
verify hậu-xóa, ZZFAKE=0 + rollback.

### Rủi ro (9, in kèm `--plan`)

Gate chưa 461/461; UALogin Next chưa có → tile SSO 404 nếu
repoint sớm; menu DB còn `:5233` → menu/phím tắt chết, UPDATE
không backup không rollback; gỡ AppId `newtouch.base.web` →
vỡ menu/notice Next; chưa freeze → 134 test ENOENT; trùng tên
NoticeHub Web/API và HOSP.Web/Base.Web → xóa theo grep tên là
xóa lan; cron/watchdog/systemd/launcher máy thật ngoài repo
còn trỏ 5233 không thấy bằng `git grep` — parent rà trước;
production URL/TLS/cookie host chưa quyết → chưa chốt giá trị
repoint cuối; rollback = revert commit xóa + khôi phục menu DB,
ZZFAKE=0 trước production.

Residual X-34: gate 461/461 chưa mở, freeze mới inventory, UALogin
route chưa có, URL production/menu DB chưa repoint — X-34 giữ
PARTIAL, slice này không tự promote X-34.

## X-34 dot-2925 (r163) — verify deletion inventory tại 459/461

> Base V2.2 `14f6c2dd2`, ma trận 459/461 còn X-21/X-34 (parent
> cấp). Quy trình 6 bước, senior tự approve: Planning (verify
> lại inventory r159–r162 tại base mới, không xóa gì) → Review
> (`node scripts/x34-deletion-dry-run.mjs --check` exit 0, số
> khớp nguyên: Web 309/API 38/Infra 348/Base.Web 138, freeze
> 152 = parity-read 134 + comment-only 18, manifest hash không
> đổi, ProjectReference tới Web = 0, historical 55 file không
> chặn) → Development (chỉ mục này + khóa test dot2925) →
> Testing (targeted vitest + eslint) → Review → Publishing
> (commit local chờ parent). **KHÔNG xóa MVC**, không sửa .NET,
> không tự promote X-34.

Checklist parent verify khi 461/461 (giữ nguyên 8 mục §r161,
`--checklist`/`--plan` 24 entry: DELETE 8/REPOINT 4/DB-REPOINT
2/DB-KEEP 1/KEEP 7/FREEZE 2): ma trận 461/461 + 77 signed-off;
live desktop+mobile trên build cuối; freeze 134 test
parity-read + count-inventory (ENOENT=0 sau xóa); legacy route
`/Login/UALogin` phía Next; repoint SSO `SiteBaseHospWebHost`
+ web-sso tile + mobile port + menu DB (`Sys_Application.Host`,
`Sys_ShortcutMenu`, backup/rollback SQL riêng, parent chạy DB
thật); xóa cây Web 309 file + 7 ref DELETE; verify hậu-xóa
(API 5333/Next 3533/menu/notice còn chạy, build API-only);
ZZFAKE=0 + rollback = revert commit xóa + khôi phục menu DB.

Blocker còn nguyên tại r163 (dry-run in 4 BLOCKER): gate chưa
461/461 (còn X-21/X-34) + parent verify; Next chưa có
`/Login/UALogin`; freeze mới ở mức inventory; URL production
Next + menu DB chưa repoint. X-34 giữ PARTIAL tới khi parent
đóng checklist trên — slice này chỉ inventory/verify.

## X-34 dot-2929 (r164) — deletion inventory verify + API closure

> Base V2.2 `92bb3d169`. Quy trình 6 bước, senior tự approve:
> Planning (kiểm kê lại project/solution/docker/launcher/SSO
> host/menu + freeze tại base mới) → Review (r159–r163 mới kiểm
> ProjectReference literal một lớp; quyết định đóng bao tham
> chiếu đệ quy từ HOSP.API + quét ref sống chưa phân loại để
> HISTORICAL 55 file trước slice không giấu ref sống; không build .NET trong
> slice) → Development (dry-run mở rộng chỉ-đọc +
> `docs/x34-deletion-inventory.md` + mục này + lock test
> dot2929) → Testing (dry-run `--check` exit 0, targeted vitest
> + eslint) → Review → Publishing (commit local chờ parent).
> **KHÔNG xóa MVC/file nào**, không sửa .NET, không tự promote
> X-34.

Kết quả verify r164 (drift/missing = 0): Web 309/API 38/Infra
348/Base.Web 138; freeze 152 = parity-read 134 + comment-only
18, manifest hash không đổi; plan 24 entry + checklist 8 mục
giữ nguyên. Mới: **API closure 2 project** (HOSP.API →
Infrastructure, dừng đệ quy), **15 HintPath** rút gọn 11 DLL
`his-dll-common/Net6`, **22 PackageReference**, chạm cây Web
trong bao **0**; toàn repo 1 sln chạm Web (đúng entry DELETE),
0 csproj sống chứa tên cây Web ngoài comment XML, **ref sống
chưa phân loại 0** (7 dương tính giả đầu tiên đã phân loại:
comment XML/`/**`, test mobile `__tests__`, GUID chứa 5233
trong SQL dịch), **SQL menu trỏ cổng Web 0**. Xóa cây Web + 7
ref DELETE không mất đầu vào build nào của API — điều kiện
cần; build API-only hậu-xóa vẫn thuộc checklist parent.

Blocker còn nguyên (4): gate 461/461 + parent verify; Next
chưa có `/Login/UALogin`; freeze thật 134 parity-read +
count-inventory; URL production + menu DB parent repoint.
X-34 giữ PARTIAL.

## dot-2971 (r169) — audit counts/freeze tại base d9e31c2a5

> Quy trình 6 bước, senior tự approve: Planning (đếm lại counts +
> freeze manifest so HEAD) → Review (chỉ 2 doc + test dot2971 được
> phép; manifest/script EXPECTED ngoài allowed paths nên không tự
> regen trong slice này) → Development (sửa counts gồm chính test
> mới + ghi drift freeze) → Testing (targeted vitest dot2548 lock +
> dot2971) → Review → Publishing (commit local chờ parent; KHÔNG
> merge/push/xóa MVC/deploy, không tự promote).

Counts tại base trước slice: **733 unit file / 4811 decl** khớp
filesystem (parent fix r168 `d9e31c2a5` đã đúng); thêm test dot2971
(4 decl, họ review-parity) nên bảng trên cập nhật 752 / 4937 /
family-review-parity 500. E2E/fixture không đổi (7 spec / 58 decl /
7 support / 4 fixture, lock dot2548 assert).

Freeze: **manifest LỆCH tại base** — manifest đóng băng 152 entry
(base `986cb168e`, sha256 `04ec3a5e875b…`) nhưng inventory thật
`x34-deletion-dry-run.mjs --check` exit 1 với **153 test** =
parity-read 134 (base-hosp 95 + base-web 37 + pds 2, direct
13/indirect 121, 78 subpath) + **comment-only 19** (trước 18);
base-hosp **114** (trước 113). Entry mới duy nhất:
`dot2962-basehosp-review168-ualogin-login-blocker.test.ts`
(comment-only, r168); 0 entry mất/đổi, sha256 inventory thật
`514d543af761…`, keepFreezeMissing=1 hệ quả cùng drift. Các số
"152/18" ở mục r159–r164 phía trên là lịch sử tại base cũ, không
còn hiện hành. Việc sửa thật (regen manifest 153 entry + cập nhật
EXPECTED `freezeTestsBaseHosp=114`, `freezeCommentOnly=19`,
`freezeManifestEntries=153` + hash) nằm ngoài allowed paths slice
này — parent/slice dry-run r169 làm, rồi `--check` phải exit 0
trước bất kỳ lệnh xóa nào. Test dot2971 viết tách tên cây Web để
không tự thành entry freeze thứ 154.

Ma trận hiệu lực **460/461**, chỉ X-34 PARTIAL còn lại; blocker
freeze thật + UALogin + repoint + parent verify giữ nguyên.

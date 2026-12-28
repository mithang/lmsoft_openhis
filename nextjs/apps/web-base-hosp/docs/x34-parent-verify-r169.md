# X-34 — Gói parent-verify sẵn sàng thực thi xóa Web MVC (r169, dot-2972)

## Cập nhật r174 (dot-3012, base `6dac41850`) — G3-db-menu PASS theo phạm vi DB hiện hành

> Ma trận **460/461 mục, vòng 174**, chỉ X-34 PARTIAL, delta 0
> mục, không tự promote, không xóa MVC, không ghi DB. Quy trình
> 6 bước: Planning (PENDING `G3-db-menu` còn vì URL production
> + G-MENU-1..4 trên DB đích) → Review senior tự approve (gate
> xóa MVC xét DB hiện hành mà việc xóa tác động: 0 dòng chứa
> `:5233` nên repoint là no-op có chứng minh, không có UPDATE
> nào để backup/rollback; DB production thật chưa có vẫn bắt
> buộc đủ G-MENU-1..4 + `@Apply=1` khi go-live, không PASS giả
> cho production) → Development (evaluator `dbRepointReady:
> true` + docs + test dot3012) → Testing (SQL read-only slice3
> + targeted + eslint + evaluator chỉ-đọc) → Review → Publishing
> (commit local chờ parent; worker không merge/push/xóa MVC).
>
> Bằng chứng r174 (2026-12-28, SELECT/dry-run, 0 ghi):
> `x34-repoint-verify.sql` **8/8 target `remaining_5233 = 0`**;
> dry-run `@Apply=0` base 7 target + union 3 target đều
> `rows_to_change = 0`, 2 rollback no-op, backup table absent
> cả 2 DB, snapshot trước/sau khớp từng số. KEEP nguyên
> (`API.Manage`, `HIS.BaseAPI`, `His.NextJS`, `HIS.SSO` zt=1;
> `newtouch.base.web`=1; BASE=13; shortcut=13).
>
> **Verdict vẫn NOT_READY — chưa được xóa.** `G3-db-menu` PASS;
> còn `G1-freeze`, `G2-api-baseline` PENDING và drift `G0-dry-run`
> tại base (slice freeze/integration đóng). READY chỉ khi mọi
> gate PASS; xóa + verify hậu-xóa PASS mới chốt 461/461 mục.

## Cập nhật r173 (dot-3004, base `56b6f4ed8`) — trạng thái này thắng các mục cũ bên dưới

> Ma trận **460/461 mục, vòng 173**, chỉ X-34 PARTIAL, delta 0
> mục, không tự promote, không xóa MVC. Quy trình 6 bước:
> Planning (đối chiếu evaluator với bằng chứng r172 đã merge:
> slash-token dot-2997 + live, freeze/menu dot-2992,
> mobile/nginx/launcher dot-2993, dry-run dot-2995) → Review
> senior tự approve (gate chỉ PASS khi có bằng chứng merge +
> live/verify thật; verify tĩnh manifest/menu demo không thay
> freeze thật/DB đích; comment launcher không thay sửa DLL
> stale) → Development (evaluator + 2 docs parent-verify +
> test dot3004; không đụng mobile/nginx/dry-run/freeze
> manifest/launcher/Shell/HO71) → Testing (evaluator/dry-run
> chỉ-đọc + targeted + eslint) → Review (4 blocker PENDING
> dưới) → Publishing (commit local chờ parent; worker không
> merge/push/xóa MVC/login/build).
>
> **Verdict r173: NOT_READY — chưa được xóa.** 7 PASS /
> 4 PENDING / 0 FAIL. READY chỉ khi mọi gate PASS; xóa +
> verify hậu-xóa PASS mới chốt 461/461 mục.

| Gate | r173 | Bằng chứng / còn thiếu |
|---|---|---|
| G0-matrix | PASS | 460/461 mục, chỉ X-34 PARTIAL, 77 signed-off giữ nguyên |
| G0-plan-guard | PASS | plan 24 entry (DELETE 8/REPOINT 4/DB-REPOINT 2/DB-KEEP 1/KEEP 7/FREEZE 2), guard violation 0 |
| G0-dry-run | PASS | `x34-deletion-dry-run.mjs --check` exit 0 tại base, drift/missing/guard 0, manifest khớp |
| G1-freeze | **PENDING** | manifest 153 = 134 parity-read + 19 comment-only verify khớp sha r172 (dot-2992); freeze thật 134 + count-inventory + thử vắng Web unit 3 app ENOENT=0 chưa chạy |
| G3-ualogin-next | PASS | Next nhận `/Login/UALogin` dot-2962, token GUID, returnUrl map |
| G3-ualogin-slash-token | PASS | fix dot-2997 đã merge + live r172: token giả slash-cuối 302 `/login?next=%2F` sạch token không 308, token thật 302 `/` Location sạch token, page/api slash không hồi quy |
| G3-sso-host | PASS | `SiteBaseHospWebHost=http://127.0.0.1:3533/` giữ slash cuối + `AppAPIHostName` HOSP |
| G3-tile | **PENDING** | tile web-sso xong; dot-2993 chứng minh mobile `dotNetPort: 5233` chỉ metadata (0 consumer runtime) + nginx 0 upstream 5233, nhưng repoint atomic (mobile type optional + gỡ giá trị base + test modules + bỏ 5233 comment nginx + needle dry-run) chưa làm — sửa lẻ làm `--check` đỏ |
| G3-live-tile | PASS | live r171+r172: tile popup Next 3533, UALogin 302 `/` sạch token, home desktop+mobile, 36 họ ×2 viewport, idle 11,9 phút, 0 POST ghi ngoài ZZFAKE |
| G3-db-menu | **PENDING** | DB demo verify r172 (dot-2992): 8/8 target `remaining_5233=0`, repoint dry-run no-op, backup table absent (0 ghi); còn URL production Next (host/TLS/cookie) + G-MENU-1..4 trên DB đích (backup, SELECT, rollback SQL trước UPDATE) |
| G2-api-baseline | **PENDING** | baseline build/run API + probe cổng tạm chưa chạy; `run-base-api.sh` comment đã sửa API 5333 (dot-2993) nhưng dòng 14 còn DLL `net6.0` stale (API net8.0) |

### Lệnh parent từng pha (chỉ parent chạy; dừng ngay khi pha fail)

```bash
# Pha 0 gate (mọi pha sau chỉ khi READY hoặc pha đó đóng blocker):
git rev-parse HEAD
node nextjs/apps/web-base-hosp/scripts/x34-parent-verify-r169.mjs
node nextjs/apps/web-base-hosp/scripts/x34-parent-verify-r169.mjs --check  # exit 1 = NOT_READY, chưa xóa
node nextjs/apps/web-base-hosp/scripts/x34-deletion-dry-run.mjs --check --plan --keep
# Pha 1 freeze (đóng G1): fixture/bỏ assert gốc 134 parity-read theo app
#   base-hosp -> base-web -> pds + count-inventory hết đọc cây Web;
#   thử vắng Web trong worktree dùng-một-lần, unit 3 app PASS ENOENT=0.
# Pha 2 launcher+baseline (đóng G2): sửa run-base-api.sh:14 net6.0 -> net8.0
#   (commit riêng), RAM>=1400MB + flock, build HOSP.API csproj bằng
#   ~/workspace/dotnet8, sln list, run cổng tạm 15333 probe 404/400/401/405.
# Pha 3 repoint (đóng G3-tile/G3-db-menu): MỘT commit atomic mobile
#   type optional + gỡ dotNetPort base + test + nginx comment + needle
#   dry-run, --check exit 0 + test mobile + nginx -t; DB đích SELECT +
#   backup + rollback SQL rồi mới UPDATE (xem Pha 3 pack), SELECT lại 0 dòng :5233.
# Pha 4 xóa (chỉ khi evaluator READY): git rm -r cây Web + 2 launcher Web,
#   sửa sln GUID/docker basehosp/setup/sync-assets/DOCKER-SETUP + số chốt
#   hậu-xóa cùng commit; git status đối chiếu không lan API/Infra/Base.Web/HO71.
# Pha 5 hậu-xóa: dry-run số chốt mới exit 0, grep ref sống 0 ngoài docs lịch sử,
#   lặp nguyên lệnh Pha 2 so baseline, health 3533, live desktop/mobile,
#   ZZFAKE=0 -> chốt 461/461, push + ls-remote khớp, xóa branch đã merge.
# Pha 6 rollback khi bất kỳ verify fail: git revert commit xóa (không reset
#   --hard), revert repoint ngược thứ tự nếu là nguyên nhân, khôi phục menu
#   DB bằng rollback SQL + SELECT xác nhận, khôi phục SSO host gốc nếu đã đổi,
#   X-34 về PARTIAL 460/461 ghi mục fail + bằng chứng.
```

Chi tiết lệnh/bằng chứng từng pha: `docs/x34-parent-verify-pack.md`
Pha 0–6 (đính chính r173 ở đó thắng khi mâu thuẫn trạng thái).

## Cập nhật r172 (dot-2994, base `3211aeb54`) — trạng thái này thắng các mục cũ bên dưới

> Ma trận **460/461 mục, vòng 172**, chỉ X-34 PARTIAL, không tự
> promote, không xóa MVC. Quy trình 6 bước: Planning (đối chiếu
> bằng chứng live r171 + dry-run tại base mới + residual slash)
> → Review senior tự approve (live PASS chỉ đóng đúng gate có
> bằng chứng; residual token slash-cuối tách gate riêng
> fail-closed, không gộp vào UALogin/tile đã PASS để che) →
> Development (evaluator + docs + test dot2994, không đụng
> dry-run/freeze/middleware/inventory) → Testing (evaluator +
> dry-run read-only, targeted + eslint) → Review (blocker còn
> lại liệt kê đủ) → Publishing (commit local chờ parent;
> worker không merge/push/xóa MVC/deploy, HO71 không đụng).
>
> **Đã đóng bằng bằng chứng thật:** (1) `x34-deletion-dry-run.mjs
> --check` xanh tại base (dot-2984 wired sau repoint SSO/tile,
> drift/missing/guard 0) → G0-dry-run PASS, hết FAIL needle cũ
> của mục r171 dưới đây. (2) Live r171: UALogin mint 302 về `/`
> không `access_token` trên URL đích, token sai/GUID lạ/thiếu
> fail-closed; tile SSO HOSP popup thẳng Next 3533 (desktop),
> home desktop+mobile 200, idle 11,9 phút session còn sống,
> 0 POST ghi ngoài ZZFAKE đảo ngược → G3-live-tile PASS.
> (3) SSO host `http://127.0.0.1:3533/` giữ slash cuối +
> `AppAPIHostName` HOSP (dot-2975/2985) → G3-sso-host PASS.
>
> **Blocker còn lại — verdict NOT_READY, chưa được xóa:**
> - `G3-ualogin-slash-token` PENDING: residual live r171
>   `/LoGiN/UaLoGiN/` (slash cuối) trả 308 với `Access_Token`
>   còn nguyên trong Location (cùng host 3533, session chưa
>   mint ở hop đầu). Slice1 vòng 172 sửa việc này **chưa merge
>   tại base `3211aeb54`** nên vẫn là blocker ghi rõ; gate chỉ
>   PASS khi fix đã merge + live re-probe mọi hop không còn
>   token. Evaluator fail-closed `slashTokenStripped: false`,
>   parent không tự suy PASS từ code chưa merge.
> - `G1-freeze` PENDING: freeze thật 134 parity-read +
>   count-inventory + thử vắng Web ENOENT=0 chưa chạy (manifest
>   153 = 134 + 19 comment-only đã chốt chỉ là số đếm).
> - `G3-tile` PENDING: mobile `dotNetPort: 5233` + test modules
>   và comment `proxy/nginx.conf` còn cổng Web cũ (kiểm tại
>   base r172); tile web-sso phía code đã xong.
> - `G3-db-menu` PENDING: SELECT menu DB đích + backup +
>   rollback SQL trước UPDATE chưa ký (demo inventory 0 dòng
>   `:5233` không thay SELECT trên DB đích); DB-KEEP giữ nguyên.
> - `G2-api-baseline` PENDING: baseline build/run API + probe
>   cổng tạm chưa chạy; `run-base-api.sh:14` còn `net6.0` stale
>   (API net8.0) phải sửa/verify trước.
>
> Dòng BLOCKER chữ trong dry-run còn ghi "còn parent
> live-verify tile" là text cũ chưa cập nhật (script thuộc
> slice khác, không đụng); gate máy-đọc evaluator + bằng
> chứng live r171 ở trên mới là trạng thái đúng.
>
> READY chỉ khi **mọi** gate PASS; một PENDING/FAIL là
> NOT_READY (`--check` exit 1 đúng thiết kế, mặc định exit 0
> chỉ-đọc). Xóa xong + verify hậu-xóa PASS mới chốt 461/461.

## Cập nhật áp dụng r171 (dot-2983, base `512edaccb`) — phần này thay thế trạng thái cũ bên dưới

> Gói staging dot2972 được parent cho phép áp trực tiếp ở
> vòng 171. Ma trận hiện **460/461 mục, vòng 171 delta 0, còn
> X-34 PARTIAL**; không tự promote, không xóa MVC.
> Trạng thái đã đổi so với bản r169 gốc: (1) drift freeze đã
> đóng theo phương án B — freeze **153 = 134 parity-read + 19
> comment-only**, `freezeTestsBaseHosp` 114, manifest sha
> `514d543a…` khớp (dot-2969/2971/2980); (2) SSO
> `SiteBaseHospWebHost=http://127.0.0.1:3533/` giữ slash cuối
> và tile web-sso HOSP đã bỏ `dotnetUrl` (dot-2975) — gate
> G3-sso-host/G3-tile phía code PASS, live tile vẫn PENDING;
> mobile `dotNetPort` + comment nginx vẫn còn. (3) Hệ quả:
> `x34-deletion-dry-run.mjs --check` tại base này exit 1 với
> đúng 3 dòng missing needle cũ sau repoint (ref tile + plan
> REPOINT SSO/tile) — script đó thuộc slice2 vòng 171, slice
> này KHÔNG đụng; evaluator r169 nay tính cả missing ref/plan
> vào drift nên G0-dry-run FAIL trung thực tới khi slice2
> merge, không PASS giả. Dry-run mặc định (không `--check`)
> của cả hai script exit 0; `--check` exit 1 khi NOT_READY là
> đúng thiết kế. Gate còn PENDING: G1-freeze, G3-tile (mobile/nginx), G3-live-tile,
> G3-db-menu, G2-api-baseline. Nội dung r169 bên dưới giữ làm
> hồ sơ gốc; chỗ nào mâu thuẫn trạng thái, mục cập nhật này
> thắng.

> Base `d9e31c2a5`, ma trận hiệu dụng **460/461 mục, chỉ X-34
> PARTIAL** (77 mục signed-off 2026-12-25 đã trừ). Gói r168
> `docs/x34-parent-verify-pack.md` vẫn là checklist pha; tài
> liệu này là bản r169 cập nhật trạng thái thật tại base mới
> + evaluator máy-đọc `scripts/x34-parent-verify-r169.mjs`.
> Worker KHÔNG tự xóa MVC, không merge/push/login/build nặng,
> HO71 không đụng. X-34 giữ PARTIAL, không tự promote.
>
> **Kết luận tại `d9e31c2a5`: NOT_READY — chưa được xóa.**
> Dry-run `--check` FAIL (exit 1) do drift freeze cascade
> dưới đây; plan 24 entry guard 0 vẫn đúng. UALogin phía Next
> đã đóng (dot-2962), còn repoint SSO host giữ slash + tile +
> live tile + freeze + baseline API là việc parent trước xóa.
>
> **Logic gate (tránh vòng tròn):** kích hoạt ở 460/461
> (chỉ X-34 còn) → parent xóa + verify hậu-xóa PASS → mới
> chốt **461/461**. Không chờ 461/461 trước khi xóa.

## Quy trình 6 bước (senior tự approve)

1. **Planning** — chạy dry-run `--check/--plan` tại
   `d9e31c2a5`, truy nguyên nhân drift tới file:dòng, đối
   chiếu UALogin/repoint/tile tại code thật, gom thành gate
   PASS/FAIL/PENDING máy-đọc thay vì checklist chữ thuần.
2. **Review (senior tự approve)** — quyết định: (a) FAIL
   (số chốt/guard/ma trận lệch) tách khỏi PENDING (việc
   parent chưa làm) để không đọc nhầm "chưa làm" thành lỗi
   code và ngược lại; (b) drift freeze sửa bằng gỡ literal
   khỏi comment gây cascade (khuyến nghị) thay vì nâng
   EXPECTED/manifest lên 153 làm lệch mọi docs 152; (c) sửa
   bất nhất r168: build gate là HOSP.API csproj + `sln list`
   3 project, KHÔNG build toàn sln (Base.Web net6.0 →
   Infrastructure net8.0 mismatch có từ trước); (d) blocker
   UALogin trong dry-run là needle stale, bằng chứng đóng là
   code dot-2962 + live tile sau repoint, không phải dòng
   BLOCKER đó.
3. **Development** — tài liệu này + evaluator chỉ-đọc
   `scripts/x34-parent-verify-r169.mjs` (arg lạ exit 2,
   `--check` exit 1 khi NOT_READY, `--json`) + lock test
   dot2972. Script/test không chứa literal tên cây/cổng Web
   để không tự tăng freeze.
4. **Testing** — dry-run `--check` tại base ghi đúng 4 drift;
   targeted vitest dot2972 (synthetic READY/NOT_READY, guard,
   slash); eslint targeted. Không login/build/xóa.
5. **Review** — số đếm khớp dry-run thật: cây 309/API 38/
   Infra 348/Base.Web 138, plan 24, guard 0, parity-read 134.
6. **Publishing** — commit local branch slice chờ parent;
   xóa thật chỉ parent chạy gói này khi mọi gate PASS.

## Drift freeze tại d9e31c2a5 — nguyên nhân + cách đóng

Dry-run `--check` exit 1, đúng 4 dòng drift + manifest lệch:

| Khóa | Expected | Got |
|---|---:|---:|
| `freezeTestsBaseHosp` | 113 | 114 |
| `freezeCommentOnly` | 18 | 19 |
| `keepFreezeMissing` | 0 | 1 |
| `freezeManifestSha256` | `04ec3a5e…` | `514d543a…` |

Nguyên nhân một gốc: test dot2962
(`tests/unit/dot2962-basehosp-review168-ualogin-login-blocker.test.ts:22`)
chứa literal tên cây Web trong **comment** → freeze đếm thêm
1 comment-only (152 → 153 entry, parity-read vẫn 134,
direct 13/indirect 121 không đổi) → manifest canonical sha
lệch → entry FREEZE trong KEEP/FREEZE mất điều kiện
`152 + manifest khớp` → `keepFreezeMissing` 0 → 1. Đây là
cascade đếm, không phải parity-read mới, không phải ref sống
mới: plan 24 entry, guard violation 0, ref sống chưa phân
loại 0, API closure chạm Web 0 đều giữ nguyên.

Cách đóng (slice freeze-counts/parent, ngoài allowed slice
này — gói này không tự sửa số chốt):

- **Khuyến nghị A:** gỡ literal khỏi comment dot2962 (viết
  tắt không literal như các test dot2960/2961/2963/2965 đã
  làm) → về 113/18/152, manifest sha gốc `04ec3a5e…`,
  `keepFreezeMissing` 0, dry-run `--check` exit 0 mà không
  chạm EXPECTED/manifest/docs.
- **Phương án B:** chấp nhận 153 (114/19) → regen manifest +
  EXPECTED + mọi docs/test đang chốt 152/18 cùng một commit.
  Chỉ chọn B nếu parent muốn comment-only cũng đóng băng;
  chi phí churn cao, không thêm an toàn parity.
- Cấm: sửa riêng EXPECTED cho khớp, nới guard allowlist,
  hoặc xóa khi `--check` còn đỏ.

## UALogin — phía Next đã đóng, còn repoint + live

- Đã đóng dot-2962: `resolveLegacyLoginAction` nhận
  `/Login/UALogin` (không phân biệt hoa/thường, slash cuối
  tùy chọn) → middleware rewrite sso-adopt, token chỉ GUID
  canonical, `returnUrl=/Home/Index` map về `/`, token cắt
  khỏi redirect/next, `Referrer-Policy: no-referrer`; action
  Login cũ còn lại map tường minh hoặc fail-closed. Chi tiết
  `docs/ualogin-login-blocker.md`.
- Dòng `BLOCKER Next chưa có legacy route /Login/UALogin`
  dry-run còn in là **stale**: bộ kiểm needle
  `'/Login/UALogin'` không khớp cách triển khai regex +
  `'ualogin'`. Không dùng dòng đó làm gate; evaluator r169
  kiểm `case 'ualogin'` + middleware `legacyLogin ===
  'ualogin'`. Sửa needle dry-run thuộc slice sở hữu script
  đó, không chặn gói này.
- Còn lại trước xóa: SSO `appsettings.json:102`
  `SiteBaseHospWebHost=http://127.0.0.1:5233/` → URL Next
  thật **giữ slash cuối** (staging `http://127.0.0.1:3533/`;
  `:144` `UALoginAddress="Login/UALogin"` không slash đầu,
  thiếu slash thành `…3533Login/UALogin`); giữ `:133`
  `AppAPIHostName.SiteBaseHospWebHost="HOSP"` + property
  `BusinessConfig.cs:106` (reflection). web-sso tile
  `page.tsx:55` bỏ `dotnetUrl` 5233; mobile `dotNetPort:
  5233` + test modules; `proxy/nginx.conf:4` comment.
- Live tile sau repoint (parent/web-checker, desktop +
  mobile): tile SSO HOSP vào thẳng `/` không qua form, URL
  đáp không chứa `access_token`, token hỏng →
  `/login?next=` không mint, khác host/không cookie SSO vẫn
  vào được, session idle không timeout, 0 POST ghi ngoài
  ZZFAKE đảo ngược được. Chưa PASS → PENDING, không xóa.
- Production: redact `access_token` khỏi access log proxy/
  Next; URL production Next (host/TLS/cookie) chưa quyết
  thì chưa chốt được giá trị repoint.

## Gate PASS/FAIL/PENDING (evaluator r169)

```bash
node nextjs/apps/web-base-hosp/scripts/x34-parent-verify-r169.mjs
node nextjs/apps/web-base-hosp/scripts/x34-parent-verify-r169.mjs --check  # exit 1 khi NOT_READY
node nextjs/apps/web-base-hosp/scripts/x34-parent-verify-r169.mjs --json
node nextjs/apps/web-base-hosp/scripts/x34-deletion-dry-run.mjs --check --plan --keep
```

| Gate | PASS khi | Tại d9e31c2a5 |
|---|---|---|
| G0-matrix | 460/461, chỉ X-34 PARTIAL, 77 signed-off | PASS |
| G0-plan-guard | plan 24 (DELETE 8/REPOINT 4/DB-REPOINT 2/DB-KEEP 1/KEEP 7/FREEZE 2), guard 0 | PASS |
| G0-dry-run | `--check` exit 0, drift/missing/guard 0, manifest khớp | **FAIL** cascade trên |
| G1-freeze | 134 parity-read + count-inventory fixture/assert Next, vắng Web unit 3 app ENOENT=0 | PENDING |
| G3-ualogin-next | Next nhận UALogin dot-2962 | PASS |
| G3-sso-host | repoint Next, giữ slash cuối + key/HOSP | PENDING (thiếu slash = FAIL) |
| G3-tile | tile/mobile/nginx hết 5233 | PENDING |
| G3-live-tile | live desktop/mobile sau repoint | PENDING |
| G3-db-menu | SELECT + backup + rollback SQL sẵn sàng | PENDING |
| G2-api-baseline | baseline build/run API trước xóa | PENDING |

READY chỉ khi mọi gate PASS. Một FAIL → dừng điều tra;
PENDING → parent làm tiếp pha tương ứng, không xóa sớm.
Tiêu chí dừng cứng giữ nguyên r168 S1–S12 (ma trận, dry-run,
freeze, slash/tile, URL production, SELECT DB lạ, baseline
fail, live-check fail, login fail 1 lần dừng không retry,
RAM/flock gate, HO71/API/Infra/Base.Web/AppId cấm chạm,
ZZFAKE≠0 production, cron/watchdog ngoài repo còn 5233).

## Danh sách xóa / giữ (plan 24 entry)

DELETE 8: cây Web 309 file (Views 132/Areas 74/Controllers
52/wwwroot 37/Shims 5/Hubs 2/Helpers 2/Configs 1/Models 1/
csproj net6.0/Program.cs/appsettings.json, cổng 5233);
solution entry + GUID `{09F67705-2AE3-4ECD-9556-37E430771A7A}`
5 dòng; docker service `basehosp` 24 dòng (giữ `hospapi`);
`run-base-hosp.sh`; `run-hosp-stg.sh`; `setup.sh` bỏ 5233
+ đếm 23→22 apps; `sync-assets.sh` 2 entry (10→9 mỗi mảng);
`DOCKER-SETUP.md` dòng basehosp + đếm 23→22.

REPOINT 4: SSO host (slash trên), web-sso tile, mobile
`dotNetPort`, nginx comment. DB-REPOINT 2:
`Sys_Application.Host`, `Sys_ShortcutMenu` (SELECT kiểm,
backup `dbo.X34_Repoint_Backup`, rollback riêng, script
`scripts/x34-repoint*.sql` mặc định dry-run — inventory
dot-2963 trên DB demo: 0 dòng trỏ `:5233`, parent vẫn SELECT
lại trên DB đích). DB-KEEP 1: `Sys_Module.UrlAddress` +
`Sys_App_Modules` giữ nguyên.

KEEP 7: HOSP.API 38 file net8.0 cổng 5333 (NoticeHub
`/signalr` + ticket verifier — cấm xóa theo grep tên trùng
hub Web); Infrastructure 348 (consumer 10→9); Base.Web 138
cổng 5238; `BusinessConfig.SiteBaseHospWebHost`; AppId
`newtouch.base.web` BFF + friend row + đăng ký DB;
`his-dll-common/Net6` 14 DLL; Next 3533. FREEZE 2: manifest
152 (mục tiêu sau đóng drift) + `count-inventory.mjs`.

## Build/run API sau xóa (baseline → hậu-xóa)

Baseline trước xóa, lặp **nguyên lệnh** hậu-xóa, so từng
dòng; lệch bất kỳ → rollback. Launcher `run-base-api.sh`
stale `bin/Release/net6.0` sửa net8.0 ở commit riêng trước.

```bash
free -m; flock -n ~/workspace/heavy-gate.lock -c 'echo FLOCK_FREE' || echo FLOCK_BUSY
# available >=1400MB + FLOCK_FREE mới build; một build tại một thời điểm
flock ~/workspace/heavy-gate.lock timeout 900 ~/workspace/dotnet8/dotnet build \
  Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Newtouch.HIS.Base.HOSP.API.csproj \
  -c Release --nologo -m:1
~/workspace/dotnet8/dotnet sln Newtouch.HIS.Base/Newtouch.HIS.Base.sln list
# hậu-xóa đúng 3 project Infrastructure/Base.Web/HOSP.API;
# KHÔNG gate build toàn sln (TFM mismatch có từ trước)
node nextjs/apps/web-base-hosp/scripts/x34-deletion-dry-run.mjs --check --keep
# số chốt hậu-xóa cập nhật cùng commit xóa; ref sống/guard/missing = 0
ASPNETCORE_URLS=http://127.0.0.1:15333 ~/workspace/dotnet8/dotnet \
  Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll
# env DB/Redis/secret theo launcher parent, proxy unset, không ghi secret;
# probe không login/ghi: GET / 404, GET /signalr 400,
# POST negotiate 401, GET /api/Auth/GetToken 405 (mốc 5333 r167);
# refused/500 = FAIL; kill cổng tạm đúng PID verify cmdline,
# PASS mới restart 5333 + live-check Next health/menu/notice
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3533/api/health
ss -ltn | grep 5233 || echo "5233 da dong"
docker compose config >/dev/null  # hết basehosp, còn hospapi
```

## Thứ tự commit / push / ls-remote (chỉ parent)

1. Commit freeze + repoint code (menu DB repoint trước lệnh
   xóa, Next đã sống làm đường lui; SELECT + backup +
   rollback SQL ghi biên bản, `@@ROWCOUNT` khớp SELECT).
2. Commit xóa: `git rm -r` cây Web + 2 launcher, sửa
   sln/docker/setup/sync-assets/DOCKER-SETUP, cập nhật số
   chốt dry-run hậu-xóa cùng commit. `git status --short`
   đối chiếu đúng phạm vi, không lan API/Infra/Base.Web/HO71.
3. Verify hậu-xóa PASS toàn bộ (evaluator READY, dry-run số
   chốt mới exit 0, grep ref sống 0 ngoài docs lịch sử,
   build/run API so baseline, live desktop/mobile, ZZFAKE=0)
   → commit chốt ma trận X-34 PASS **461/461**.
4. Parent merge, push V2.2, verify
   `git ls-remote origin V2.2` khớp hash local mới báo xong,
   rồi xóa branch đã merge. Worker không merge/push.

## Rollback

Kích hoạt khi build/run API lệch baseline, login/menu/
notice/tile vỡ, unit ENOENT>0, SELECT hậu-UPDATE còn dòng
`:5233` lạ không sửa tiến an toàn được trong cửa sổ đổi:

1. `git revert <commit-xóa>` (không reset --hard lịch sử đã
   push); repoint là nguyên nhân thì revert tiếp ngược thứ tự.
2. Khôi phục menu DB từ backup bằng rollback SQL viết trước;
   SELECT xác nhận Host/MenuUrl gốc.
3. Khôi phục SSO `SiteBaseHospWebHost` gốc giữ slash; chỉ
   khởi động lại Web 5233 khi thật cần đường lui, probe
   `/Login/Index`.
4. X-34 về PARTIAL, ma trận 460/461, ghi mục fail + bằng
   chứng; không chốt 461/461, không xóa lại tới khi nguyên
   nhân có fix và chạy lại từ gate G0.

## Bảng ký parent

| Pha | Bằng chứng phải lưu | Ký/ngày |
|---|---|---|
| G0 gate | evaluator + dry-run output, hash thực thi, drift đã đóng exit 0 | |
| G1 freeze | 135 file theo app, unit 3 app ENOENT=0 vắng Web | |
| G2 baseline | build API, sln list, mã probe 404/400/401/405, launcher net8.0 | |
| G3 repoint | diff SSO slash/tile/mobile/nginx, SELECT+backup+rollback, live tile | |
| Xóa | `git status` trước commit, hash commit xóa, diff sln/docker/setup | |
| Hậu-xóa | dry-run số chốt mới, build/run so baseline, health, live, ZZFAKE=0, ls-remote | |
| Rollback (nếu có) | mục fail, revert hash, SELECT khôi phục | |

## Cập nhật r174 (dot-3007, base `6dac41850`)

Freeze manifest 153/19/114 **không khớp** sha thật trên
V2.2 hiện tại: dot-3003 (merge r173) là parity-read
indirect thứ 135, freeze-verify exit 1 drift
filesystem-only. Đã regen manifest **154/19/115**
(parity-read 135 = base-hosp 96 + base-web 37 + pds 2,
indirect 122), sha canonical `6a179ddb…`, content hash
`f7434bf7…`, ref-target `b4485fe5…` không đổi,
freeze-verify `--check` exit 0 drift 0. Evaluator tách
gate: `G1-freeze-manifest` **PASS** (hash thật), còn
`G1-freeze` **PENDING** — fixture/rewrite 135 parity-read
+ count-inventory + vắng Web ENOENT=0 chưa chạy, không
PASS giả toàn gate. Verdict NOT_READY: 8 PASS / 3 PENDING
(G1-freeze, G3-db-menu, G2-api-baseline) / 1 FAIL
(G0-dry-run, 3 drift launcher EXPECTED stale sau
dot-3003 thuộc slice api-baseline). Chi tiết:
`docs/dot3007-x34-freeze-r174.md`. X-34 PARTIAL 460/461,
không xóa MVC.

# Verify r164 slice3 — X-34 deletion inventory (dot-2929)

- Base: V2.2 `92bb3d169`; branch `dot-2929-basehosp-review164-x34-inventory`;
  worktree `~/workspace/wt-2929`. Chỉ portal web-base-hosp.
- **Không xóa MVC/file nào, không sửa .NET, không merge/push/login/HO71.**
  X-34 giữ PARTIAL, không tự promote; xóa thật chỉ parent khi
  461/461 mục + parent verify.

## Quy trình 6 bước (senior tự approve)

Planning (kiểm kê lại project/solution/docker/launcher/SSO
host/menu + freeze parity tests tại base mới) → Review (quyết
định: đóng bao tham chiếu đệ quy từ HOSP.API thay grep một lớp
r159–r163; quét ref sống chưa phân loại để HISTORICAL không giấu
ref sống; không build .NET trong slice — độc lập tham chiếu là
điều kiện cần, build API-only hậu-xóa thuộc checklist parent) →
Development (dry-run mở rộng chỉ-đọc + `docs/x34-deletion-inventory.md`
+ mục r164 ma trận + lock test dot2929) → Testing (dưới) →
Review (đối chiếu số với git/filesystem thật) → Publishing
(commit local chờ parent).

## Kết quả

- Dry-run `--check` exit 0, drift/missing = 0: Web 309 file,
  API 38, Infrastructure 348, Base.Web 138; freeze 152 test =
  134 parity-read (95/37/2, direct 13/indirect 121, 78 subpath)
  + 18 comment-only, manifest hash khớp; plan 24 entry
  (DELETE 8/REPOINT 4/DB-REPOINT 2/DB-KEEP 1/KEEP 7/FREEZE 2),
  checklist parent 8 mục, blocker 4.
- **API closure**: 2 project (HOSP.API → Infrastructure, dừng
  đệ quy), 15 HintPath rút gọn 11 DLL `his-dll-common/Net6`,
  22 PackageReference, chạm cây Web trong bao 0;
  ProjectReference tới Web 0.
- **Solution/docker/launcher/SSO/menu**: 1 sln chạm Web (đúng
  entry DELETE kèm GUID + 4 dòng platform); docker service
  `basehosp` + `DOCKER-SETUP.md`; launcher `run-base-hosp.sh`/
  `run-hosp-stg.sh` + `setup.sh` ALL_PORTS + sync-assets; SSO
  `SiteBaseHospWebHost` repoint (giữ key/AppAPIHostName), web-sso
  tile, mobile dotNetPort, nginx comment; menu DB
  `Sys_Application.Host`/`Sys_ShortcutMenu` DB-REPOINT,
  `Sys_Module`/`Sys_App_Modules` DB-KEEP; SQL menu trong repo
  trỏ cổng Web: 0.
- **Ref sống chưa phân loại: 0.** Quét đầu ra 7 dương tính giả,
  phân loại từng file (comment XML nhiều dòng Infrastructure.csproj,
  comment `/**` BaseCrudClient.tsx, test mobile `__tests__` đã
  trong plan, 4 SQL dịch mà 5233 là mảnh GUID); bộ quét sửa đúng
  (bỏ comment XML, nhận `/**`, SQL chỉ tính cổng kèm hai chấm),
  không nới số chốt. HISTORICAL 56 file (gồm doc mới), không chặn.
- Ma trận inventory test cập nhật theo lock test mới:
  unit-files 704→705, unit-test-decls 4622→4628,
  family-review-parity 453→454.

## Testing

- `node scripts/x34-deletion-dry-run.mjs --check` → exit 0.
- Targeted vitest 5 file (dot2929 + dot2918 + dot2910 + dot2903
  + dot2548): **28/28 PASS**.
- eslint targeted (lock test + dry-run script): exit 0.
- Không build Next/.NET, không live-check/login trong slice này
  (inventory tĩnh; live-check thuộc web-checker/parent).

## Blocker/residual X-34

Gate 461/461 mục + parent verify chưa mở; Next chưa có
`/Login/UALogin`; freeze thật 134 parity-read + count-inventory
chưa fixture/rewrite (mới manifest); URL production + menu DB
parent repoint kèm backup/rollback; cron/watchdog ngoài repo
parent rà trước lệnh xóa. Chi tiết:
`docs/x34-deletion-inventory.md`.

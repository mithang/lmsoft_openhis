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
(base trước slice: 366 unit file).

## X-35 — Inventory test thật

| Khóa đếm | Số | Cách đếm |
|---|---:|---|
| `unit-files` | 490 | `tests/unit/*.test.ts` (vitest include duy nhất) |
| `unit-test-decls` | 3214 | dòng `it(`/`test(` (gồm `.each` chưa nhân hệ số) |
| `e2e-spec-files` | 7 | `tests/e2e/*.spec.ts` |
| `e2e-test-decls` | 58 | dòng `test(` trong spec |
| `e2e-support-files` | 7 | 4 global-setup + 3 playwright config phụ |
| `fixture-files` | 4 | `tests/fixtures/dot-{77,78,112,113}/*.ts` |

Lưu ý trung thực: `unit-test-decls` là số khai báo tĩnh, không phải số
case chạy thật — 24 khai báo `.each` nhân thêm case lúc chạy, và một
số test sinh case theo vòng lặp dữ liệu. Chỉ full run mới cho số case
thật; slice này chưa chạy full (xem residual).

### Họ chức năng unit (mỗi file đúng 1 họ, theo thứ tự ưu tiên tên file)

| Khóa họ | Số | Phạm vi |
|---|---:|---|
| `family-review-parity` | 239 | tên chứa `reviewNN`: parity từng họ màn hình/action qua các vòng review-100 |
| `family-domain-early` | 107 | nghiệp vụ/danh mục/form/label/audit đợt đầu (thuốc, khoa, nhân viên, phí…) |
| `family-partial-fix` | 71 | `partial-fixNN`: sửa PARTIAL từng mục ma trận |
| `family-cross-cutting` | 39 | session/SSO/CSRF/culture/a11y/health/config/static/inventory/BFF-guard… |
| `family-residual` | 18 | `residual`: tồn dư parity gom theo đợt |
| `family-typed-schema` | 15 | typed-row/schema/shape/ack fail-closed |
| `family-inventory-lock` | 1 | chính lock test dot-2548 này |

Tổng 7 họ = 490 = `unit-files` (lock test assert).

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
| Staging lịch sử | — | `run-staging-dot109.sh` cổng 3540 (đợt dot-109, heap 1024) | Không phải cổng staging hiện hành 3533 |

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
   `.env.local` chmod 600, không commit). Probe `GET /api/health`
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
  0 lỗi, lint 0 lỗi, `count:inventory` ok (538 = 502 + 36, 68 page,
  39 BFF, allowlist 170 + 100 = 270). `next build` trong worktree
  slice chỉ chạy khi RAM available ≥ 1400MB và không tranh rebuild
  web-checker; nếu dưới gate thì ghi BUILD chờ, không ép build —
  parent rebuild sau merge là bằng chứng build tại V2.2 mới.
  E2E chưa chạy (cần server staging + env login, ngoài phạm vi
  worker). Slice này **không tự promote** X-35.
- X-34: Web MVC net6.0 chỉ xóa khi ma trận review-100 đạt 100% và
  parent verify; deploy thường trực/public/TLS/systemd chờ user quyết.
- Cập nhật ma trận này mỗi khi thêm/xóa test file hoặc đổi
  cổng/standalone/health — lock test dot-2548 sẽ FAIL nếu quên.

# Portal Base HOSP (Next.js) — Quản trị bệnh viện

> **ĐỪNG NHẦM VỚI Base Web** (đợt 2, port 3538, AppId `BASE.BASE`, menu tĩnh).
> Đây là **Base HOSP** — project .NET riêng `Newtouch.HIS.Base.HOSP.Web`
> (port .NET 5233, AppId **`newtouch.base.web`**), port staging Next.js **3533**.

## Chạy

```bash
cp .env.local.example .env.local   # đã có sẵn .env.local cho staging
pnpm install                        # lần đầu (xem lockfile ở repo root)
pnpm --filter @his-next/web-base-hosp dev    # http://127.0.0.1:3533
pnpm --filter @his-next/web-base-hosp build
pnpm --filter @his-next/web-base-hosp start  # http://127.0.0.1:3533
```

Lưu ý môi trường (đợt 3): `pnpm --filter` đôi khi treo >10 phút (pnpm chờ pipe,
không có tiến trình con) — khi đó dùng binary trực tiếp trong
`apps/web-base-hosp/node_modules/.bin/` (`eslint`, `tsc`, `vitest`, `next`,
`playwright`). VM reboot ~2h/lần: kiểm tra stack lõi (`ss -ltn` 1433/6379/41142/
7001/7002/5208) rồi chạy `bash ~/workspace/recovery.sh` nếu cần; `pnpm` global
có thể mất sau reboot → cài lại `pnpm@9.15.4`.

## Phạm vi hiện hành (dot-2534, review 79, 2026-12-25, base V2.2 `74aa2d228`)

> **SUPERSEDED:** mô tả đợt 4 cũ ("59 route", shell, BLOCKED-JWT/
> BLOCKED-NO-API toàn bộ danh mục) đã lỗi thời và bị thay thế bởi ma trận
> review-100 verify386 (538 mục = 502 action + 36 cross-cutting X;
> ảnh chụp r78 trong file ma trận: 393 PASS / 124 PARTIAL / 1 STUB /
> 4 MISSING / 16 BLOCKED — promote do parent ghi, README không tự nâng).
> Định nghĩa đếm chốt (538 = 502 + 36) khóa bằng `src/lib/inventory-count.ts`
> + test dot-2534 + `pnpm count:inventory` (`scripts/count-inventory.mjs`);
> chi tiết đầy đủ: đầu `ROUTE-INVENTORY.md`
> (phần dưới đó là lịch sử đợt 4, không dùng để kết luận hiện hành).

- **69 page** (`src/app/**/page.tsx`; 61 href menu + 4 page tĩnh ngoài menu + 4 page động) + **41 BFF route**
  (`src/app/**/route.ts`), đếm bằng script tại base trên.
- **Allowlist BFF 271 action** (`src/lib/base-actions.ts`: đọc 170 +
  ghi 101) gọi HOSP.API qua `/api/base`, kèm các BFF route riêng
  (auth/session/SSO-adopt, danh mục, thông báo, menu… — tra code
  `src/app/api/`, không tra bảng §6 cũ trong ROUTE-INVENTORY).
- **Login thật** qua BFF `POST /api/auth/login` → BaseAPI `CheckPwd`
  (AppId `newtouch.base.web`); nhận phiên SSO qua
  `GET /api/auth/sso-adopt`. Session BFF httpOnly, sliding 30 phút.
- Vùng chưa PASS (PARTIAL/STUB/MISSING/BLOCKED, gồm nhóm chờ
  user/vendor quyết) tra từng dòng trong ma trận verify386; không suy
  từ README này. Chưa 538/538 PASS thì chưa xóa Web MVC HOSP.
- **Deferred từ LOOP-1000** (ghi đúng trạng thái, không tự sửa logic .NET):
  K10-03 lưới tổ chức 0 dòng (chờ quyết BA/PM), K10-06 thiếu `xt_sffl` (vendor DDL).

## Cấu hình

Ma trận đối chiếu tên key `appsettings.json` của HOSP.Web với env Next
(X-32, chỉ tên key, secret chỉ env): [`docs/config-matrix.md`](docs/config-matrix.md).
Ma trận menu động theo vai trò ClientsData gốc vs `/api/menu` +
DynamicMenuNav đã nối Shell dot-2770, fallback tĩnh tối thiểu
(X-03/A020, chờ live-check 2 tài khoản khác quyền):
[`docs/menu-matrix.md`](docs/menu-matrix.md).

## Test

Inventory test thật (unit/e2e theo họ) + ma trận port/deploy staging
3533/standalone/health/gate RAM (X-35/X-34):
[`docs/test-deploy-matrix.md`](docs/test-deploy-matrix.md).

```bash
pnpm --filter @his-next/web-base-hosp test        # unit (vitest)
pnpm --filter @his-next/web-base-hosp test:e2e    # Playwright Firefox
# E2E login đúng cần env BASEHOSP_E2E_PASSWORD (mật khẩu tài khoản demo 000000,
# đọc từ README vận hành .NET lúc chạy, KHÔNG ghi vào file/test).
# KHÔNG test sai mật khẩu (đã có 2 lần sai tích lũy ở P1 — lần 3 khóa tài khoản).
```

## Ảnh chụp (§10.5)

`shots/dot-4/` — ảnh lịch sử đợt 4, mọi trang đã code lúc đó, desktop 1440x900 + mobile 390x844
(viewport thường, không `is_mobile`), login 1 lần tài khoản demo rồi chụp tiếp
trong phiên. Xem danh sách + nhận xét render + số đo tràn ngang ở báo cáo vòng.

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

## Phạm vi (đợt 4, hạn chế — xem `ROUTE-INVENTORY.md`)

- **59 route**: `/login`, dashboard `/`, `/gioi-thieu` (tĩnh DONE), `/chon-co-so`,
  `/thong-bao` + 54 trang shell theo luồng quản trị
  (tổ chức → khoa/phòng → nhân viên → vai trò/quyền → danh mục dùng chung).
- **Login thật** qua BFF `POST /api/auth/login` → BaseAPI `CheckPwd`
  (AllowAnonymous, AppId `newtouch.base.web`). Session BFF httpOnly, sliding 30 phút.
- **Dữ liệu thật**: cách dùng thuốc (43 mục) + dạng bào chế (36 mục) qua
  `GetMediUsageList` / `GetDrugFormulationUsageList` (AllowAnonymous).
- **Chặn thật, không số liệu giả**:
  - BLOCKED-JWT — menu theo vai trò, tổ chức/khoa/người dùng (BaseAPI),
    nhận phiên SSO (`Login/UALogin` — HOSP có action thật, mint từ Redis),
    thông báo qua HOSP.API (`Notice/Get` `[DefaultAuthorize]`).
    Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter.
  - BLOCKED-NO-API — toàn bộ dữ liệu danh mục quản trị (60 class controller đọc
    DB trực tiếp trong HOSP .NET 5233, không có endpoint API cho BFF).
  - HARD-BAN — `GetAuthCode` (captcha tắt), `GetNewFieldUniqueValue` (ghi DB Sett),
    `YibaoUploadApi` ×2 (gọi API BHYT ngoài).
- **Deferred từ LOOP-1000** (ghi đúng trạng thái, không tự sửa logic .NET):
  K10-03 lưới tổ chức 0 dòng (chờ quyết BA/PM), K10-06 thiếu `xt_sffl` (vendor DDL).

## Test

```bash
pnpm --filter @his-next/web-base-hosp test        # unit (vitest)
pnpm --filter @his-next/web-base-hosp test:e2e    # Playwright Firefox
# E2E login đúng cần env BASEHOSP_E2E_PASSWORD (mật khẩu tài khoản demo 000000,
# đọc từ README vận hành .NET lúc chạy, KHÔNG ghi vào file/test).
# KHÔNG test sai mật khẩu (đã có 2 lần sai tích lũy ở P1 — lần 3 khóa tài khoản).
```

## Ảnh chụp (§10.5)

`shots/dot-4/` — mọi trang đã code, desktop 1440x900 + mobile 390x844
(viewport thường, không `is_mobile`), login 1 lần tài khoản demo rồi chụp tiếp
trong phiên. Xem danh sách + nhận xét render + số đo tràn ngang ở báo cáo vòng.

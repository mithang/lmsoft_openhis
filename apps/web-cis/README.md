# web-cis — Portal Khám chữa bệnh ngoại trú (CIS) Next.js

Portal Next.js cho website CIS .NET (`Newtouch.CIS.Web`, port .NET 5234;
CIS.API port 5334). Đợt 4, **phạm vi hạn chế** theo plan §11 (xem
`~/workspace/research-loop/PORTAL-NEXTJS-EXPO-PLAN.md`).

- **Port staging: 3534** (`pnpm --filter @his-next/web-cis dev/start --hostname 127.0.0.1 --port 3534`).
  Không dùng port prod 5234.
- **AppId BFF: `CIS`** (đọc trong `Newtouch.CIS.Web/appsettings.json`,
  `BusinessConfig.AppId`). Login qua BFF CheckPwd (AllowAnonymous).
- **Route inventory:** `ROUTE-INVENTORY.md` — đếm thật **65 controllers,
  312 file `.cshtml`, 808 action routable** (plan §2 ghi 311 views là sai).
  CIS.API: 14 controllers, 24 endpoint.
- **Phạm vi đợt 4:** 43 route Next.js (`/login`, `/` dashboard, `/gioi-thieu`,
  `/chon-co-so` + 39 trang shell theo luồng khám: đăng ký → khám → chỉ định →
  thuốc → viện phí → ra viện). BFF chỉ cho endpoint AllowAnonymous đã verify
  (CheckPwd login + GetMediUsageList/GetDrugFormulationUsageList). Vùng cần JWT
  hiển thị trạng thái thật "chưa kết nối được — chờ credential app nội bộ
  (BLOCKED-JWT)"; vùng dữ liệu chỉ CIS Web .NET đọc được thì BLOCKED-NO-API.
  Không mock data production, không placeholder số liệu giả.

## Chạy

```bash
cp .env.local.example .env.local   # BASE_API_URL=http://127.0.0.1:7001, BASE_API_APP_ID=CIS
pnpm --filter @his-next/web-cis dev   # http://127.0.0.1:3534
```

## Kiểm tra

```bash
pnpm --filter @his-next/web-cis lint
pnpm --filter @his-next/web-cis typecheck
pnpm --filter @his-next/web-cis test
CIS_E2E_PASSWORD=<mật khẩu tài khoản demo 000000, đọc lúc chạy — KHÔNG ghi vào file> pnpm --filter @his-next/web-cis test:e2e
```

Lưu ý môi trường (đợt 3): `pnpm --filter` có thể treo — nếu treo thì dùng binary
trực tiếp trong `apps/web-cis/node_modules/.bin/` (eslint/tsc/vitest/next/playwright).
VM reboot ~2h/lần — kiểm tra stack lõi trước khi làm (`ss -ltn` cổng
1433/6379/41142/7001/7002/5208); nếu stack down thì chạy `bash ~/workspace/recovery.sh`.

## Blocker còn tồn

1. **BLOCKED-JWT** — BaseAPI global `AuthorizeFilter`: mọi endpoint có phân quyền
   cần JWT do AuthCenter cấp (8015/8016 đang SHED), cần credential app nội bộ —
   quyết "internal-client credential source" chờ user từ 2026-10-27. BFF không tự
   mint JWT, không đoán credential. Token Sett.API (5 action CIS gọi qua
   SiteSettAPIHelper) chờ quyết F-API-01.
2. **BLOCKED-NO-API** — dữ liệu khám nằm ở DB `Newtouch_CIS` / `NewtouchHIS_Base`
   qua domain service/repo của CIS Web 5234; CIS.API 5334 có 24 endpoint thật
   nhưng cần token Redis do CIS.API Auth/GetToken cấp (app đăng ký +
   Authorized() qua xt_accessregistor).
3. **HARD-BAN** — `Home/Default` (view gốc 17 dòng là trang trống);
   `Home/GetNewFieldUniqueValue` (ghi live DB — không bao giờ gọi như probe).
4. **Deferred (không tự quyết)** — tên menu CIS trong Sys_Module chưa có dấu;
   PatientBasic.cshtml :883/:885 là file của Sett.Web, không phải CIS;
   GetBllxList / BlysRepo.GetYsTree là code EMR; cột BedNo còn thiếu
   (WardMaintenance). Xem ROUTE-INVENTORY.md §6.

## Ảnh giao diện (§10.5)

`shots/dot-4/` — desktop 1440x900 + mobile 390x844 cho mọi trang đã code,
chụp bằng Playwright sau khi login 1 lần bằng tài khoản demo.

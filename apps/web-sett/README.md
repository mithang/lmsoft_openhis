# web-sett — Portal Kế toán viện phí (Sett) Next.js

Portal Next.js cho website Sett .NET (`Newtouch.Sett.Web`, port .NET 5221;
Sett.API port 7002). Portal cuối của chương trình refactor (đợt cuối, **phạm vi
hạn chế** theo plan §11 — xem `~/workspace/research-loop/PORTAL-NEXTJS-EXPO-PLAN.md`).

- **Port staging: 3521** (`pnpm --filter @his-next/web-sett dev/start --hostname 127.0.0.1 --port 3521`).
  Không dùng port prod 5221.
- **AppId BFF: `Sett`** (đọc trong `Newtouch.Sett.Web/appsettings.json`,
  `BusinessConfig.AppId`). Login qua BFF CheckPwd (AllowAnonymous).
- **Route inventory:** `ROUTE-INVENTORY.md` — đếm thật **127 controllers ✓,
  474 file `.cshtml` (plan §2 ghi 473 là sai), 1340 action routable**
  (1122 khai báo + 218 kế thừa). Sett.API: 4 class, 15 endpoint.
- **Điểm khác Sett với 10 portal trước:** Sett.API 7002 **không yêu cầu JWT**
  (không có auth middleware) — 8 endpoint đọc đã mở được qua BFF với dữ liệu
  thật (đăng ký chờ khám, hồ sơ đăng ký + tiền ghf/zlf, bệnh nhân nội trú,
  đơn hàng). 5 endpoint ghi tiền (OrderCreate/PayOrder/...) + BookingESB
  KHÔNG gọi live — cần quyết mở khóa ghi riêng.
- **Phạm vi vòng này:** 45 route Next.js (`/login`, `/` dashboard, `/gioi-thieu`,
  `/chon-co-so` + 40 trang shell theo luồng viện phí: đăng ký → thu ngân →
  ghi sổ nội trú → quyết toán → bảo hiểm → báo cáo + `/tra-cuu-xet-nghiem`
  dữ liệu thật mới ở vòng dot-6). BFF cho endpoint
  AllowAnonymous đã verify (CheckPwd login + GetMediUsageList/
  GetDrugFormulationUsageList) + 8 route Sett.API đọc (đủ 8/8 endpoint đọc —
  lis-report + lis-report-detail wire ở dot-6, probe thật đều 40004 vì demo
  không có báo cáo xét nghiệm). Vùng cần JWT hiển thị
  trạng thái thật "chưa kết nối được — chờ credential app nội bộ
  (BLOCKED-JWT)"; vùng dữ liệu chỉ Sett Web .NET đọc được thì BLOCKED-NO-API.
  Không mock data production, không placeholder số liệu giả.
- **Tiền tệ vi-VN:** mọi số tiền qua `src/lib/money.ts` (Intl vi-VN) —
  unit test khóa `37.5` → `"37,50"` (không thành 375).

## Chạy

```bash
cp .env.local.example .env.local   # BASE_API_URL=http://127.0.0.1:7001, BASE_API_APP_ID=Sett, SETT_API_URL=http://127.0.0.1:7002
pnpm --filter @his-next/web-sett dev   # http://127.0.0.1:3521
```

## Kiểm tra

```bash
pnpm --filter @his-next/web-sett lint
pnpm --filter @his-next/web-sett typecheck
pnpm --filter @his-next/web-sett test
SETT_E2E_PASSWORD=<lấy lúc chạy, KHÔNG ghi vào file — dòng này KHÔNG chứa mật khẩu> pnpm --filter @his-next/web-sett test:e2e
```

Lưu ý môi trường: `pnpm --filter` có thể treo — nếu treo thì dùng binary
trực tiếp trong `apps/web-sett/node_modules/.bin/` (eslint/tsc/vitest/next/playwright).
CẢNH BÁO MẬT KHẨU DEMO (bài học cứng, đã khóa tài khoản 3 lần: NX21, dot-14, dot-18):
mật khẩu gốc của 000000 KHÔNG có trong repo này và KHÔNG có trong README này.
Lấy read-only từ `Sys_UserLogOn.UserPwdPlaintext` của 000000 bằng sqlcmd chỉ-đọc
(cách coordinator dot-12 đã làm), rồi export làm `SETT_E2E_PASSWORD` lúc chạy.
TUYỆT ĐỐI KHÔNG dùng chuỗi placeholder trong README, chuỗi đã che, hay text lỗi
làm mật khẩu; kiểm tra `Locked=0` bằng SQL chỉ-đọc trước khi login; 401 thì DỪNG
và điều tra, không retry; KHÔNG tự UPDATE mở khóa — việc mở khóa do parent làm.
VM reboot ~2h/lần — kiểm tra stack lõi trước khi làm (`ss -ltn` cổng
1433/6379/41142/7001/7002/5208); nếu stack down thì chạy `bash ~/workspace/recovery.sh`.
`pnpm` global có thể mất sau reboot — cài lại `npm install -g pnpm@9.15.4`.

## Blocker còn tồn

1. **BLOCKED-JWT** — BaseAPI global `AuthorizeFilter`: mọi endpoint có phân quyền
   cần JWT do AuthCenter cấp (8015/8016 đang SHED), cần credential app nội bộ —
   quyết "internal-client credential source" chờ user từ 2026-10-27. BFF không tự
   mint JWT, không đoán credential.
2. **BLOCKED-NO-API** — dữ liệu viện phí nằm ở DB `NewtouchHIS_Sett` /
   `NewtouchHIS_Base` qua domain service/repo của Sett Web 5221; Sett Web
   KHÔNG gọi Sett.API (grep = 0) nên không có đường lấy dữ liệu thu ngân/ghi sổ/
   quyết toán ngoài 8 endpoint đọc của Sett.API 7002 đã mở.
3. **Ghi đơn / thanh toán qua Sett.API** (OrderCreate, PayOrder, PayOutpOrder,
   PayInHosOrder, LockerApply, BookingESB) — endpoint mở nhưng là ghi tiền thật,
   vòng này không gọi live; cần quyết mở khóa ghi riêng.
4. **HARD-BAN** — `Home/GetNewFieldUniqueValue` (ghi live DB — không bao giờ gọi
   như probe); `Login/GetAuthCode` (captcha tắt); ExampleManage (trang ví dụ
   vendor); Highcharts Sample1–16 (dữ liệu mẫu cứng).
5. **Deferred (không tự quyết)** — PatientBasic.cshtml :883/:885 địa chỉ mặc
   định Quảng Tây/Nam Ninh/Long An; payload :3100 + K16-01 (carry LOOP-1000);
   `city.json` là file của user — KHÔNG ĐỤNG; xt_sfdl A–F / G40 (PDS).
   Xem ROUTE-INVENTORY.md §6.
6. Chưa UAT, chưa cutover (DOD §5 chưa đạt: chưa có dữ liệu viện phí đầy đủ).

# web-pds — Portal Dược (PDS) Next.js

Portal Next.js cho website PDS .NET (`Newtouch.PDS.Web`, port .NET 5237;
PDS.API port 5337). Đợt 3, **phạm vi hạn chế** theo plan §11 (xem
`~/workspace/research-loop/PORTAL-NEXTJS-EXPO-PLAN.md`).

- **Port staging: 3537** (`pnpm --filter @his-next/web-pds dev/start --hostname 127.0.0.1 --port 3537`).
  Không dùng port prod 5237.
- **AppId BFF: `PDS`** (đọc trong `Newtouch.PDS.Web/appsettings.json`,
  `BusinessConfig.AppId`). Login qua BFF CheckPwd (AllowAnonymous).
- **Route inventory:** `ROUTE-INVENTORY.md` — 46 controllers, 185 `.cshtml`,
  449 action (đếm thật; plan §2 ghi 184 views là sai, sửa thành 185).
- **Thiết kế §10.1:** pattern Epic Willow / Cerner PharmNet — luồng nhập thuốc →
  tồn kho → phát thuốc → kiểm kê → giá bán → cảnh báo hết hạn; alert cố định,
  không toast; tự approve thiết kế.
- **Trạng thái:** DONE 7 (login, logout, session, drug-usage, drug-formulations,
  giới thiệu, chọn cơ sở), SHELL 29 trang, BLOCKED-JWT / BLOCKED-NO-API theo
  từng route, HARD-BAN 1 (testPrint). Không cutover — DOD §5 chưa đạt
  (chưa có dữ liệu dược thật, chưa UAT).

## Chạy

```bash
pnpm install
pnpm --filter @his-next/web-pds dev   # http://127.0.0.1:3537
```

Env: xem `.env.local.example` (`BASE_API_URL`, `BASE_API_APP_ID=PDS`,
`SSO_URL`). Không commit `.env.local`.

## Test

```bash
pnpm --filter @his-next/web-pds lint
pnpm --filter @his-next/web-pds typecheck
pnpm --filter @his-next/web-pds test
PDS_E2E_PASSWORD=<mật khẩu tài khoản demo 000000> pnpm --filter @his-next/web-pds test:e2e
```

**Cấm test sai mật khẩu** (đã có 2 lần sai tích lũy ở P1 — lần thứ 3 khóa tài
khoản demo). Mật khẩu đọc từ README vận hành .NET lúc chạy, không ghi vào file.

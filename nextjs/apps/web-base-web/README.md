# web-base-web — Portal Base Web Next.js (đợt 2, PHẠM VI HẠN CHẾ)

Portal Next.js cho website .NET `Newtouch.HIS.Base.Web` (port .NET **5238 — đang SHED**)
— Quản trị dữ liệu cơ sở: từ điển, cơ sở, ứng dụng, cấu hình toàn cục, dữ liệu cơ bản
(thuốc, chẩn đoán, quốc tịch/dân tộc, chứng hậu Đông y), phục hồi chức năng.
AppId BFF: `BASE.BASE` (verify trong `Newtouch.HIS.Base.Web/appsettings.json`).
Port staging Next.js: **3538** (không dùng 5238).

> **Trạng thái hiện tại:** xem `docs/review100-matrix.md` — ma trận 131 mục,
> PASS 111 / PARTIAL 0 / MISSING 1 / BLOCKED 19 sau vòng 2 đã merge và
> ma trận dot-3356 (PASS-code, chưa live-check vòng review100); delta vòng 3
> ghi dự kiến có điều kiện trong cùng tài liệu, chưa tự cộng. Giao diện dùng
> palette ocean xanh biển + trắng (dot-3344), tiếng Việt có dấu và CJK 0
> được khóa bằng guard dot-3345/dot-3354. Các mục phạm vi/chặn bên dưới là ghi chép đợt 2 lịch sử,
> số BLOCKED-JWT/BLOCKED-NO-API trong đó đã lỗi thời, không dùng làm trạng thái.

## Phạm vi làm được thật

- **Login qua BFF** (`POST /api/auth/login` → BaseAPI `CheckPwd`, AllowAnonymous,
  AppId `BASE.BASE`); session httpOnly, sliding 30 phút (chỉ danh tính đã verify,
  không bịa vai trò/khoa vì `BuildLoginStatusOpr` cần JWT).
- **Trang chủ** (`/` = `Home/Default`): menu tĩnh 3 nhóm giữ nguyên như bản .NET +
  dữ liệu tham chiếu thật (cách dùng thuốc / dạng bào chế, AllowAnonymous) +
  probe live 5 endpoint JWT.
- **Trang tĩnh giới thiệu** (`/gioi-thieu` = `Home/About`): DONE.
- **21 trang shell danh mục** (đủ trạng thái chặn, form đúng trường gốc `.NET`,
  submit hiện trạng thái chặn thật — không nút giả, không số liệu giả).
- **BFF probe/dữ liệu thật**: `GET /api/connection-status` (5 endpoint JWT),
  `GET /api/menu`, `GET /api/visit-num`, `GET /api/applications`,
  `GET /api/drug-usage`, `GET /api/drug-formulations` (dữ liệu thật qua API;
  lỗi upstream trả 502 thật). `GET /api/clients-data` (503 BLOCKED-NO-API,
  caller UI = 0) đã gỡ ở dot-1999 — action .NET tương ứng vẫn BLOCKED-NO-API,
  xem `ROUTE-INVENTORY.md` #13.

## Trạng thái chặn (xem `ROUTE-INVENTORY.md`)

- **BLOCKED-JWT** (2 action Web + 23 endpoint BaseAPI): menu theo vai trò, tổ chức,
  khoa, người dùng, nhận phiên SSO (`Login/UALogin` — Base Web CÓ action này,
  cần `GetUserInfo` + JWT). Mở khóa: user quyết credential app nội bộ + chạy lại
  AuthCenter 8015/8016. BFF không tự mint JWT, không đoán credential.
- **BLOCKED-NO-API** (67 action Web): toàn bộ dữ liệu danh mục đọc repository /
  domain service trực tiếp trong Base Web 5238 (từ điển, cơ sở, ứng dụng, cấu hình,
  thuốc, phục hồi, chẩn đoán, lượt khám, dữ liệu client). Mở khóa: thêm endpoint
  hoặc giữ trang ở bản .NET.
- **HARD-BAN** (2): `Login/GetAuthCode` (captcha tắt, trả 404);
  `Home/GetNewFieldUniqueValue` (**ghi vào live Sett DB — không bao giờ gọi như probe**).

## Số liệu đối chiếu (sửa plan §2)

Plan ghi Base HOSP + Base Web “chung 72 controllers / 184 views” — đếm thật:
**Base Web: 21 file controller (20 concrete + ControllerBase), 51 view `.cshtml`,
131 action routable** (82 tường minh gồm 6 override Index/Form + 4 kế thừa
LoginBaseController + 45 kế thừa Index/Form/Details còn lại; cách đếm cũ
80 + 51 cho cùng tổng 131 nhưng khác thành phần, ma trận dot-3343 là chuẩn).
Menu tĩnh đo thật: **3 nhóm** (không phải 6 như ghi nhớ cũ) — Quản trị hệ thống,
Tổ chức, Dữ liệu cơ bản. Base HOSP là project riêng (52 controller / 131 view),
không thuộc phạm vi này.

## Chạy

```bash
cp apps/web-base-web/.env.local.example apps/web-base-web/.env.local  # sửa BFF_SESSION_SECRET
pnpm --filter @his-next/web-base-web dev     # 127.0.0.1:3538
pnpm --filter @his-next/web-base-web test    # vitest (163 file unit tại dot-3354, xem ma trận)
pnpm --filter @his-next/web-base-web test:e2e  # cần BASEWEB_E2E_PASSWORD (đọc từ README vận hành .NET lúc chạy, KHÔNG ghi vào file)
```

E2E **không test sai mật khẩu** (đã có 2 lần sai tích lũy ở P1 — lần thứ 3 khóa tài khoản demo 000000).

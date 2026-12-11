# web-herp — Portal Herp Next.js (đợt 3, PHẠM VI HẠN CHẾ)

Portal Next.js cho website .NET `Newtouch.Herp.Web` (port .NET 5236 — đang SHED)
+ `Newtouch.Herp.API` (port 5336 — đang SHED). Chạy ở **http://127.0.0.1:3536**.

Route inventory đầy đủ (35 controllers, 116 views, 333 action — đếm thật, plan §2
ghi 115 views là sai):
[`ROUTE-INVENTORY.md`](./ROUTE-INVENTORY.md).

## Phạm vi đợt 3 (phạm vi hạn chế vì blocker JWT BaseAPI)

- Đăng nhập thật qua BFF (`POST /api/auth/login` → BaseAPI CheckPwd, `AppId=Herp`).
- Dashboard + 36 trang shell theo luồng kho chuẩn (Epic Supply Chain / Oracle SCM):
  mua hàng → nhập kho → xuất kho → tồn kho → kiểm kê → điều chuyển → báo cáo.
- Mọi trang shell hiển thị trạng thái chặn thật (BLOCKED-JWT / BLOCKED-NO-API /
  HARD-BAN), form lọc đúng trường gốc, submit hiện chặn — không nút giả, không
  số liệu giả, không trang trống.
- Ảnh chụp giao diện (desktop 1440x900 + mobile 390x844): [`shots/dot-3/`](./shots/dot-3/).

## BFF

| Route BFF | Nguồn .NET | Trạng thái |
|---|---|---|
| `POST /api/auth/login` | `POST {BASE_API_URL}/api/login/CheckPwd` (`AppId=Herp`, password MD5 ở server) | Session BFF httpOnly sliding 30 phút; sai mật khẩu trả đúng 40004 “Mật khẩu không đúng, vui lòng nhập lại” (đã verify ở Phase 0/P1 qua cùng BaseAPI; AppId `Herp` verify ở E2E vòng này) |
| `POST /api/auth/logout`, `GET /api/auth/session` | Session BFF local | DONE |
| `GET /api/connection-status` | Probe live OrgList / GetsysDepartList / GetSysUserPage / GetMenuList | 200 khi đã login; 4/4 blocked 401 thật |
| `GET /api/drug-usage`, `/api/drug-formulations` | `GetMediUsageList`, `GetDrugFormulationUsageList` (AllowAnonymous) | Cách dùng thuốc thật trên dashboard (dữ liệu tham chiếu — Herp không có luồng nghiệp vụ nào dùng tới, ghi rõ nhãn) |
| `GET /api/herp/stock` | `StorageController.WarehouseStorageQuery` (Herp Web 5236) | Trả 503 BLOCKED-NO-API (không danh sách giả); không cookie → 401 |

## Chạy

```sh
cp .env.local.example .env.local   # BASE_API_URL=http://127.0.0.1:7001, BASE_API_APP_ID=Herp
pnpm --filter @his-next/web-herp dev     # http://127.0.0.1:3536
pnpm --filter @his-next/web-herp test    # unit (vitest)
pnpm --filter @his-next/web-herp test:e2e  # E2E (Playwright Firefox; cần HERP_E2E_PASSWORD)
```

Không cần Herp Web 5236 / Herp.API 5336 chạy (đang shed — xem blocker).

## Blocker (chờ user quyết — không tự mở)

- **BLOCKED-JWT** — dữ liệu phân quyền (menu/tổ chức/khoa/người dùng) cần JWT
  BaseAPI; JWT do AuthCenter cấp (8015/8016 đang dừng), cần credential app nội
  bộ — quyết “internal-client credential source” chờ từ 2026-10-27. BFF không
  tự mint JWT, không đoán credential.
- **BLOCKED-NO-API** — dữ liệu kho ở DB `NewtouchHIS_herp` nội bộ, chỉ Herp Web
  5236 đọc trực tiếp qua domain service được; Herp.API 5336 không có endpoint
  nghiệp vụ kho nào (chỉ Auth GetToken/GetTokenbyProxy + Default scaffold).
- **HARD-BAN** — báo cáo SSRS (13 .rdl, không bản .NET Core), trang Test stub,
  hook kiểm thử upload.
- **K27-D1** — giá trị kho tiếng Trung trong Base DB (`wz_crkfs`): data decision,
  không tự dịch bừa. **K38-D2** — view Notice là orphan (private method).

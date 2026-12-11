# mobile — App Mobile Expo duy nhất cho OpenHIS (skeleton, PHẠM VI KHÔNG BỊ CHẶN)

App Expo (React Native + TypeScript strict + Gluestack UI v2 + NativeWind +
Expo Router), 1 app với module theo nghiệp vụ/portal. Dùng chung
`@his-next/shared-types`, `@his-next/api-client`, `@his-next/design-tokens`,
`@his-next/i18n`, `@his-next/ui-mobile` với Web.

> **Trạng thái vòng này (2026-12-11):** skeleton + màn tra cứu thuốc thật +
> màn trạng thái probe thật + shell 9 mô-đun. **Dep CHƯA cài** (bị chặn bởi lệnh
> LOCKFILE — chờ commit scaffold Sett, xem § "Chạy" + § "Blocker") nên
> typecheck/lint/test/dev/EAS build **chưa chạy được**. Không nút giả, không
> trang trống, không mock dữ liệu production.

## Chạy

```bash
# 1. CHỈ chạy khi đã thấy commit scaffold Sett trong git log (grep log "web-sett"):
#    kiểm tra git status — nếu pnpm-lock.yaml đang modified chưa commit thì chờ.
#    Sau đó:
pnpm install                                    # cài 1 lần cho cả monorepo
cp apps/mobile/.env.example apps/mobile/.env.local   # đã có sẵn giá trị mặc định
pnpm --filter @his-next/mobile dev              # Expo Go (quét QR) — localhost
pnpm --filter @his-next/mobile dev:web          # web preview (Metro)
pnpm --filter @his-next/mobile android          # cần dev build / Android SDK
pnpm --filter @his-next/mobile ios              # cần macOS + Xcode
```

Yêu cầu backend .NET đang chạy: BaseAPI `http://127.0.0.1:7001`, SSO
`http://127.0.0.1:5208`. **Trên máy thật**, `127.0.0.1` là chính điện thoại —
đặt `EXPO_PUBLIC_BASE_API_URL` sang IP LAN của máy chạy BaseAPI
(vd `http://192.168.1.10:7001`).

## Màn hình — DONE / SHELL / BLOCKED

| Màn hình | Route | Trạng thái | Ghi chú |
|---|---|---|---|
| Gate / splash | `/` | **DONE** (code) | Đọc SecureStore → tabs hoặc login. Chưa chạy nên chưa chụp. |
| Đăng nhập | `/(auth)/login` | **DONE** (code) | Form Username/Password → CheckPwd (AllowAnonymous, MD5 ở client). Chưa login thật từ app (cần 1 lần đúng mật khẩu sau khi chạy được). |
| Trang chủ | `/(tabs)` | **DONE** (code) | Danh tính + số liệu tham chiếu thuốc thật + lưới 9 mô-đun + banner BLOCKED-JWT. |
| Tra cứu thuốc | `/(tabs)/thuoc` | **DONE** (code + endpoint verify) | `GetMediUsageList` + `GetDrugFormulationUsageList` — dữ liệu thật, không cần JWT. Endpoint đã verify live bằng curl 2026-12-11 22:50 ICT (200, `Sắc trước`, `Cho vào sau`...). |
| Trạng thái kết nối | `/(tabs)/trang-thai` | **DONE** (code) | Probe live 6 endpoint: 2 AllowAnonymous phải "Hoạt động", 4 JWT-gated "Bị chặn (cần JWT)". |
| Tài khoản | `/(tabs)/tai-khoan` | **DONE** (code) | Danh tính, token = chưa có, cấu hình kết nối, logout xóa SecureStore. |
| Mô-đun CIS/PDS/Herp/EMR/MRMS/OR/MRQC/Sett/Base | `/modules/[module]` | **SHELL** | Mô tả thật + chức năng dự kiến + banner chặn (lý do + cách mở khóa). Không mock dữ liệu. |
| 404 | `+not-found` | **DONE** (code) | Trang không tìm thấy. |

"DONE (code)" = code đã viết đủ trạng thái loading/empty/error/success, chưa
chạy được app để verify bằng tay (dep chưa cài) — **không báo DONE live**.

## Làm được thật (đã verify)

- `GetMediUsageList` (AllowAnonymous): verify live bằng curl từ VM
  2026-12-11 22:50 ICT → 200, `code 10000`, dữ liệu thật.
  **Lưu ý:** lúc 23:13 ICT cùng ngày, cả `GetMediUsageList` lẫn
  `GetDrugFormulationUsageList` đều trả `busData.code 20000` "Không kết nối
  được cơ sở dữ liệu" (BaseAPI → SQL Server chập chờn, hạ tầng — không phải
  lỗi code app; app hiển thị đúng ErrorState + nút thử lại qua ApiError).
  Vòng sau probe lại khi chạy app để xác nhận đã hết chập chờn.
- Logic thuần đã verify bằng `tsc` repo + `node` (không cần dep Expo):
  `md5.ts` 7/7 vector RFC 1321 + `md5('mật khẩu')` khớp `md5sum` hệ thống;
  registry 9 mô-đun đúng port .NET; session lưu/đọc/xóa qua storage giả.
- SSO .NET 5208 đang chạy (200); BaseAPI 7001 đang chạy.

## Blocker

1. **BLOCKED-JWT (chính):** mọi dữ liệu có phân quyền + nghiệp vụ 9 mô-đun cần
   JWT BaseAPI / token AuthCenter. Cần user quyết credential app nội bộ +
   chạy lại AuthCenter (8015/8016) + quyết auth mobile/F-API-01 (plan §7-Q4,
   `GetTokenFromApi` thiếu Password). App **không** tự mint JWT, không đoán
   credential, không nhúng client secret, không gọi trực tiếp DB.
2. **BLOCKED-NO-API:** dữ liệu PDS/Herp/MRMS/OR nằm ở DB nội bộ, chỉ web .NET
   đang shed đọc được, API riêng không có endpoint.
3. **Dep chưa cài (vòng này):** `pnpm install` bị chặn theo lệnh LOCKFILE vì
   agent Sett đang làm song song và cũng chạm `pnpm-lock.yaml` — git log hiện
   **chưa có commit nào chứa "web-sett"**. Khi cài phải re-validate YAML parse
   + đối chiếu toàn bộ importer với package.json.
4. **Chưa EAS build** trong đợt này (theo nhiệm vụ). Cần quyết §7-Q3 (Android
   hay cả iOS, EAS Cloud hay tự build, tài khoản Expo + signing).

## Auth mobile (tóm tắt — chi tiết: `docs/auth.md`)

Login → CheckPwd xác minh danh tính → lưu danh tính vào SecureStore
(`his-next.session.v1`) → logout xóa sạch. **CheckPwd không cấp token** nên
`token` trong session hiện luôn `null` — mọi API cần JWT vẫn BLOCKED cho tới
khi AuthCenter mở khóa. Không test sai mật khẩu (đã tích lũy 2 lần — lần thứ 3
khóa tài khoản demo 000000).

## Tài liệu (plan §9)

- `docs/architecture.md` — kiến trúc, cấu trúc, state, routing, quyết định đã chốt
- `docs/gluestack-setup.md` — phiên bản dep (pin từ npm registry 2026-12-11) + setup
- `docs/theme.md` — theme/tokens đồng bộ Web
- `docs/api.md` — API integration (endpoint dùng được / bị chặn)
- `docs/auth.md` — auth + phần token BLOCKED
- `docs/testing.md` — Jest + RNTL, test đã viết, phần đã verify trước
- `docs/limitations.md` — known limitations

## Verify (sau khi cài dep)

```bash
pnpm --filter @his-next/mobile typecheck
pnpm --filter @his-next/mobile lint
pnpm --filter @his-next/mobile test        # jest (unit + RNTL)
pnpm --filter @his-next/mobile dev:web     # web preview → chụp màn hình
```

## Chụp màn hình

**Chưa chụp được** — app chưa chạy được (dep chưa cài), không có Expo Go/web
preview để chụp. **Không chụp ảnh giả.** Vòng sau (sau khi cài dep + chạy
được) phải chụp đủ màn hình theo plan §10.5: desktop 1440x900 + mobile
390x844, không tràn ngang, lưu vào `apps/mobile/shots/<ten-vong>/` + commit
cùng vòng.

## Lưu ý

- Icon/splash trong `assets/` là placeholder (chữ thập teal vẽ bằng script) —
  chưa phải logo Viet HIS chính thức; thay bằng logo đã duyệt khi có file.
- `AppId` mặc định `His.SSO` (đã verify live ở P2 cho CheckPwd). AppId riêng
  cho mobile chưa verify — cần 1 lần login thật sau khi chạy được.
- Không động `openhis-core`, LOOP-1000 (đang PAUSED), HO71, template EMR,
  vendor DDL, F-API-01 auth.

# Known Limitations — app Mobile (ghi rõ, không giấu)

## Blocker (cần user quyết — không tự mở)

1. **BLOCKED-MOBILE-TOKEN (chính):** dữ liệu có phân quyền gọi thẳng từ app vẫn
   401 vì app chưa có token riêng. JWT web đã mở qua BFF máy chủ (svc-nextjs +
   AuthCenter GetAppToken, AppId His.NextJS, từ 2026-12-13) nhưng secret không
   được nhúng vào client và BFF đòi cookie phiên SSO. Cần quyết auth
   mobile/F-API-01 (plan §7-Q4). App không tự mint JWT, không nhúng secret.
   Phần đọc được đã nối: CheckPwd, thuốc AllowAnonymous, Sett.API tokenless.
2. **BLOCKED-NO-API:** dữ liệu PDS/Herp/MRMS/OR nằm ở DB nội bộ, chỉ web .NET
   đang shed đọc được, API riêng không có endpoint — cần chạy lại web/API .NET
   (quyết RAM/shed) hoặc thêm endpoint.
3. **HARD-BAN:** 8 template EMR (giữ nguyên, không migrate); DCSoft Writer
   (ActiveX Windows-only); xuất CSV MRMS ghi file xuống đĩa server.

## Chưa xong trong vòng này (đã ghi rõ, không giả vờ xong)

- **Dep chưa cài:** `pnpm install` bị chặn theo lệnh LOCKFILE (chờ commit scaffold
  Sett — agent Sett đang làm song song, cũng chạm `pnpm-lock.yaml`). Vì vậy
  `typecheck` / `lint` / `test` (Jest) / `dev` / EAS build **chưa chạy được**.
  Phiên bản dep đã pin từ npm registry ngày 2026-12-11 (xem docs/gluestack-setup.md).
- **Chưa login thật từ app:** cần 1 lần login đúng mật khẩu sau khi chạy được
  (cấm test sai mật khẩu — đã tích lũy 2 lần). AppId mobile mặc định `His.SSO`
  chưa verify cho luồng mobile.
- **Chưa chụp màn hình:** app chưa chạy được (chưa cài dep) nên không có ảnh
  Expo Go/web preview. **Không chụp ảnh giả.** Vòng sau phải chụp đủ màn hình
  (theo plan §10.5: desktop 1440x900 + mobile 390x844, không tràn ngang).
- **Chưa EAS build:** không build trong đợt này (theo nhiệm vụ). Cần quyết
  §7-Q3 (Android hay cả iOS, EAS Cloud hay tự build, tài khoản Expo + signing).
- **Theme Gluestack tuỳ biến chưa xong:** vòng này dùng theme mặc định
  `@gluestack-ui/config` + token lẻ từng chỗ; cần tạo theme từ `gluestackTokens`
  (design-tokens) sau khi cài dep + verify bằng chụp màn hình.
- **Icon/splash placeholder:** chữ thập teal vẽ bằng script (chưa phải logo
  Viet HIS chính thức). Cần thay bằng logo đã duyệt khi có file.
- **Offline chưa làm:** chỉ có trạng thái lỗi mạng qua probe/fetch (chưa có
  NetInfo, chưa có pending-sync). Offline chỉ làm cho module nào nghiệp vụ yêu
  cầu (plan §3.3) — ghi rõ khi làm.
- **Biometric / push / camera quét mã / deep link:** chưa làm (cần quyết + vòng
  sau theo từng mô-đun PDS/Herp).
- **i18n:** dùng trực tiếp dict `vi` của `@his-next/i18n`; chưa tích hợp
  `i18next` (để vòng sau khi cần đổi ngôn ngữ runtime).

## Vận hành

- VM reboot ~2h/lần + RAM hạn chế: build/chạy từng app một, không build song song.
- BaseAPI HTTP nội bộ (không TLS): chỉ dùng trong mạng bệnh viện/VPN; production
  cần TLS + reverse proxy.
- Log không chứa secret/token (api-client đã redact; MD5 password không log).

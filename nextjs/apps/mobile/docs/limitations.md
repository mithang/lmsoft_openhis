# Known Limitations — app Mobile (ghi rõ, không giấu)

## Blocker (cần user quyết — không tự mở)

1. **BLOCKED-MOBILE-TOKEN (chính):** dữ liệu có phân quyền gọi thẳng từ app vẫn
   401 vì app chưa có token riêng. JWT web đã mở qua BFF máy chủ (svc-nextjs +
   AuthCenter GetAppToken, AppId His.NextJS, từ 2026-12-13) nhưng secret không
   được nhúng vào client và BFF đòi cookie phiên SSO. Cần quyết auth
   mobile/F-API-01 (plan §7-Q4). App không tự mint JWT, không nhúng secret.
   Phần đọc được đã nối: CheckPwd, thuốc AllowAnonymous, Sett.API tokenless.
2. **API parity đã có (dot-181 rà lại):** PDS/Herp/MRMS/OR API riêng đã có
   endpoint parity và đang chạy (dot-146/150-153); chặn còn lại của 9 mô-đun
   là BLOCKED-MOBILE-TOKEN ở mục 1, không còn BLOCKED-NO-API.
3. **HARD-BAN:** 8 template EMR (giữ nguyên, không migrate); DCSoft Writer
   (ActiveX Windows-only); xuất CSV MRMS ghi file xuống đĩa server.

## Chưa xong trong vòng này (đã ghi rõ, không giả vờ xong)

- **Dep đã cài, test/build chạy được (dot-181):** Jest + typecheck + expo export
  chạy trong workspace; kết quả từng vòng ghi ở report dot-*. EAS build vẫn
  chưa làm (cần quyết §7-Q3).
- **Chưa login thật từ app:** cần 1 lần login đúng mật khẩu sau khi chạy được
  (cấm test sai mật khẩu — đã tích lũy 2 lần). AppId mobile mặc định `His.SSO`
  chưa verify cho luồng mobile.
- **Ảnh màn hình:** đã có ảnh các vòng dot-* trong `shots/` + hidden_files;
  vòng rà soát chụp lại màn hình chính khi chạy được web preview.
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

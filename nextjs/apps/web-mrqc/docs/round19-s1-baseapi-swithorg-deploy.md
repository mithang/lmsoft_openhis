# Vòng 19 S1 — Deploy BaseAPI chứa endpoint SwithOrg (cổng 7001)

Ngày: 2027-01-01 (Asia/Saigon). Nền: `283bb1b24` (merge vòng 18).
Endpoint vòng 18 xây: `POST /api/login/SwithOrg`
(`Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/LoginController.cs`,
`SwithOrgAsync(Request<SwithOrgBO>)`, cần JWT, không AllowAnonymous).

## Trước deploy

- BaseAPI đang chạy: PID 2317, `127.0.0.1:7001`, Release
  `bin/Release/net8.0/HIS.BaseAPI.dll` trong
  `~/workspace/openhis-core/Newtouch.HIS.SSO/HIS.BaseAPI`,
  sha256 `4d022c202a848917…`, `strings` không có `SwithOrg`.
- Probe không ghi, không token:
  `POST /api/login/SwithOrg {"Data":{}}` → **404 Not Found**.
  Đối chứng `POST /api/login/BuildLoginStatusOpr {"Data":null}` →
  HTTP 200, body `{"HttpStatus":401,"Message":"Xác thực token thất bại:",…}`.
- RAM trước: total 7997 MB, used 6232 MB, available 1765 MB.

## Publish + deploy an toàn (skill openhis_safe_publish)

- Publish từ worktree riêng `~/workspace/wt-mrqc-r19-s1`:
  `dotnet publish HIS.BaseAPI.csproj -c Release -o /tmp/baseapi-r19-publish -m:1`
  → thành công (chỉ warning CS1591), DLL mới chứa `SwithOrg`.
- So hash publish vs thư mục chạy: 118 file giống, 15 file khác
  (gồm `appsettings.json` — giữ nguyên config đang chạy, không ghi đè;
  tập khóa cấu hình hai bản giống nhau).
- Sao lưu 14 file overlay vào `/tmp/baseapi-r19-backup`, kill đúng
  PID 2317, chờ tiến trình thoát + cổng 7001 đóng (connect rc 111),
  mới copy 14 file cùng một bản build HEAD (HIS.BaseAPI,
  HIS.SSO.Domain/DomainService, NewtouchHIS.Base.Domain/
  DomainService/Repository, NewtouchHIS.Lib.Base + pdb/xml).
- Hash sau copy khớp publish từng file; `HIS.BaseAPI.dll` sha256
  `4b827847fa79e2e806f3eae33113d0c421b77349fbb7879ce1fbb753f3356ae5`
  ở cả hai nơi.
- Khởi động lại đúng cwd/lệnh/cổng 7001, giữ nguyên toàn bộ biến
  môi trường của tiến trình cũ (đọc từ `/proc/2317/environ` trước
  khi kill, không in giá trị secret). PID mới **46483**, cổng lên
  sau ~5,5 giây, log `/tmp/baseapi-r19.log`:
  `Now listening on: http://127.0.0.1:7001`.

## Sau deploy (probe không ghi, không login)

- `POST /api/login/SwithOrg {"Data":{}}` không token → HTTP 200,
  body `{"HttpStatus":401,"Message":"Xác thực token thất bại:","BusData":null,"TimeOut":0}`
  — cùng mẫu endpoint cần JWT `BuildLoginStatusOpr`, không còn 404.
- `POST /api/login/SwithOrg` với mã giả `ZZFAKE-none`, không token →
  cùng envelope 401 (bị chặn ở xác thực, không chạm dữ liệu).
- `GET /api/login/SwithOrg` → 405 (route tồn tại, chỉ POST).
- `GET /swagger/v1/swagger.json` → 200, có liệt kê `SwithOrg`.
- RAM sau: used 6534 MB, available 1463 MB (tổng 7997 MB);
  RSS BaseAPI PID 46483 khoảng 264 MB sau khi ổn định.
  Chênh lệch RAM toàn máy còn do các tiến trình khác chạy song song.

## Lưu ý phạm vi

- Chỉ deploy BaseAPI (cổng 7001). Các dịch vụ khác (SSO, MRQC.API,
  AuthenticationCenter, WebAPI.Manage) chạy bản sao DLL riêng trong
  thư mục bin của chúng và không bị đụng trong vòng này; muốn đồng
  bộ `NewtouchHIS.Lib.Base` mới cho chúng cần deploy riêng từng dịch vụ.
- Chưa probe có JWT thật (không login trong nhiệm vụ này): hành vi
  chuyển cơ sở thành công/từ chối theo staff cơ sở đích cần web-checker
  đăng nhập hợp lệ kiểm chứng tiếp.
- Guard source: `tests/unit/mrqc-r19-s1-baseapi-swithorg-deploy.test.ts`.

# API Integration — app Mobile gọi BaseAPI .NET

## Đường gọi

Mobile **gọi thẳng BaseAPI** (`EXPO_PUBLIC_BASE_API_URL`, mặc định
`http://127.0.0.1:7001`) qua `@his-next/api-client` — cùng envelope, cùng error
mapping, cùng Zod schema (`@his-next/shared-types`) với Web. Mobile không có
BFF (không có server Next.js đi kèm).

- Request: `{ AppId, Timestamp (ISO 8601), Data }`, body camelCase.
- Response: `{ httpStatus, message, busData: { code, msg, data }, timeOut }`;
  `code != 10000` → `ApiError` (thông điệp .NET thật, vd 40004).
- `ApiClient`: timeout 15s, retry tối đa 1 lần chỉ cho lỗi mạng/timeout/5xx,
  không retry lỗi nghiệp vụ/4xx; log đã redact (không lộ secret).

## Endpoint dùng được (AllowAnonymous — đã verify live)

| Endpoint | Dùng ở đâu | Verify |
|---|---|---|
| `POST api/login/CheckPwd` | `(auth)/login` → `checkPwd()` | Web P1/P2 live 200, `userId b245a633-...`; sai mật khẩu 40004. Mobile: **chưa verify** (cần 1 login thật sau khi cài dep). |
| `POST api/system/GetMediUsageList` | Tab Tra cứu thuốc + Home | **Verify live 2026-12-11 22:50 ICT** từ VM bằng curl: 200, `code 10000`, dữ liệu thật (`Sắc trước`, `Cho vào sau`, `Gói sắc`...). **Lưu ý:** lúc 23:13 ICT cùng ngày endpoint này (và cả `GetDrugFormulationUsageList`) trả `busData.code 20000` "Không kết nối được cơ sở dữ liệu" — BaseAPI → SQL Server chập chờn, hạ tầng, không phải lỗi app; app hiển thị ErrorState + thử lại. |
| `POST api/system/GetDrugFormulationUsageList` | Tab Tra cứu thuốc + Home | Verify live ở Web (Phase 0/P1). Mobile: cùng đường gọi, chưa chạy app để verify. **Lúc 23:13 ICT 2026-12-11 trả `code 20000` "Không kết nối được cơ sở dữ liệu"** (xem ghi chú ở dòng trên) — cần probe lại ở vòng sau. |

## Endpoint bị chặn (cần JWT — probe 401 thật ở màn Trạng thái)

`GetMenuList`, `OrgList`, `GetsysDepartList`, `GetSysUserPage`,
`BuildLoginStatusOpr`, `GetUserInfo` → 401 "Xác thực token thất bại" khi không
có Bearer. App chỉ probe để hiển thị trạng thái thật (`connection.ts`),
không bịa dữ liệu từ lỗi 401.

## Lưu ý mạng

- Trên máy thật, `127.0.0.1` là chính điện thoại — phải đặt
  `EXPO_PUBLIC_BASE_API_URL` sang IP LAN của máy chạy BaseAPI (vd
  `http://192.168.1.10:7001`).
- BaseAPI chạy HTTP nội bộ (không TLS) — chỉ dùng trong mạng bệnh viện/VPN;
  production phải có TLS + reverse proxy (xem `docs/limitations.md`).

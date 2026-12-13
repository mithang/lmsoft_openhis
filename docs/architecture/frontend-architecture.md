# Kiến trúc Frontend — OpenHIS Next.js + Expo (Phase 0)

Ngắn gọn: quyết định + lý do + ràng buộc. Plan đầy đủ: `PORTAL-NEXTJS-EXPO-PLAN.md`.

## 1. Quyết định đã chốt (Phase 0)

| Quyết định | Chọn | Lý do |
|---|---|---|
| Monorepo | Repo mới `openhis-next/`, tách khỏi `openhis-core` | .NET giữ nguyên, chạy song song; rollback = proxy về .NET cũ |
| Package manager | pnpm 9.15.4 workspace | Nhanh, tiết kiệm đĩa (VM yếu), workspace chuẩn |
| Node | 24.22.1 | Đã có sẵn trên VM |
| Web framework | Next.js 15.5.4 (App Router), React 19, TypeScript strict | RSC mặc định, BFF = Route Handlers, SSR dynamic cho dashboard nội bộ |
| CSS | Tailwind CSS 3.4 + token riêng | Token 1 nguồn cho cả Web/Mobile; Tailwind 4 chưa cần thiết |
| Mobile | Expo + Gluestack UI (P2) | 1 app, module theo portal; token dùng chung |
| BFF | Mỗi portal dùng Route Handlers gọi API .NET | Secret ở server, không lộ token/base URL ra browser; không nhân đôi business rule |
| Auth Web (GĐ1) | SSO .NET làm IdP; BFF session httpOnly, sliding 30 phút | Giữ nguyên SSO/Redis/token `OHIS:<guid>`; Phase 0 chứng minh bằng CheckPwd + BuildLoginStatusOpr + GetUserInfo |
| Proxy song song | **nginx** (xem `docs/operations/proxy-parallel.md`) | Quen thuộc với ops, config tường minh; Caddy tiện HTTPS tự động nhưng team chưa dùng |
| i18n | vi-VN duy nhất ở GĐ1, `Intl.*('vi-VN', Asia/Ho_Chi_Minh)` | Bài học `37.5` → `375` nếu sai culture; có unit test khóa lại |
| Test | Vitest (package) + Playwright E2E (P1+) | Quality gate: lint + typecheck + test + build pass mới merge |

## 2. Luồng dữ liệu (app mẫu)

```
Browser (127.0.0.1:3000)
  -> Next.js page (server) / Route Handler BFF
  -> @his-next/api-client (timeout 15s, retry 1x lỗi 5xx/mạng, X-Trace-Id, log redact)
  -> BaseAPI .NET (127.0.0.1:7001) — envelope Request<T> {AppId, Timestamp, Data}
  -> BusResult<T> {code 10000 = SUCCESS, msg, data}
```

## 3. Ràng buộc không được phá

- Backend .NET + DB + Redis + SSO giữ nguyên; không viết lại nghiệp vụ.
- Không bịa endpoint/schema; không mock dữ liệu production; không hardcode
  dữ liệu bệnh nhân/doanh nghiệp thật.
- Mọi màn hình đủ trạng thái loading/empty/error/success; không nút giả.
- Số/tiền/ngày: chỉ format qua `@his-next/i18n`.
- Log không chứa secret/token/password (api-client redact).
- Build từng app một (VM 1.5 CPU / ~6GB RAM, reboot ~2h/lần).
- Route protection ở server (middleware + server check), không chỉ ẩn nút.

## 4. Blocker đã verify live (Phase 0, 2026-12-11)

**JWT BaseAPI — BLOCKED, không phải lỗi code.** BaseAPI có global
`AuthorizeFilter`: mọi controller mặc định yêu cầu JWT Bearer, trừ
`[AllowAnonymous]` (CheckPwd, GetMediUsageList, GetDrugFormulationUsageList).
JWT do AuthCenter cấp (`GetAppToken`, port 8015/8016 — đang SHED) và cần app đã
đăng ký + key. Hệ quả: `BuildLoginStatusOpr`, `GetUserInfo`, `OrgList`,
`GetsysDepartList`, `GetSysUserPage`, `GetMenuList` đều 401 khi gọi không JWT.
Mở khóa = AuthCenter chạy lại + credential app nội bộ (quyết định
“internal-client credential source” chờ user từ 2026-10-27). BFF không tự mint
JWT (cần AppSecret), không đoán credential.

Wire format (verify live, khác comment trong code .NET): response bọc
`{httpStatus, message, busData:{code,msg,data}, timeOut}`; body camelCase;
`Timestamp` phải ISO 8601; `SysUserVEntity.zt` có thể null.

## 5. Rủi ro còn mở (plan §6)

- R3/K4-01: Lib.Base stale trên Sett/PDS/Herp/EMR/MRMS — BFF mẫu tránh bằng
  cách chỉ gọi BaseAPI 7001 (đã verify).
- R7: cookie SSO host-bound `127.0.0.1` — app mẫu chạy đúng host này.
- R2: auth mobile cần token endpoint — chờ user quyết (F-API-01); mobile P2.
- R5: tiền tệ vi-VN — Sett làm cuối (P6), test kỹ.

# Kiến trúc app Mobile Expo — Viet HIS Mobile

- **1 app duy nhất** (không phải 11 app), module theo nghiệp vụ/portal (plan §3.3).
- **Stack:** Expo SDK 58 + Expo Router (file-based routing) + TypeScript strict +
  Gluestack UI v2 + NativeWind + TanStack Query + Zod. **Không** dùng React Native
  Paper song song.
- **Backend:** .NET giữ nguyên — app gọi thẳng BaseAPI 7001 qua
  `@his-next/api-client` (không có BFF như Web; mobile không có server đi kèm).
- **Dùng chung với Web:** `@his-next/shared-types` (type + Zod schema sinh từ DTO
  .NET), `@his-next/api-client`, `@his-next/design-tokens`, `@his-next/i18n`,
  `@his-next/ui-mobile` (Gluestack wrappers, cùng tên/quy ước với `ui-web`).

## Cấu trúc

```
apps/mobile/
  app/                    # Expo Router (file-based)
    _layout.tsx           # GluestackUIProvider + QueryClient + AuthProvider + Stack
    index.tsx             # Gate: đọc SecureStore → /(tabs) hoặc /(auth)/login
    (auth)/login.tsx      # Form Username/Password → CheckPwd (AllowAnonymous)
    (tabs)/              # 4 tab: Trang chủ | Tra cứu thuốc | Trạng thái | Tài khoản
      index.tsx           # Home: danh tính + dữ liệu tham chiếu thật + lưới 9 mô-đun
      thuoc.tsx           # DONE: tra cứu cách dùng thuốc + dạng bào chế (thật)
      trang-thai.tsx      # DONE: probe live 6 endpoint (2 ok + 4 BLOCKED-MOBILE-TOKEN)
      tai-khoan.tsx       # Danh tính, trạng thái token, logout
    modules/[module].tsx  # Route động: màn SHELL 1 trong 9 mô-đun
    +not-found.tsx
  src/
    lib/                  # Thuần TS, test được không cần native
      md5.ts              # MD5 RFC 1321 thuần (CheckPwd yêu cầu Password = MD5 hex)
      env.ts              # EXPO_PUBLIC_* (không secret)
      base-api.ts         # ApiClient + CheckPwd/GetMediUsageList/GetDrugFormulationUsageList
                          #   + probe JWT-gated (chỉ để ghi 401 thật)
      session.ts          # SecureStore: danh tính đã xác minh (token luôn null)
      connection.ts       # probeConnection() — trạng thái thật từng endpoint
      blocked.ts          # BLOCKED-MOBILE-TOKEN / BLOCKED-NO-API / HARD-BAN + cách mở khóa
      modules.ts          # Registry 9 mô-đun (SHELL)
      auth.tsx            # AuthProvider (React context)
    features/{cis,pds,herp,emr,mrms,or,mrqc,sett,base}/module.ts
                          # Meta từng mô-đun (tên, port, tóm tắt, unlock, actions)
    components/           # BlockedBanner, StatusCard, ScreenStates
  docs/                   # Tài liệu theo plan §9 (thư mục này)
  assets/                 # Icon/splash placeholder (chữ thập teal — chưa phải logo
                          #   Viet HIS chính thức, xem README)
```

## State

- **Session:** React context (`AuthProvider`) + SecureStore — đủ cho skeleton.
  Zustand để dành khi state nghiệp vụ phức tạp hơn (khi đó thêm dep + store riêng,
  không trộn vào context).
- **Server state:** TanStack Query (`staleTime` 5 phút cho dữ liệu tham chiếu thuốc).
- **Không state giả:** màn nào chưa có dữ liệu thật thì hiển thị banner chặn
  (lý do + cách mở khóa), không tạo state demo.

## Routing

- Expo Router, `typedRoutes` bật. Route động duy nhất: `/modules/[module]`
  (id phải có trong registry 9 mô-đun, nếu không → EmptyState "không tìm thấy").
- Deep link scheme: `viethis://`.

## Quyết định đã chốt (vòng này)

1. **Mobile gọi thẳng BaseAPI, không qua BFF** — mobile không có server Next.js
   đi kèm; `api-client` vốn là fetch client thuần nên dùng được trực tiếp.
   Hệ quả: chỉ endpoint AllowAnonymous dùng được; JWT-gated → 401 thật.
2. **Session = "danh tính đã xác minh, chưa có token"** — CheckPwd không cấp token;
   token chỉ có khi AuthCenter mở khóa. `token: null` được ghi rõ trong code,
   không tự sinh token giả.
3. **MD5 triển khai thuần bằng tay** — `expo-crypto` không có MD5, không có
   `node:crypto` trên mobile. Chỉ dùng để hash mật khẩu cho CheckPwd.
4. **AppId mặc định `His.SSO`** — đã verify live ở P2 (CheckPwd AppId=His.SSO
   trả 10000). AppId riêng cho mobile chưa verify — cần 1 lần login thật sau
   khi cài dep (xem docs/auth.md). Đổi bằng `EXPO_PUBLIC_BASE_API_APP_ID`.
5. **Không dùng Zustand / NetInfo ở skeleton** — context + probe fetch đủ;
   thêm sau khi có nhu cầu thật (tránh dep chưa verify).

# Testing — app Mobile

## Công cụ

- **Jest + React Native Testing Library (RNTL):** `jest-expo` preset,
  `@testing-library/react-native ^14.1.1`. `jest.setup.js` mock
  `expo-secure-store` bằng Map trong RAM (test không chạm SecureStore thật).
- **Typecheck:** `tsc --noEmit` (strict). **Lint:** `eslint app src`.

## Test đã viết (chưa chạy được — dep chưa cài, xem README § blocker)

| File | Nội dung | Chạy được khi nào |
|---|---|---|
| `src/lib/__tests__/md5.test.ts` | Vector RFC 1321 (7 vector) + UTF-8 có dấu khớp `md5sum` hệ thống (`mật khẩu` → `8b7c6c38...`) | Jest (sau `pnpm install`) — **đã verify trước bằng tsc + node**, xem dưới |
| `src/lib/__tests__/blocked.test.ts` | Mọi mục chặn có đủ kind/endpoint/unlock; mục token mobile ghi rõ F-API-01 | Jest |
| `src/lib/__tests__/modules.test.ts` | Đủ 9 mô-đun, id duy nhất, đúng port .NET, đều SHELL + có unlock | Jest |
| `src/lib/__tests__/session.test.ts` | Lưu/đọc/xóa session qua storage giả; token luôn null; JSON hỏng → null; không lưu mật khẩu | Jest |
| `src/components/__tests__/BlockedBanner.test.tsx` | RNTL: banner hiển thị đủ nhãn + tiêu đề + endpoint + cách mở khóa | Jest + RNTL |

## Đã verify trước (không cần dep Expo)

Vì `pnpm install` bị chặn (chờ commit scaffold Sett — lockfile đang có agent
khác chạm), vòng này đã kiểm chứng logic thuần bằng `tsc` của repo + `node`:

- `md5.ts` compile sạch + 7/7 vector RFC 1321 đúng + `md5('mật khẩu')` khớp
  `md5sum` hệ thống (`8b7c6c38e83316a8c738441782229fc4`).
- `blocked.ts` + `modules.ts` compile sạch + registry 9 mô-đun đúng port.
- `session.ts` compile sạch với SecureStore stub (logic lưu/đọc/xóa qua
  `SessionStorage` inject được).
- `connection.ts` / `base-api.ts` / `auth.tsx` chưa typecheck được (cần
  `@his-next/api-client` dist + Expo types — chờ install).

## Chưa làm (vòng sau)

- Chạy `pnpm --filter @his-next/mobile test` (Jest + RNTL) — cần install.
- Chạy `typecheck` + `lint` đầy đủ — cần install.
- E2E Maestro/Detox cho luồng login → tra cứu thuốc — chưa setup (cần app chạy
  được + quyết định E2E mobile; plan §3.3).
- Chụp màn hình Expo Go / web preview — chưa chụp được (app chưa chạy; xem README).

## Lệnh

```bash
pnpm --filter @his-next/mobile test        # jest (sau khi install)
pnpm --filter @his-next/mobile typecheck
pnpm --filter @his-next/mobile lint
```

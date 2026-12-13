# Gluestack UI + NativeWind — setup

## Phiên bản (pin từ npm registry ngày 2026-12-11, CHƯA cài — xem README § blocker)

| Package | Phiên bản | Ghi chú |
|---|---|---|
| `expo` | `~58.0.0` (latest 58.1.2) | SDK 58 |
| `expo-router` | `~58.0.0` (58.0.35) | File-based routing, `typedRoutes` |
| `react-native` | `~0.89.0` | Kèm SDK 58 |
| `react` / `react-dom` | `19.3.1` | Đồng bộ Web (Next 15 + React 19) |
| `@gluestack-ui/themed` | `^1.1.73` | Gluestack UI v2 |
| `@gluestack-ui/config` | `^1.1.73` | Theme mặc định v2 |
| `nativewind` | `^4.2.7` | + `tailwindcss ^3.4.17` |
| `expo-secure-store` | `~58.0.0` | Token/session — KHÔNG AsyncStorage |
| `@tanstack/react-query` | `^5.108.7` | Server state |
| `jest-expo` + `@testing-library/react-native` | `~58.0.0` / `^14.1.1` | Jest + RNTL |

## Setup (đã code sẵn, chưa chạy — cần `pnpm install` sau khi lockfile Sett xong)

1. `babel.config.js` — `babel-preset-expo` (`jsxImportSource: 'nativewind'`) +
   plugin `react-native-reanimated/plugin`. KHÔNG dùng `nativewind/babel`
   (đó là preset factory của css-interop, không phải plugin — dùng sai thì
   Babel báo ".plugins is not a valid Plugin property", jest fail hết).
2. `metro.config.js` — `withNativeWind(config, { input: './global.css' })`.
3. `tailwind.config.js` — content `app/` + `src/`, preset NativeWind, màu `brand`
   teal đồng bộ `design-tokens`.
4. `global.css` — `@tailwind base/components/utilities` (import ở `app/_layout.tsx`).
5. `app/_layout.tsx` — `<GluestackUIProvider config={config}>` (config mặc định
   `@gluestack-ui/config`; theme tuỳ biến theo token ở `docs/theme.md`).

## Quy ước component

- Component dùng chung ở `packages/ui-mobile/` (Gluestack wrappers):
  `AppButton`, `AppCard`, `AppAlert`, `AppStates` (Loading/Empty/Error),
  `AppTextInput` — cùng tên/quy ước với `packages/ui-web/`.
- Component riêng của app ở `apps/mobile/src/components/`:
  `BlockedBanner` (alert chặn cố định, không toast), `StatusCard`, `ScreenStates`.
- Touch target tối thiểu 44px; trạng thái lâm sàng luôn kèm text, không chỉ màu.
- **Không dùng React Native Paper** — Gluestack là UI duy nhất.
- Icon: `@expo/vector-icons` (Ionicons) cho tab bar.

## Kiểm chứng sau khi cài (vòng sau, chưa làm được ở vòng này)

- `pnpm --filter @his-next/mobile typecheck` (Expo types + Gluestack types).
- `pnpm --filter @his-next/mobile test` (Jest + RNTL).
- `pnpm --filter @his-next/mobile dev:web` rồi chụp màn hình web preview
  (desktop 1440x900 + mobile 390x844) — xem README § "Chụp màn hình".

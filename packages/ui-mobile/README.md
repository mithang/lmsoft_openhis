# @his-next/ui-mobile

Component mobile dùng chung (Gluestack UI v2 wrappers), dùng trong app Expo
(`apps/mobile/`). Cùng tên/quy ước với `ui-web`: `AppButton`, `AppCard`,
`AppAlert`, `AppStates` (Loading/Empty/Error), `AppTextInput`; cùng token
(`@his-next/design-tokens`), cùng dictionary (`@his-next/i18n`), cùng chuẩn
4 trạng thái (loading/empty/error/success) và touch target 44px.

Gluestack UI là UI duy nhất — **không** dùng song song React Native Paper.

> Chưa verify bằng typecheck/test: dep Gluestack (`@gluestack-ui/themed
> ^1.1.73`, peer) chưa cài — `pnpm install` bị chặn theo lệnh LOCKFILE (chờ
> commit scaffold Sett). Xem `apps/mobile/docs/gluestack-setup.md` và
> `apps/mobile/docs/testing.md`.

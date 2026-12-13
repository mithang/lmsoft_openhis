/**
 * ui-mobile — component mobile dùng chung (Gluestack UI wrappers).
 * Cùng tên/quy ước với ui-web: AppButton, AppCard, AppAlert, AppStates,
 * AppTextInput; cùng token (@his-next/design-tokens), cùng dictionary
 * (@his-next/i18n), cùng chuẩn 4 trạng thái và touch target 44px.
 *
 * Gluestack UI v2 (`@gluestack-ui/themed`) + NativeWind là UI chính —
 * KHÔNG dùng song song React Native Paper.
 *
 * Import type từ `@gluestack-ui/config` để kéo module augmentation của nó
 * (`declare module '@gluestack-ui/themed'`) vào chương trình: nếu không,
 * các prop variant (`action`/`variant`/`size`) và token (`$xs`, `$4`...)
 * của Gluestack không được type-check (TS2322). Không dùng runtime.
 */
import type { config as GluestackConfig } from '@gluestack-ui/config';

export type { GluestackConfig };

export * from './components/AppAlert.js';
export * from './components/AppButton.js';
export * from './components/AppCard.js';
export * from './components/AppStates.js';
export * from './components/AppTextInput.js';

/** Trạng thái gói: 'gluestack-wrappers' khi đã có component thật (không còn placeholder). */
export const UI_MOBILE_STATUS = 'gluestack-wrappers' as const;

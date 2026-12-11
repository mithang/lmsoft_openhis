/**
 * ui-mobile — component mobile dùng chung (Gluestack UI wrappers).
 * Cùng tên/quy ước với ui-web: AppButton, AppCard, AppAlert, AppStates,
 * AppTextInput; cùng token (@his-next/design-tokens), cùng dictionary
 * (@his-next/i18n), cùng chuẩn 4 trạng thái và touch target 44px.
 *
 * Gluestack UI v2 (`@gluestack-ui/themed`) + NativeWind là UI chính —
 * KHÔNG dùng song song React Native Paper.
 */
export * from './components/AppAlert.js';
export * from './components/AppButton.js';
export * from './components/AppCard.js';
export * from './components/AppStates.js';
export * from './components/AppTextInput.js';

/** Trạng thái gói: 'gluestack-wrappers' khi đã có component thật (không còn placeholder). */
export const UI_MOBILE_STATUS = 'gluestack-wrappers' as const;

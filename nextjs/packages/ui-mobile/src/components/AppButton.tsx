/**
 * Nút chuẩn mobile: min-height 44px (touch target), trạng thái loading/disabled
 * rõ ràng. Mirror `packages/ui-web/src/AppButton.tsx` (cùng tên, cùng variant).
 */
import { Button, ButtonText, Spinner } from '@gluestack-ui/themed';
import { tokens } from '@his-next/design-tokens';
import type { ReactNode } from 'react';

export type AppButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

export interface AppButtonProps {
  variant?: AppButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  children: ReactNode;
  testID?: string;
}

export function AppButton({
  variant = 'primary',
  loading = false,
  disabled = false,
  onPress,
  children,
  testID,
}: AppButtonProps) {
  const action =
    variant === 'primary' ? 'primary' : variant === 'danger' ? 'negative' : 'secondary';
  return (
    <Button
      testID={testID}
      action={action}
      variant={variant === 'ghost' ? 'link' : 'solid'}
      isDisabled={disabled || loading}
      onPress={onPress}
      minHeight={44}
      accessibilityState={{ busy: loading, disabled: disabled || loading }}
    >
      {loading ? <Spinner size="small" color={tokens.colors.text.inverse} /> : null}
      <ButtonText>{loading ? 'Đang xử lý...' : children}</ButtonText>
    </Button>
  );
}

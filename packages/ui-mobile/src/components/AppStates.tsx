/**
 * Trạng thái chuẩn mọi màn hình (§10.2): loading / empty / error.
 * Mirror `packages/ui-web/src/AppStates.tsx` (cùng tên, cùng quy ước).
 */
import { Box, Spinner, Text } from '@gluestack-ui/themed';
import { tokens } from '@his-next/design-tokens';
import type { ReactNode } from 'react';
import { AppButton } from './AppButton.js';

export function LoadingState({ label = 'Đang tải...' }: { label?: string }) {
  return (
    <Box
      testID="loading-state"
      accessibilityRole="progressbar"
      minHeight={160}
      alignItems="center"
      justifyContent="center"
      padding="$6"
    >
      <Spinner size="large" color={tokens.colors.brand[700]} />
      <Text marginTop="$2" color={tokens.colors.text.secondary}>
        {label}
      </Text>
    </Box>
  );
}

export function EmptyState({
  title = 'Chưa có dữ liệu',
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <Box testID="empty-state" minHeight={160} alignItems="center" justifyContent="center" padding="$6">
      <Text fontWeight="$bold" color={tokens.colors.text.primary}>
        {title}
      </Text>
      {description !== undefined ? (
        <Text textAlign="center" color={tokens.colors.text.secondary}>
          {description}
        </Text>
      ) : null}
      {action}
    </Box>
  );
}

export function ErrorState({
  title = 'Đã xảy ra lỗi',
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <Box
      testID="error-state"
      accessibilityRole="alert"
      minHeight={160}
      alignItems="center"
      justifyContent="center"
      padding="$6"
    >
      <Text fontWeight="$bold" color={tokens.colors.status.danger.fg}>
        {title}
      </Text>
      {description !== undefined ? (
        <Text textAlign="center" color={tokens.colors.text.secondary}>
          {description}
        </Text>
      ) : null}
      {onRetry !== undefined ? (
        <AppButton variant="secondary" onPress={onRetry}>
          Thử lại
        </AppButton>
      ) : null}
    </Box>
  );
}

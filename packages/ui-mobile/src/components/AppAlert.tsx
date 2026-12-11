/**
 * Alert chuẩn mobile — trạng thái lâm sàng LUÔN kèm text, không bao giờ chỉ
 * dùng màu (token quy ước, xem design-tokens). `blocking=true` = alert chặn
 * cố định, không dismiss được (chuẩn §10.1).
 */
import { Alert, AlertText } from '@gluestack-ui/themed';
import type { ReactNode } from 'react';

export type AppAlertKind = 'info' | 'success' | 'warning' | 'error';

export function AppAlert({
  kind,
  title,
  children,
  testID,
}: {
  kind: AppAlertKind;
  title: string;
  children?: ReactNode;
  testID?: string;
}) {
  const action =
    kind === 'error' ? 'error' : kind === 'warning' ? 'warning' : kind === 'success' ? 'success' : 'info';
  return (
    <Alert testID={testID} action={action} variant="outline" accessibilityRole="alert">
      <AlertText fontWeight="$bold">{title}</AlertText>
      {children}
    </Alert>
  );
}

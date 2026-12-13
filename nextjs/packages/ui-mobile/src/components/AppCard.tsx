/**
 * Thẻ chuẩn mobile — nền card, border subtle, radius token.
 * Mirror `packages/ui-web/src/AppCard.tsx`.
 */
import { Box } from '@gluestack-ui/themed';
import { tokens } from '@his-next/design-tokens';
import type { ReactNode } from 'react';

export function AppCard({ children, testID }: { children: ReactNode; testID?: string }) {
  return (
    <Box
      testID={testID}
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={tokens.colors.border.subtle}
      borderRadius="$md"
      padding="$4"
    >
      {children}
    </Box>
  );
}

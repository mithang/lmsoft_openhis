/**
 * Banner trạng thái chặn — hiển thị cố định, không phải toast dismiss được
 * (chuẩn an toàn lâm sàng, plan §10.1: alert chặn luôn thấy, ghi rõ vì sao
 * chặn + mở khóa bằng gì). Dùng chung cho mọi màn hình bị chặn.
 */
import { Alert, AlertText, Box, Text } from '@gluestack-ui/themed';
import { tokens } from '@his-next/design-tokens';
import type { BlockKind } from '../lib/blocked.js';
import { BLOCK_KIND_LABEL } from '../lib/blocked.js';

export interface BlockedBannerProps {
  kind: BlockKind;
  /** Tên tính năng/dữ liệu đang bị chặn (vd "Danh sách hồ sơ chờ QC"). */
  title: string;
  endpoint?: string;
  unlock: string;
  testID?: string;
}

export function BlockedBanner({ kind, title, endpoint, unlock, testID }: BlockedBannerProps) {
  return (
    <Box testID={testID ?? 'blocked-banner'} padding="$4">
      <Alert action="warning" variant="solid" accessibilityRole="alert">
        <AlertText fontWeight="$bold">{BLOCK_KIND_LABEL[kind]}</AlertText>
        <AlertText>{title}</AlertText>
        {endpoint !== undefined ? (
          <Text fontSize="$xs" color={tokens.colors.text.secondary}>
            {endpoint}
          </Text>
        ) : null}
        <Text fontSize="$sm">Mở khóa: {unlock}</Text>
      </Alert>
    </Box>
  );
}

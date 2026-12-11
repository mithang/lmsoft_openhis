/**
 * Thẻ trạng thái 1 endpoint trong màn "Trạng thái kết nối" —
 * hiển thị kết quả probe thật (ok / blocked / error + chi tiết).
 */
import { Box, Text } from '@gluestack-ui/themed';
import { tokens } from '@his-next/design-tokens';
import type { ProbeResult } from '../lib/connection.js';

const STATUS_TEXT: Record<ProbeResult['status'], string> = {
  ok: 'Hoạt động',
  blocked: 'Bị chặn (cần JWT)',
  error: 'Lỗi',
} as const;

const STATUS_COLOR: Record<ProbeResult['status'], string> = {
  ok: tokens.colors.status.success.fg,
  blocked: tokens.colors.status.warning.fg,
  error: tokens.colors.status.danger.fg,
} as const;

export function StatusCard({ probe }: { probe: ProbeResult }) {
  return (
    <Box
      testID={`status-card-${probe.id}`}
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={tokens.colors.border.subtle}
      borderRadius="$md"
      padding="$4"
      marginBottom="$3"
    >
      <Text fontWeight="$bold" color={tokens.colors.text.primary}>
        {probe.name}
      </Text>
      <Text fontSize="$xs" color={tokens.colors.text.secondary}>
        {probe.endpoint}
      </Text>
      <Text fontWeight="$bold" color={STATUS_COLOR[probe.status]}>
        {STATUS_TEXT[probe.status]} — {probe.detail}
      </Text>
    </Box>
  );
}

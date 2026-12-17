/**
 * Banner trạng thái chặn — hiển thị cố định, không phải toast dismiss được
 * (chuẩn an toàn lâm sàng, plan §10.1: alert chặn luôn thấy, ghi rõ vì sao
 * chặn + mở khóa bằng gì). Dùng chung cho mọi màn hình bị chặn.
 */
import { Alert, AlertText, Box, Text } from '@gluestack-ui/themed';
import type { BlockKind } from '../lib/blocked';
import { BLOCK_KIND_LABEL } from '../lib/blocked';

export interface BlockedBannerProps {
  kind: BlockKind;
  /** Tên tính năng/dữ liệu đang bị chặn (vd "Danh sách hồ sơ chờ QC"). */
  title: string;
  endpoint?: string;
  unlock: string;
  testID?: string;
}

export function BlockedBanner({ kind, title, unlock, testID }: BlockedBannerProps) {
  return (
    <Box testID={testID ?? 'blocked-banner'} padding="$4">
      <Alert action="warning" variant="solid" accessibilityRole="alert">
        {/*
          Alert của Gluestack v1 là flex ROW (thiết kế cho icon + 1 đoạn text).
          Đặt 4 đoạn text trực tiếp làm con → mỗi đoạn co về min-content
          (1 từ/dòng, cột hẹp) trên web. Bọc trong Box column flex=1 để
          các dòng xếp dọc và chiếm hết chiều rộng banner.
        */}
        <Box flex={1} flexDirection="column" gap="$1">
          <AlertText fontWeight="$bold">{BLOCK_KIND_LABEL[kind]}</AlertText>
          <AlertText>{title}</AlertText>
          {/* endpoint giữ trong props làm mapping gốc, không hiển thị identifier kỹ thuật (dot-266). */}
          <Text fontSize="$sm">Mở khóa: {unlock}</Text>
        </Box>
      </Alert>
    </Box>
  );
}

/**
 * Màn mô-đun nghiệp vụ (SHELL) — route động `/modules/[module]`.
 * Hiển thị mô tả thật của mô-đun + danh sách chức năng dự kiến (chưa làm được)
 * + banner chặn ghi rõ endpoint nào chặn và mở khóa bằng gì.
 * Không mock dữ liệu, không nút giả thành công.
 */
import { Box, ScrollView, Text } from '@gluestack-ui/themed';
import { tokens } from '@his-next/design-tokens';
import { useLocalSearchParams } from 'expo-router';
import { BlockedBanner } from '../../src/components/BlockedBanner';
import { EmptyState } from '../../src/components/ScreenStates';
import { BLOCK_KIND_SHORT_LABEL } from '../../src/lib/blocked';
import { getFeatureModule, MODULE_STATUS_LABEL } from '../../src/lib/modules';
import { formatTextValue } from '../../src/lib/sett-api';

export default function ModuleScreen() {
  const { module: moduleId } = useLocalSearchParams<{ module?: string }>();
  const mod = moduleId !== undefined ? getFeatureModule(moduleId) : undefined;

  if (mod === undefined) {
    return (
      <ScrollView padding="$4">
        <EmptyState
          title="Không tìm thấy mô-đun"
          description={`Không có mô-đun nào có mã "${formatTextValue(moduleId)}". Quay lại trang chủ và chọn mô-đun trong danh sách.`}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView testID={`module-screen-${mod.id}`} padding="$4">
      <Text fontSize="$2xl" fontWeight="$bold" color={tokens.colors.text.primary}>
        {mod.name}
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        {mod.summary}
      </Text>
      {/* dot-1409: bỏ nhãn mồ côi "Cổng gốc…" — số cổng không hiển thị, nhãn không có giá trị đi kèm. */}
      <BlockedBanner
        kind={mod.blockedKind}
        title={`${mod.name} — ${MODULE_STATUS_LABEL[mod.status]}`}
        unlock={mod.unlock}
      />

      <Text fontSize="$lg" fontWeight="$bold" marginTop="$4" marginBottom="$2">
        Chức năng dự kiến
      </Text>
      {mod.actions.map((action) => (
        <Box
          key={action}
          backgroundColor={tokens.colors.surface.card}
          borderWidth={1}
          borderColor={tokens.colors.border.subtle}
          borderRadius="$md"
          padding="$3"
          marginBottom="$2"
        >
          <Text color={tokens.colors.text.primary}>{action}</Text>
          <Text fontSize="$sm" color={tokens.colors.status.warning.fg}>
            Chưa làm được — {BLOCK_KIND_SHORT_LABEL[mod.blockedKind]}
          </Text>
        </Box>
      ))}
    </ScrollView>
  );
}

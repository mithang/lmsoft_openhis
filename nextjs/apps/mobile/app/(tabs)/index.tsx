/**
 * Trang chủ — danh tính đã xác minh + dữ liệu tham chiếu thật (AllowAnonymous)
 * + lưới 9 mô-đun nghiệp vụ (SHELL, bấm vào xem lý do chặn).
 * Không số liệu giả: mọi con số đều đếm từ response thật của BaseAPI.
 */
import { Box, Pressable, ScrollView, Text } from '@gluestack-ui/themed';
import { tokens } from '@his-next/design-tokens';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { BlockedBanner } from '../../src/components/BlockedBanner';
import { ErrorState, LoadingState } from '../../src/components/ScreenStates';
import { getDrugFormulationUsageList, getMediUsageList } from '../../src/lib/base-api';
import { BLOCK_KIND_SHORT_LABEL } from '../../src/lib/blocked';
import { FEATURE_MODULES, MODULE_STATUS_LABEL } from '../../src/lib/modules';
import { useAuth } from '../../src/lib/auth';
import { formatTextValue } from '../../src/lib/sett-api';

export default function HomeScreen() {
  const router = useRouter();
  const { identity } = useAuth();

  const usageQuery = useQuery({ queryKey: ['medi-usage'], queryFn: () => getMediUsageList() });
  const formulationQuery = useQuery({
    queryKey: ['drug-formulations'],
    queryFn: () => getDrugFormulationUsageList(),
  });

  return (
    <ScrollView testID="home-screen" padding="$4">
      <Text fontSize="$2xl" fontWeight="$bold" color={tokens.colors.text.primary}>
        Xin chào, {formatTextValue(identity?.account, 'người dùng')}
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        Ứng dụng di động — dữ liệu thật từ hệ thống bệnh viện. Dữ liệu có phân quyền vẫn đang
        chờ mã truy cập ứng dụng di động (xem thông báo dưới).
      </Text>

      {usageQuery.isPending || formulationQuery.isPending ? (
        <LoadingState label="Đang tải dữ liệu tham chiếu..." />
      ) : usageQuery.isError || formulationQuery.isError ? (
        <ErrorState
          title="Không tải được dữ liệu tham chiếu"
          description="Kiểm tra kết nối mạng tới hệ thống bệnh viện và thử lại."
          onRetry={() => {
            void usageQuery.refetch();
            void formulationQuery.refetch();
          }}
        />
      ) : (
        <Box
          backgroundColor={tokens.colors.surface.card}
          borderWidth={1}
          borderColor={tokens.colors.border.subtle}
          borderRadius="$md"
          padding="$4"
          marginBottom="$4"
        >
          <Text fontWeight="$bold" color={tokens.colors.text.primary}>
            Dữ liệu tham chiếu thuốc (thật)
          </Text>
          <Text color={tokens.colors.text.secondary}>
            Cách dùng thuốc: {usageQuery.data?.length ?? 0} dòng (vd{' '}
            {formatTextValue(usageQuery.data?.[0]?.yfmc)})
          </Text>
          <Text color={tokens.colors.text.secondary}>
            Dạng bào chế ↔ cách dùng: {formulationQuery.data?.length ?? 0} dòng
          </Text>
          <Text fontSize="$xs" color={tokens.colors.text.secondary}>
            Đây là dữ liệu tham chiếu chứng minh kết nối qua máy chủ còn sống — không phải
            số liệu nghiệp vụ của mô-đun nào.
          </Text>
        </Box>
      )}

      <Text fontSize="$lg" fontWeight="$bold" marginBottom="$2" color={tokens.colors.text.primary}>
        Mô-đun nghiệp vụ
      </Text>
      {FEATURE_MODULES.map((m) => (
        <Pressable
          key={m.id}
          testID={`module-card-${m.id}`}
          onPress={() => router.push(`/modules/${m.id}`)}
          accessibilityRole="button"
          accessibilityLabel={`${m.name} — ${MODULE_STATUS_LABEL[m.status]}`}
        >
          <Box
            backgroundColor={tokens.colors.surface.card}
            borderWidth={1}
            borderColor={tokens.colors.border.subtle}
            borderRadius="$md"
            padding="$4"
            marginBottom="$3"
            minHeight={44}
          >
            <Text fontWeight="$bold" color={tokens.colors.text.primary}>
              {m.name}
            </Text>
            <Text fontSize="$sm" color={tokens.colors.text.secondary}>
              {m.summary}
            </Text>
            <Text fontSize="$sm" fontWeight="$bold" color={tokens.colors.status.warning.fg}>
              {MODULE_STATUS_LABEL[m.status]} — {BLOCK_KIND_SHORT_LABEL[m.blockedKind]}
            </Text>
          </Box>
        </Pressable>
      ))}

      <BlockedBanner
        kind="BLOCKED-MOBILE-TOKEN"
        title="Dữ liệu có phân quyền chưa dùng được"
        endpoint="POST api/system/GetMenuList, api/organize/OrgList, api/sysuser/GetSysUserPage..."
        unlock="Mã truy cập web đã mở qua máy chủ; ứng dụng di động không giữ thông tin xác thực dịch vụ nên cần bệnh viện cấp mã truy cập riêng cho ứng dụng di động."
      />
    </ScrollView>
  );
}

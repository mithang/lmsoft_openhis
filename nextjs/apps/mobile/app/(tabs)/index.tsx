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
import { FEATURE_MODULES } from '../../src/lib/modules';
import { useAuth } from '../../src/lib/auth';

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
        Xin chào, {identity?.account ?? 'người dùng'}
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        Viet HIS Mobile — dữ liệu thật từ BaseAPI .NET. Dữ liệu có phân quyền vẫn đang
        chờ token AuthCenter (xem banner dưới).
      </Text>

      {usageQuery.isPending || formulationQuery.isPending ? (
        <LoadingState label="Đang tải dữ liệu tham chiếu..." />
      ) : usageQuery.isError || formulationQuery.isError ? (
        <ErrorState
          title="Không tải được dữ liệu tham chiếu"
          description="Kiểm tra BaseAPI (mặc định http://127.0.0.1:7001) và thử lại."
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
            Dữ liệu tham chiếu thuốc (thật, AllowAnonymous)
          </Text>
          <Text color={tokens.colors.text.secondary}>
            Cách dùng thuốc: {usageQuery.data?.length ?? 0} dòng (vd{' '}
            {usageQuery.data?.[0]?.yfmc ?? '—'})
          </Text>
          <Text color={tokens.colors.text.secondary}>
            Dạng bào chế ↔ cách dùng: {formulationQuery.data?.length ?? 0} dòng
          </Text>
          <Text fontSize="$xs" color={tokens.colors.text.secondary}>
            Đây là dữ liệu tham chiếu chứng minh kết nối BFF → BaseAPI còn sống — không phải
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
          accessibilityLabel={`${m.name} — ${m.status}`}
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
              {m.status} — {m.blockedKind}
            </Text>
          </Box>
        </Pressable>
      ))}

      <BlockedBanner
        kind="BLOCKED-MOBILE-TOKEN"
        title="Dữ liệu có phân quyền chưa dùng được"
        endpoint="POST api/system/GetMenuList, api/organize/OrgList, api/sysuser/GetSysUserPage..."
        unlock="JWT web đã mở qua BFF máy chủ (svc-nextjs + AuthCenter); app mobile không giữ secret nên cần quyết token mobile/F-API-01."
      />
    </ScrollView>
  );
}

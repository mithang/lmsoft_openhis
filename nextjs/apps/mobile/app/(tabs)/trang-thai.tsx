/**
 * Trạng thái kết nối — probe live 6 endpoint (2 AllowAnonymous + 4 JWT-gated)
 * mỗi lần mở màn hoặc bấm "Kiểm tra lại". Kết quả là trạng thái thật, không bịa:
 * endpoint nào 401 thì ghi đúng thông điệp 401 + cách mở khóa.
 */
import { ScrollView, Text } from '@gluestack-ui/themed';
import { tokens } from '@his-next/design-tokens';
import { AppButton } from '@his-next/ui-mobile';
import { useQuery } from '@tanstack/react-query';
import { BlockedBanner } from '../../src/components/BlockedBanner';
import { ErrorState, LoadingState } from '../../src/components/ScreenStates';
import { StatusCard } from '../../src/components/StatusCard';
import { probeConnection } from '../../src/lib/connection';

export default function ConnectionStatusScreen() {
  const query = useQuery({ queryKey: ['connection-status'], queryFn: () => probeConnection() });

  return (
    <ScrollView testID="connection-status-screen" padding="$4">
      <Text fontSize="$2xl" fontWeight="$bold" color={tokens.colors.text.primary}>
        Trạng thái kết nối
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        Probe trực tiếp BaseAPI từ app (không qua BFF). 2 endpoint AllowAnonymous phải
        "Hoạt động"; 4 endpoint còn lại hiện "Bị chặn" cho tới khi có JWT.
      </Text>

      <AppButton onPress={() => void query.refetch()} loading={query.isFetching}>
        Kiểm tra lại
      </AppButton>

      {query.isPending ? (
        <LoadingState label="Đang probe BaseAPI..." />
      ) : query.isError ? (
        <ErrorState
          title="Không probe được"
          description={query.error instanceof Error ? query.error.message : undefined}
          onRetry={() => void query.refetch()}
        />
      ) : (
        query.data.map((probe) => <StatusCard key={probe.id} probe={probe} />)
      )}

      <BlockedBanner
        kind="BLOCKED-MOBILE-TOKEN"
        title="4 endpoint bị chặn vì app chưa có token"
        endpoint="GetMenuList, OrgList, GetsysDepartList, GetSysUserPage"
        unlock="JWT web đã mở qua BFF máy chủ; app không có token riêng và không tự mint JWT — chờ quyết F-API-01."
      />
    </ScrollView>
  );
}

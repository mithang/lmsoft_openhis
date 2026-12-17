/**
 * Trạng thái kết nối — probe live 6 endpoint (2 AllowAnonymous + 4 JWT-gated)
 * mỗi lần mở màn hoặc bấm "Kiểm tra lại". Kết quả là trạng thái thật, không bịa:
 * endpoint nào 401 thì ghi đúng thông điệp 401 + cách mở khóa.
 */
import { ScrollView, Text } from '@gluestack-ui/themed';
import { friendlyErrorMessage } from '@his-next/i18n';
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
        Kiểm tra trực tiếp BaseAPI từ app (không qua máy chủ trung gian). 2 điểm cuối API công khai phải
        "Hoạt động"; 4 điểm cuối API còn lại hiện "Bị chặn" cho tới khi có token.
      </Text>

      <AppButton onPress={() => void query.refetch()} loading={query.isFetching}>
        Kiểm tra lại
      </AppButton>

      {query.isPending ? (
        <LoadingState label="Đang kiểm tra BaseAPI..." />
      ) : query.isError ? (
        <ErrorState
          title="Không probe được"
          description={query.error ? friendlyErrorMessage(query.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
          onRetry={() => void query.refetch()}
        />
      ) : (
        query.data.map((probe) => <StatusCard key={probe.id} probe={probe} />)
      )}

      <BlockedBanner
        kind="BLOCKED-MOBILE-TOKEN"
        title="4 điểm cuối API bị chặn vì app chưa có token"
        endpoint="GetMenuList, OrgList, GetsysDepartList, GetSysUserPage"
        unlock="Token web đã mở qua máy chủ; app không có token riêng và không tự tạo token — chờ quyết F-API-01."
      />
    </ScrollView>
  );
}

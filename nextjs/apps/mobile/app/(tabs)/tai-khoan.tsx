/**
 * Tài khoản — danh tính đã xác minh, trạng thái token (luôn "chưa có" cho tới
 * khi AuthCenter mở khóa) và đăng xuất (xóa sạch SecureStore).
 */
import { Box, ScrollView, Text } from '@gluestack-ui/themed';
import { tokens } from '@his-next/design-tokens';
import { AppButton } from '@his-next/ui-mobile';
import { useRouter } from 'expo-router';
import { BlockedBanner } from '../../src/components/BlockedBanner';
import { useAuth } from '../../src/lib/auth';
import { baseApiAppId, baseApiUrl, ssoUrl } from '../../src/lib/env';

export default function AccountScreen() {
  const router = useRouter();
  const { identity, logout } = useAuth();

  async function handleLogout() {
    await logout();
    router.replace('/(auth)/login');
  }

  return (
    <ScrollView testID="account-screen" padding="$4">
      <Text fontSize="$2xl" fontWeight="$bold" color={tokens.colors.text.primary}>
        Tài khoản
      </Text>

      <Box
        backgroundColor={tokens.colors.surface.card}
        borderWidth={1}
        borderColor={tokens.colors.border.subtle}
        borderRadius="$md"
        padding="$4"
        marginBottom="$4"
        marginTop="$4"
      >
        <Text fontWeight="$bold" color={tokens.colors.text.primary}>
          {identity?.account ?? 'Chưa đăng nhập'}
        </Text>
        <Text color={tokens.colors.text.secondary}>Mã người dùng: {identity?.userId ?? '—'}</Text>
        <Text color={tokens.colors.text.secondary}>
          Tổ chức: {identity?.topOrganizeId ?? '—'}
        </Text>
        <Text color={tokens.colors.text.secondary}>
          Xác minh lúc: {identity?.verifiedAt ?? '—'}
        </Text>
        <Text color={tokens.colors.text.secondary}>Mã ứng dụng: {identity?.appId ?? baseApiAppId()}</Text>
      </Box>

      <Text fontSize="$lg" fontWeight="$bold" marginBottom="$2" color={tokens.colors.text.primary}>
        Phiên làm việc
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        Mã truy cập: chưa có — đăng nhập chỉ xác minh danh tính, không cấp mã truy cập.
        Vai trò/khoa của tài khoản cũng chưa đọc được (cần mã truy cập ứng dụng di động).
      </Text>

      <BlockedBanner
        kind="BLOCKED-MOBILE-TOKEN"
        title="Mã truy cập cho ứng dụng di động chưa có (mã truy cập web chỉ ở máy chủ)"
        endpoint="GetTokenFromApi / GetAppToken (AuthCenter 8015/8016)"
        unlock="Chờ bệnh viện cấp mã truy cập cho ứng dụng di động. Ứng dụng không tự tạo mã truy cập, không đoán thông tin đăng nhập, không nhúng thông tin xác thực."
      />

      <Box marginTop="$4" marginBottom="$4">
        <Text fontWeight="$bold" color={tokens.colors.text.primary}>
          Cấu hình kết nối
        </Text>
        <Text color={tokens.colors.text.secondary}>Máy chủ dữ liệu: {baseApiUrl()}</Text>
        <Text color={tokens.colors.text.secondary}>Cổng đăng nhập chung: {ssoUrl()}</Text>
        <Text fontSize="$xs" color={tokens.colors.text.secondary}>
          Địa chỉ kết nối do quản trị cấu hình khi triển khai. Trên máy thật, địa chỉ
          nội bộ của máy chủ phát triển không dùng được — phải dùng địa chỉ mạng nội bộ của bệnh viện.
        </Text>
      </Box>

      <AppButton variant="danger" onPress={handleLogout} testID="logout-button">
        Đăng xuất
      </AppButton>
    </ScrollView>
  );
}

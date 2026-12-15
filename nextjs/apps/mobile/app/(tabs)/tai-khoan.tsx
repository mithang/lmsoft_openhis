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
        <Text color={tokens.colors.text.secondary}>UserId: {identity?.userId ?? '—'}</Text>
        <Text color={tokens.colors.text.secondary}>
          Tổ chức: {identity?.topOrganizeId ?? '—'}
        </Text>
        <Text color={tokens.colors.text.secondary}>
          Xác minh lúc: {identity?.verifiedAt ?? '—'}
        </Text>
        <Text color={tokens.colors.text.secondary}>AppId: {identity?.appId ?? baseApiAppId()}</Text>
      </Box>

      <Text fontSize="$lg" fontWeight="$bold" marginBottom="$2" color={tokens.colors.text.primary}>
        Phiên làm việc
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        Token API: chưa có — đăng nhập CheckPwd chỉ xác minh danh tính, không cấp token.
        Vai trò/khoa của tài khoản cũng chưa đọc được (cần BuildLoginStatusOpr + JWT).
      </Text>

      <BlockedBanner
        kind="BLOCKED-MOBILE-TOKEN"
        title="Token cho app mobile chưa có (JWT web chỉ ở BFF máy chủ)"
        endpoint="GetTokenFromApi / GetAppToken (AuthCenter 8015/8016)"
        unlock="Chờ user quyết auth mobile/F-API-01 (plan §7-Q4). App không tự mint JWT, không đoán credential, không nhúng client secret."
      />

      <Box marginTop="$4" marginBottom="$4">
        <Text fontWeight="$bold" color={tokens.colors.text.primary}>
          Cấu hình kết nối
        </Text>
        <Text color={tokens.colors.text.secondary}>BaseAPI: {baseApiUrl()}</Text>
        <Text color={tokens.colors.text.secondary}>SSO: {ssoUrl()}</Text>
        <Text fontSize="$xs" color={tokens.colors.text.secondary}>
          Đổi bằng biến môi trường EXPO_PUBLIC_BASE_API_URL / EXPO_PUBLIC_SSO_URL (xem
          .env.example). Trên máy thật, 127.0.0.1 là chính điện thoại — phải dùng IP LAN.
        </Text>
      </Box>

      <AppButton variant="danger" onPress={handleLogout} testID="logout-button">
        Đăng xuất (xóa phiên khỏi SecureStore)
      </AppButton>
    </ScrollView>
  );
}

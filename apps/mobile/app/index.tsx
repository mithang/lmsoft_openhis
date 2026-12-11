/**
 * Màn gate (splash logic): đọc SecureStore lần đầu rồi điều hướng.
 * - Đã có danh tính đã xác minh → vào tabs.
 * - Chưa có → vào form đăng nhập.
 * Không hiển thị nội dung nghiệp vụ ở đây.
 */
import { Redirect } from 'expo-router';
import { Box } from '@gluestack-ui/themed';
import { useAuth } from './src/lib/auth.js';
import { LoadingState } from './src/components/ScreenStates.js';

export default function Index() {
  const { identity, initializing } = useAuth();

  if (initializing) {
    return (
      <Box flex={1} justifyContent="center">
        <LoadingState label="Đang kiểm tra phiên đăng nhập..." />
      </Box>
    );
  }

  if (identity !== null) {
    return <Redirect href="/(tabs)" />;
  }
  return <Redirect href="/(auth)/login" />;
}

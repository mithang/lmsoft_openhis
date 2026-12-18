import { Box, Text } from '@gluestack-ui/themed';
import { Link } from 'expo-router';

export default function NotFoundScreen() {
  return (
    <Box flex={1} alignItems="center" justifyContent="center" padding="$6">
      <Text fontSize="$xl" fontWeight="$bold">
        Không tìm thấy trang
      </Text>
      <Text marginTop="$2" marginBottom="$4">
        Trang này không có trong ứng dụng Viet HIS Mobile.
      </Text>
      <Link href="/(tabs)">
        <Text color="$primary700">Về trang chủ</Text>
      </Link>
    </Box>
  );
}

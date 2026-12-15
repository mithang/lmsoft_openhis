/**
 * Đăng nhập — form đúng field gốc `LoginBO` (Username / Password).
 * Gọi `CheckPwd` (AllowAnonymous, đã verify ở Web) qua api-client, password
 * hash MD5 ở client (xem `src/lib/base-api.ts` + `src/lib/md5.ts`).
 *
 * KHÔNG test sai mật khẩu ở đây: đã tích lũy 2 lần sai (P1), lần thứ 3 khóa
 * tài khoản demo 000000. Sai mật khẩu chỉ xảy ra khi người dùng tự nhập sai —
 * app hiển thị đúng thông điệp .NET trả về (mã 40004), không retry tự động.
 */
import { Box, Pressable, Text } from '@gluestack-ui/themed';
import { ApiError } from '@his-next/api-client';
import { vi } from '@his-next/i18n';
import { AppButton, AppTextInput } from '@his-next/ui-mobile';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import { z } from 'zod';
import { BlockedBanner } from '../../src/components/BlockedBanner';
import { useAuth } from '../../src/lib/auth';
import { ssoUrl } from '../../src/lib/env';

const LoginFormSchema = z.object({
  username: z.string().trim().min(1, 'Tên đăng nhập là bắt buộc'),
  password: z.string().min(1, 'Mật khẩu là bắt buộc'),
});

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    const parsed = LoginFormSchema.safeParse({ username, password });
    if (!parsed.success) {
      const errors: { username?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'username') errors.username = issue.message;
        if (issue.path[0] === 'password') errors.password = issue.message;
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setServerError(null);
    setSubmitting(true);
    try {
      await login(parsed.data.username, parsed.data.password);
      router.replace('/(tabs)');
    } catch (e) {
      // Thông điệp .NET thật (vd 40004 "Mật khẩu không đúng, vui lòng nhập lại").
      setServerError(
        e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Đăng nhập thất bại',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Box flex={1} padding="$6" justifyContent="center" backgroundColor="$backgroundLight0">
      <Text fontSize="$2xl" fontWeight="$bold" marginBottom="$1">
        {vi.auth.loginTitle}
      </Text>
      <Text color="$textLight500" marginBottom="$6">
        {vi.auth.loginSubtitle} — tài khoản SSO của bệnh viện (không captcha).
      </Text>

      <AppTextInput
        label={vi.common.username}
        value={username}
        onChangeText={setUsername}
        placeholder="vd 000000"
        autoCapitalize="none"
        error={fieldErrors.username}
        testID="login-username"
      />
      <AppTextInput
        label={vi.common.password}
        value={password}
        onChangeText={setPassword}
        placeholder="Mật khẩu"
        secureTextEntry
        error={fieldErrors.password}
        testID="login-password"
      />

      {serverError !== null ? (
        <Box accessibilityRole="alert" marginBottom="$4">
          <Text color="$error700" fontWeight="$bold">
            {serverError}
          </Text>
        </Box>
      ) : null}

      <AppButton onPress={handleSubmit} loading={submitting} testID="login-submit">
        {vi.common.login}
      </AppButton>

      <Pressable marginTop="$4" onPress={() => Linking.openURL(ssoUrl())}>
        <Text color="$primary700">Mở cổng SSO .NET trên trình duyệt</Text>
      </Pressable>

      <BlockedBanner
        kind="BLOCKED-MOBILE-TOKEN"
        title="Đăng nhập này chỉ xác minh danh tính — chưa cấp token API"
        endpoint="POST api/login/CheckPwd (AllowAnonymous)"
        unlock="Cần token AuthCenter để dùng dữ liệu có phân quyền: chờ user quyết auth mobile/F-API-01 (plan §7-Q4). Sau khi đăng nhập, mọi mô-đun nghiệp vụ vẫn hiển thị trạng thái chặn cho tới lúc đó."
      />
    </Box>
  );
}

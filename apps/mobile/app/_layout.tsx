/**
 * Root layout — GluestackUIProvider (theme mặc định Gluestack v2 + token Viet HIS
 * qua `gluestackTokens`, xem docs/theme.md) + TanStack Query + AuthProvider.
 * Splash: Expo Router tự quản lý splash qua `app.json` (`splash.image`);
 * màn gate `app/index.tsx` hiển thị LoadingState trong lúc đọc SecureStore.
 */
import { config } from '@gluestack-ui/config';
import { GluestackUIProvider } from '@gluestack-ui/themed';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { AuthProvider } from './src/lib/auth.js';
import './global.css';

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Dữ liệu tham chiếu thuốc ít đổi — cache 5 phút, không refetch khi focus lại.
            staleTime: 5 * 60 * 1000,
            retry: 1,
          },
        },
      }),
  );

  return (
    <GluestackUIProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="modules/[module]" options={{ headerShown: true, title: 'Mô-đun' }} />
            <Stack.Screen name="+not-found" options={{ headerShown: true, title: 'Không tìm thấy' }} />
          </Stack>
        </AuthProvider>
      </QueryClientProvider>
    </GluestackUIProvider>
  );
}

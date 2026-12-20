import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Standalone: server.js tự chứa dependency đã trace (dot-213 đo RAM/deploy).
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '../../'),
  reactStrictMode: true,
  transpilePackages: [
    '@his-next/api-client',
    '@his-next/design-tokens',
    '@his-next/i18n',
    '@his-next/shared-types',
    '@his-next/ui-web',
  ],
  experimental: { optimizePackageImports: ['@his-next/ui-web'] },
  // dot-2079: tsconfig paths (dot-1993) trỏ @his-next/* tới package
  // source, mà source export kiểu ESM './AppButton.js' (file thật
  // .tsx) — webpack không tự map .js -> .tsx nên build sạch vỡ ở
  // resolve trước cả typecheck. extensionAlias khôi phục mapping đó,
  // chỉ trong web-mrqc, không đổi package dùng chung.
  webpack: (config) => {
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      '.js': ['.ts', '.tsx', '.js'],
    };
    return config;
  },
};

export default nextConfig;

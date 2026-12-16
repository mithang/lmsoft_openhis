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
};

export default nextConfig;

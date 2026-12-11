import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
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

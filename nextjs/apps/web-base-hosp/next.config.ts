import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Standalone: server.js tự chứa dependency đã trace (dot-213 đo RAM/deploy).
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '../../'),
  // dot-2997 (r172, residual live r171): router Next mặc định sinh
  // 308 chuẩn hoá slash-cuối TRƯỚC middleware, giữ nguyên query —
  // /LoGiN/UaLoGiN/?Access_Token=… lộ token trong Location hop đầu.
  // Tắt redirect của router; middleware tự xử lý mọi slash-cuối
  // (UALogin/legacy rewrite nội bộ, page thường qua legacy handler
  // 307 canonical đã cắt access_token, /api/* rewrite nội bộ giữ
  // method/body) nên không Location nào chứa token. Không đặt
  // trailingSlash:true (đổi canonical mọi route + asset).
  skipTrailingSlashRedirect: true,
  reactStrictMode: true,
  transpilePackages: [
    '@his-next/api-client',
    '@his-next/design-tokens',
    '@his-next/i18n',
    '@his-next/shared-types',
    '@his-next/ui-web',
  ],
  experimental: {
    optimizePackageImports: ['@his-next/ui-web'],
    // dot-2535 review79 X-19: forbidden()/unauthorized() + boundary
    // forbidden.tsx để /forbidden trả HTTP 403 thật thay vì 200.
    authInterrupts: true,
  },
};

export default nextConfig;

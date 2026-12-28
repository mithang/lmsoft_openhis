import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

// Ngoài runtime Next, forbidden() thật ném lỗi cổng experimental
// (config chỉ nạp khi Next server chạy) nên mock đúng hợp đồng của
// Next: ném Error digest NEXT_HTTP_ERROR_FALLBACK;403. Việc bật cờ
// authInterrupts được assert riêng ở test config phía dưới.
vi.mock('next/navigation', () => ({
  forbidden: vi.fn(() => {
    const e = new Error('NEXT_HTTP_ERROR_FALLBACK;403') as Error & { digest: string };
    e.digest = 'NEXT_HTTP_ERROR_FALLBACK;403';
    throw e;
  }),
}));

/**
 * dot-2535 review79 slice2 X-19 residual (r78 slice2): /forbidden là
 * page thường nên HTTP 200, sai ngữ nghĩa 403 của gốc
 * ErrorController.Forbidden. Cách đúng Next 15.5: bật
 * experimental.authInterrupts, page gọi forbidden() đồng bộ ngay đầu
 * render (trước streaming — root không loading.tsx/Suspense nên status
 * 403 thật), boundary src/app/forbidden.tsx render UI tiếng Việt
 * dot-2532. Không đụng middleware/session/adopt: không cookie vẫn
 * rewrite /login hoặc sso-adopt như cũ, có session mới tới 403.
 * Không bề mặt nào lộ error.message/stack/secret.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const PAGE = 'src/app/forbidden/page.tsx';
const BOUNDARY = 'src/app/forbidden.tsx';
const CONFIG = 'next.config.ts';
const MW = 'src/middleware.ts';

describe('dot2535 /forbidden trả 403 thật', () => {
  it('next.config bật experimental.authInterrupts (giữ optimizePackageImports)', () => {
    const s = read(CONFIG);
    expect(s).toMatch(/authInterrupts:\s*true/);
    expect(s).toContain('optimizePackageImports');
  });

  it('page gọi forbidden() từ next/navigation, không try/catch nuốt interrupt, không đọc session/cookie', () => {
    const s = read(PAGE);
    expect(s).toContain("from 'next/navigation'");
    expect(s).toMatch(/forbidden\(\)/);
    expect(s).not.toContain('try {');
    expect(s).not.toContain('catch');
    expect(s).not.toContain('getSession');
    expect(s).not.toContain('cookies()');
    expect(s).toContain('export const metadata');
    expect(s).toContain('403 — Không có quyền truy cập');
  });

  it('page gọi forbidden() (mock hợp đồng Next: ném NEXT_HTTP_ERROR_FALLBACK;403 -> HTTP 403)', async () => {
    const mod = await import('../../src/app/forbidden/page');
    let thrown: unknown = null;
    try {
      mod.default();
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeInstanceOf(Error);
    expect((thrown as Error & { digest?: string }).digest).toBe('NEXT_HTTP_ERROR_FALLBACK;403');
  });

  it('boundary forbidden.tsx: UI 403 tiếng Việt dot-2532, lối trang chủ + đổi tài khoản, không stack/message/Hán', () => {
    expect(existsSync(join(process.cwd(), BOUNDARY))).toBe(true);
    const s = read(BOUNDARY);
    expect(s).toContain('403');
    expect(s).toContain('Không có quyền truy cập');
    expect(s).toContain('quản trị hệ thống');
    expect(s).toContain('không gửi mật khẩu');
    expect(s).toContain('href="/"');
    expect(s).toContain('href="/login"');
    expect(s).toContain('min-h-[44px]');
    expect(s).not.toContain('error.message');
    expect(s).not.toContain('.stack');
    expect(s).not.toContain('digest');
    expect(s).not.toMatch(/[一-鿿]/);
    expect(s).not.toContain('>Forbidden<');
  });

  it('không phá session/adopt: middleware không exempt /forbidden, vẫn sso-adopt + khách redirect /login qua handler (dot-3054)', () => {
    const s = read(MW);
    expect(s).not.toContain("pathname === '/forbidden'");
    expect(s).toContain('/api/auth/sso-adopt');
    expect(s).toContain('GUEST_LOGIN_NEXT_HEADER');
    expect(s).toContain('internalRewrite(req, LEGACY_REDIRECT_PATH');
    const notice = read('src/lib/notice-client.ts');
    expect(notice).toContain("status === 403 ? '/forbidden'");
  });
});

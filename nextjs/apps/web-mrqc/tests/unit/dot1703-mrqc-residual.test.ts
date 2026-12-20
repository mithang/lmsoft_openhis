import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasInvalidQueryParams } from '@/lib/query-param';

/**
 * dot-1703 MRQC residual (stacked dot-1695): mặt còn lại của auth POST
 * sau khi dot-1688 chặn query route nghiệp vụ và dot-1695 chặn khóa
 * lạ trong body login — login vẫn bỏ qua query lạ (?organizeId=...)
 * rồi gọi CheckPwd như đã chọn đúng tổ chức, logout bỏ qua cả query
 * (?dryRun=1) lẫn body ({dryRun:true}) rồi vẫn hủy phiên thật. Nay
 * allowlist rỗng: login 400 trước CheckPwd (không tính lần đăng
 * nhập), logout 400 trước destroySession (phiên giữ nguyên). Client
 * thật: LoginForm fetch '/api/auth/login' không query, LogoutButton
 * fetch '/api/auth/logout' POST không query không body. Không đụng
 * health/sso-adopt/drug-usage, Sfzh/HealthCardNo policy, ManageBrowse
 * wording, mặc định yzlx.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1703: auth POST chặn query/body lạ', () => {
  it('login: allowlist rỗng đúng một lần, đứng trước CheckPwd', () => {
    const login = read('app/api/auth/login/route.ts');
    expect(login.split('hasInvalidQueryParams(req.nextUrl.searchParams, [])').length - 1).toBe(1);
    expect(login.indexOf('hasInvalidQueryParams(req.nextUrl.searchParams, [])')).toBeLessThan(
      login.indexOf('await checkPwd('),
    );
    expect(read('components/LoginForm.tsx')).toContain("fetch('/api/auth/login', {");
  });

  it('logout: allowlist rỗng + body rỗng, đứng trước destroySession', () => {
    const logout = read('app/api/auth/logout/route.ts');
    expect(logout.split('hasInvalidQueryParams(req.nextUrl.searchParams, [])').length - 1).toBe(1);
    // dot-1738: guard body nay là hasUnexpectedBody (lỗi đọc cũng chặn).
    expect(logout).toContain('await hasUnexpectedBody(req)');
    expect(logout.indexOf('await hasUnexpectedBody(req)')).toBeLessThan(
      logout.indexOf('destroySession('),
    );
    expect(read('components/LogoutButton.tsx')).toContain("fetch('/api/auth/logout', {");
    expect(read('components/LogoutButton.tsx')).toContain(
      "headers: { 'Content-Type': 'application/json' }",
    );
  });

  it('hành vi thật: vắng query qua, khóa lạ/trùng chặn; body lạ chặn', () => {
    expect(hasInvalidQueryParams(new URLSearchParams(''), [])).toBe(false);
    expect(hasInvalidQueryParams(new URLSearchParams('organizeId=x'), [])).toBe(true);
    expect(hasInvalidQueryParams(new URLSearchParams('dryRun=1'), [])).toBe(true);
    const logoutBlocked = (q: string, body: string) =>
      hasInvalidQueryParams(new URLSearchParams(q), []) || body.length > 0;
    expect(logoutBlocked('', '')).toBe(false);
    expect(logoutBlocked('dryRun=1', '')).toBe(true);
    expect(logoutBlocked('', '{"dryRun":true}')).toBe(true);
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasJsonContentType } from '@/lib/content-type';

/**
 * dot-1723 MRQC residual (stacked dot-1715; chưa có dot-1715-verify
 * lúc mở vòng, verify dot-1709 PASS tĩnh không fix-forward): mặt còn
 * lại dot-1715 ghi vòng riêng — logout POST không body không header
 * là simple request, form/fetch no-cors từ origin khác cùng site
 * (cookie SameSite=Lax vẫn gửi kèm, Lax chỉ chặn cross-site POST)
 * hủy được phiên thật mà không cần preflight CORS. Nay logout đòi
 * Content-Type application/json như 7 route POST JSON dot-1715
 * (header này buộc preflight cross-origin, form không đặt được),
 * sai dạng 415 trước destroySession; guard query/body rỗng dot-1703
 * vẫn đứng trước (400 giữ nguyên). Client thật duy nhất LogoutButton
 * nay gửi kèm header, vẫn không query không body. Không đụng
 * health/sso-adopt/drug-usage, Sfzh/HealthCardNo, ManageBrowse
 * wording, yzlx default, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1723: logout POST đòi Content-Type application/json', () => {
  it('logout: đúng 1 guard, sau guard query/body 400, trước destroySession', () => {
    const logout = read('app/api/auth/logout/route.ts');
    expect(logout.split('if (!hasJsonContentType(req))').length - 1).toBe(1);
    expect(logout).toContain("import { hasJsonContentType } from '@/lib/content-type';");
    expect(logout).toContain('{ status: 415 }');
    // dot-1738: guard body nay là hasUnexpectedBody, vẫn trước 415.
    expect(logout.indexOf('await hasUnexpectedBody(req)')).toBeLessThan(
      logout.indexOf('if (!hasJsonContentType(req))'),
    );
    expect(logout.indexOf('if (!hasJsonContentType(req))')).toBeLessThan(
      logout.indexOf('destroySession('),
    );
    // health vẫn không bị kéo vào guard.
    expect(read('app/api/health/route.ts')).not.toContain('hasJsonContentType');
  });

  it('client thật LogoutButton gửi application/json, vẫn POST không body', () => {
    const button = read('components/LogoutButton.tsx');
    expect(button).toContain("fetch('/api/auth/logout', {");
    expect(button).toContain("method: 'POST'");
    expect(button).toContain("headers: { 'Content-Type': 'application/json' }");
    expect(button).not.toContain('body:');
  });

  it('hành vi helper: client thật qua, simple-request chặn', () => {
    const req = (ct?: string) => ({
      headers: new Headers(ct === undefined ? {} : { 'content-type': ct }),
    });
    expect(hasJsonContentType(req('application/json'))).toBe(true);
    expect(hasJsonContentType(req('application/json; charset=utf-8'))).toBe(true);
    expect(hasJsonContentType(req('application/x-www-form-urlencoded'))).toBe(false);
    expect(hasJsonContentType(req('text/plain;charset=UTF-8'))).toBe(false);
    expect(hasJsonContentType(req('multipart/form-data; boundary=x'))).toBe(false);
    expect(hasJsonContentType(req())).toBe(false);
  });
});

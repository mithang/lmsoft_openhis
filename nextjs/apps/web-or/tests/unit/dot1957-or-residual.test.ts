import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  resolveAdoptNextPath,
  resolveLoginNextPath,
  resolveSafeNextPath,
} from '@/lib/safe-next';

/**
 * dot-1957 OR residual (stacked dot-1946 95b7e0545, base V2.2
 * 544f734ca). Residual header/redirect thật còn lại:
 * - Đích trang login dạng hoa/thường lẫn (/LOGIN, /Login/,
 *   /%4cOGIN) lọt so khớp phân biệt hoa-thường dot-1939 —
 *   middleware chỉ nhận /login thường là route công khai nên
 *   /LOGIN chưa login bị rewrite sang form kèm
 *   x-login-next=/LOGIN (có cookie SSO thì adopt 302 đích đó),
 *   đăng nhập xong push/302 về /LOGIN không có route (chỉ có thư
 *   mục login thường) -> 404 thay vì /. Fix: nhận diện trang
 *   login không phân biệt hoa-thường, fail-closed về /, không
 *   trim, không fallback query; đích khác vẫn nguyên văn.
 * - Header nội bộ x-adopt-next không bị middleware xóa như
 *   x-login-next (dot-1923) — gọi thẳng
 *   /api/auth/sso-adopt?next=/lich-mo kèm header giả
 *   x-adopt-next=/phong-mo thì header thắng query, trái luật
 *   "?next= là fallback cho gọi trực tiếp". Fix: xóa cả hai
 *   header nội bộ trước khi quyết nhánh; chỉ giá trị middleware
 *   gắn ở nhánh adopt (set sau delete) mới tới route adopt.
 * Rà còn lại: query trùng đã đóng dot-1946 (dashboard/nguoi-dung
 * giá trị đầu, BFF/login searchParams.get/[0]); applied filter
 * dot-1933 + Users/Staff/DrugUsage; race seq GridPanel/
 * ChargeItemSearch/DrugUsageDictionary, Users/Staff đang tải
 * controls unmount, PatientSearch/LoginForm submit disabled khi
 * loading; env URL/AppId/tài khoản trim, secret/mật khẩu
 * (BFF_SESSION_SECRET/REDIS_PASSWORD/SVC_NEXTJS_PASSWORD, mật
 * khẩu LoginForm) không trim — không residual chứng minh được
 * khác. Không chạm Shell.tsx/HO71/users.ts/or-api.ts/session.ts,
 * Lưu mẫu phí/BedCode, svcOrganizeId fallback, foldText trùng;
 * không probe GetNewFieldUniqueValueDB.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1957 OR residual — header nội bộ + đích login hoa/thường', () => {
  it('mọi dạng hoa/thường của đích trang login đều fail-closed về /', () => {
    expect(resolveSafeNextPath('/LOGIN')).toBe('/');
    expect(resolveSafeNextPath('/Login/')).toBe('/');
    expect(resolveSafeNextPath('/lOgIn//')).toBe('/');
    expect(resolveSafeNextPath('/%4cOGIN')).toBe('/');
    expect(resolveSafeNextPath('/LOGIN?next=/lich-mo')).toBe('/');
    expect(resolveSafeNextPath('/./LOGIN')).toBe('/');
    // Header đích login hoa vẫn thắng query nhưng fail-closed,
    // không fallback query (luật dot-1911/1939 giữ nguyên).
    expect(resolveLoginNextPath('/LOGIN', '/lich-mo')).toBe('/');
    expect(resolveAdoptNextPath('/Login/', '/lich-mo')).toBe('/');
    expect(resolveLoginNextPath('', '/LOGIN')).toBe('/');
  });

  it('đích thật khác không bị nới/chặn oan, đệm khoảng trắng vẫn từ chối', () => {
    expect(resolveSafeNextPath('/lich-mo')).toBe('/lich-mo');
    expect(resolveSafeNextPath('/login-history')).toBe('/login-history');
    expect(resolveSafeNextPath('/LOGIN-history')).toBe('/LOGIN-history');
    expect(resolveSafeNextPath(' /LOGIN')).toBe('/');
    expect(resolveSafeNextPath('//evil.example')).toBe('/');
    expect(resolveSafeNextPath('/login/')).toBe('/');
  });

  it('needle middleware: xóa cả hai header nội bộ trước mọi nhánh, adopt set sau delete', () => {
    const mw = read('src/middleware.ts');
    expect(mw).toContain("requestHeaders.delete('x-login-next');");
    expect(mw).toContain("requestHeaders.delete('x-adopt-next');");
    expect(mw).toContain("requestHeaders.set('x-adopt-next', target);");
    expect(mw).toContain("requestHeaders.set('x-login-next', target);");
    // Delete phải đứng trước nhánh công khai/adopt để header giả
    // không tới được route adopt khi gọi thẳng, còn set ở nhánh
    // adopt (sau delete) vẫn mang deep link thật.
    const del = mw.indexOf("requestHeaders.delete('x-adopt-next');");
    const pub = mw.indexOf("pathname === '/login'");
    const set = mw.indexOf("requestHeaders.set('x-adopt-next', target);");
    expect(del).toBeGreaterThan(-1);
    expect(del).toBeLessThan(pub);
    expect(pub).toBeLessThan(set);
    // Route adopt vẫn đọc header trước, ?next= fallback như cũ.
    const route = read('src/app/api/auth/sso-adopt/route.ts');
    expect(route).toContain("req.headers.get('x-adopt-next'),");
    expect(route).toContain("req.nextUrl.searchParams.get('next'),");
  });

  it('needle safe-next: luật login thường dot-1939 nguyên + bản không phân biệt hoa-thường', () => {
    const safeNext = read('src/lib/safe-next.ts');
    expect(safeNext).toContain('if (/^\\/login\\/*$/.test(decoded)) return');
    expect(safeNext).toContain('if (/^\\/login\\/*$/i.test(decoded)) return');
  });

  it('mật khẩu/secret không trim không nới', () => {
    const loginForm = read('src/components/LoginForm.tsx');
    expect(loginForm).toContain('body: JSON.stringify({ username: username.trim(), password }),');
    expect(loginForm).not.toContain('password.trim()');
    const env = read('src/lib/env.ts');
    expect(env).toContain("return process.env.BFF_SESSION_SECRET || 'dev-only-change-me';");
    expect(env).toContain("return process.env.REDIS_PASSWORD || '';");
    expect(env).toContain('const v = process.env.SVC_NEXTJS_PASSWORD;');
    expect(env).not.toContain('SVC_NEXTJS_PASSWORD?.trim()');
    expect(env).not.toContain('REDIS_PASSWORD?.trim()');
    expect(env).not.toContain('BFF_SESSION_SECRET?.trim()');
  });
});

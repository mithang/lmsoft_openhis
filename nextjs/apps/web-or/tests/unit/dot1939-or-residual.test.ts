import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  resolveAdoptNextPath,
  resolveLoginNextPath,
  resolveSafeNextPath,
} from '@/lib/safe-next';

/**
 * dot-1939 OR residual (stacked dot-1933 c90636cb0, base V2.2
 * 544f734ca; dot-1923-verify PASS, edge mục Residual). Gõ tay
 * `/login/` khi chưa login: pathname khác `/login` nên middleware
 * dot-1923 gắn `x-login-next=/login/`, đăng nhập xong LoginForm push
 * về trang login lại dù session đã hợp lệ (bản cũ trước dot-1923 rơi
 * về `/` cho riêng edge này). Cùng lớp: `?next=/login`,
 * `/login?next=...`, mã hoá `/%6cogin`, `/login%2f`, dot-segment
 * `/./login`, `/x/../login/`. Fix tối thiểu ở resolveSafeNextPath
 * (mọi caller LoginForm/adopt/requireOperator dùng chung): pathname
 * đã chuẩn hoá/giải mã là trang login (kèm `/` cuối tuỳ ý) ->
 * fail-closed `/`, không trim thành hợp lệ, không fallback query
 * (luật dot-1852/1911 giữ nguyên); đích thật trả nguyên văn.
 * Rà còn lại: applied filter/pagination đã tách ở GridPanel/
 * ChargeItemSearch (dot-1933) + Users/Staff/DrugUsage, race seq ở
 * GridPanel/ChargeItemSearch/DrugUsageDictionary, Users/Staff đang
 * tải thì controls unmount (không phát load thứ hai), PatientSearch
 * nút submit disabled khi loading — không residual chứng minh được
 * khác. Không chạm Shell.tsx/HO71/users.ts/or-api.ts/session.ts,
 * Lưu mẫu phí/BedCode, svcOrganizeId fallback, foldText trùng;
 * không probe GetNewFieldUniqueValueDB; mật khẩu không trim.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1939 OR residual — đích tự quay trang login fail-closed', () => {
  it('mọi dạng đích trang login đều về /', () => {
    expect(resolveSafeNextPath('/login')).toBe('/');
    expect(resolveSafeNextPath('/login/')).toBe('/');
    expect(resolveSafeNextPath('/login//')).toBe('/');
    expect(resolveSafeNextPath('/login?next=/lich-mo')).toBe('/');
    expect(resolveSafeNextPath('/login/#x')).toBe('/');
    expect(resolveSafeNextPath('/%6cogin')).toBe('/');
    expect(resolveSafeNextPath('/login%2f')).toBe('/');
    expect(resolveSafeNextPath('/./login')).toBe('/');
    expect(resolveSafeNextPath('/x/../login/')).toBe('/');
  });

  it('header đích login thắng query nhưng fail-closed, không fallback', () => {
    expect(resolveLoginNextPath('/login/', '/lich-mo')).toBe('/');
    expect(resolveLoginNextPath('', '/login/')).toBe('/');
    expect(resolveAdoptNextPath('/login', '/lich-mo')).toBe('/');
    // Header rỗng/toàn khoảng trắng vẫn fallback như dot-1911.
    expect(resolveLoginNextPath('   ', '/lich-mo')).toBe('/lich-mo');
  });

  it('đích thật giữ nguyên văn, luật cũ không nới', () => {
    expect(resolveSafeNextPath('/')).toBe('/');
    expect(resolveSafeNextPath('/lich-mo')).toBe('/lich-mo');
    expect(resolveSafeNextPath('/phong-mo?x=1')).toBe('/phong-mo?x=1');
    expect(resolveSafeNextPath('/login-history')).toBe('/login-history');
    expect(resolveSafeNextPath('/lich%2dmo')).toBe('/lich%2dmo');
    expect(resolveSafeNextPath(' /login')).toBe('/');
    expect(resolveSafeNextPath('//evil.example')).toBe('/');
    expect(resolveSafeNextPath('https://evil.example')).toBe('/');
  });

  it('needle: chỉ so pathname chuẩn hoá, mật khẩu LoginForm không trim', () => {
    const safeNext = read('src/lib/safe-next.ts');
    expect(safeNext).toContain("pathname = new URL(next, 'http://or.invalid').pathname;");
    expect(safeNext).toContain('decoded = decodeURIComponent(pathname);');
    expect(safeNext).toContain('if (/^\\/login\\/*$/.test(decoded)) return');
    const loginForm = read('src/components/LoginForm.tsx');
    expect(loginForm).toContain('body: JSON.stringify({ username: username.trim(), password }),');
    expect(loginForm).not.toContain('password.trim()');
    expect(loginForm).toContain(
      "router.push(resolveSafeNextPath(initialNext ?? searchParams.get('next')));",
    );
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveSafeNextPath, resolveSsoLoginUrl } from '@/lib/safe-next';

/**
 * dot-1885 OR residual (stacked dot-1879 d31eb40b4, base V2.2
 * 544f734ca; dot-1879-verify-report PASS, fix-forward tùy chọn duy
 * nhất được verify chỉ định):
 * - NEXT_PUBLIC_SSO_URL ở LoginForm chưa trim (bản sao sót trim env
 *   server dot-1879 trong lib/env; ssoUrl() server không có consumer
 *   nên link SSO thật chưa hưởng fix): env đệm khoảng trắng qua `??`
 *   rồi href `${SSO_URL}/Login/Index` hỏng oan, env rỗng/toàn khoảng
 *   trắng không về mặc định, `/` cuối thành `//Login/Index`.
 * - Fix: helper thuần resolveSsoLoginUrl (lib/safe-next, client dùng
 *   được như resolveSafeNextPath dot-1852): trim, trắng/rỗng/thiếu =
 *   mặc định cũ http://127.0.0.1:5208, strip `/` cuối như lib/env.
 * Không chạm users.ts/or-api.ts/baseapi.ts/Shell/HO71/allowlist/
 * backend, Lưu mẫu phí/BedCode write, svcOrganizeId fallback,
 * foldText trùng; không probe GetNewFieldUniqueValueDB.
 * Payload/key/endpoint nguyên (chỉ href link đăng nhập chung).
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1885 OR residual', () => {
  it('NEXT_PUBLIC_SSO_URL trim, trắng/rỗng/thiếu về mặc định, strip / cuối', () => {
    const form = read('src/components/LoginForm.tsx');
    // LoginForm phải đi qua helper, không còn đọc env trần với `??`.
    expect(form).toContain(
      'const SSO_URL = resolveSsoLoginUrl(process.env.NEXT_PUBLIC_SSO_URL);',
    );
    expect(form).toContain('href={`${SSO_URL}/Login/Index`}');
    // Needle âm: chỉ đọc LoginForm (chuỗi này nằm trong file test,
    // không nằm trong LoginForm) — không tự hủy, kiểm count = 0.
    const rawEnv = "process.env.NEXT_PUBLIC_SSO_URL ?? 'http://127.0.0.1:5208'";
    expect(form.split(rawEnv).length - 1).toBe(0);

    // Giá trị thật không đệm giữ nguyên; đệm khoảng trắng trim.
    expect(resolveSsoLoginUrl('http://127.0.0.1:5208')).toBe('http://127.0.0.1:5208');
    expect(resolveSsoLoginUrl('  http://127.0.0.1:5208  ')).toBe('http://127.0.0.1:5208');
    expect(resolveSsoLoginUrl('\thttps://sso.example.vn\n')).toBe('https://sso.example.vn');
    // `/` cuối (kể cả nhiều) strip như lib/env, href không thành //Login.
    expect(resolveSsoLoginUrl('http://127.0.0.1:5208/')).toBe('http://127.0.0.1:5208');
    expect(resolveSsoLoginUrl(' http://127.0.0.1:5208/// ')).toBe('http://127.0.0.1:5208');
    expect(`${resolveSsoLoginUrl('http://127.0.0.1:5208/')}/Login/Index`).toBe(
      'http://127.0.0.1:5208/Login/Index',
    );
    // Thiếu/rỗng/toàn khoảng trắng = mặc định cũ (trước đây `??` chỉ
    // bắt thiếu, '   ' thành href '   /Login/Index' hỏng).
    expect(resolveSsoLoginUrl(undefined)).toBe('http://127.0.0.1:5208');
    expect(resolveSsoLoginUrl(null)).toBe('http://127.0.0.1:5208');
    expect(resolveSsoLoginUrl('')).toBe('http://127.0.0.1:5208');
    expect(resolveSsoLoginUrl('   ')).toBe('http://127.0.0.1:5208');
    // Path con thật giữ nguyên (chỉ strip / cuối).
    expect(resolveSsoLoginUrl('https://bv.example.vn/sso/')).toBe('https://bv.example.vn/sso');
  });

  it('resolveSafeNextPath không đổi (helper kề bên trong safe-next)', () => {
    expect(resolveSafeNextPath('/lich-mo')).toBe('/lich-mo');
    expect(resolveSafeNextPath('https://evil.example')).toBe('/');
    expect(resolveSafeNextPath('  ')).toBe('/');
    expect(resolveSafeNextPath(undefined)).toBe('/');
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveLoginNextPath, resolveSafeNextPath } from '@/lib/safe-next';

/**
 * dot-1923 OR residual (stacked dot-1911 5fb2f8173, base V2.2
 * 544f734ca). Rà header/query/env/so khớp đệm trắng còn lại: env
 * sạch như dot-1911 ghi (6 URL envUrl, NEXT_PUBLIC_SSO_URL,
 * OR_E2E_BASE_URL, BASE_API_APP_ID/SVC_NEXTJS_ACCOUNT trim, NODE_ENV
 * trim+lower; secret/mật khẩu nguyên văn không trim), query các route
 * đã trim qua zod/helper (keyword/yplx/order/zyh/djzt/ngày), header
 * x-adopt-next đã đóng dot-1911.
 * Residual thật ở header/deep-link: chưa có session BFF và không có
 * cookie SSO, middleware rewrite deep link sang /login KHÔNG mang
 * đích (chỉ đường adopt có cookie SSO mới giữ đích qua x-adopt-next
 * từ dot-91) -> LoginForm thấy `?next=` vắng, đăng nhập xong rơi về
 * `/` mất deep link oan. Cùng lớp ở lớp 2: cookie session có mặt
 * nhưng phiên hết hạn, requireOperator redirect /login trần.
 * Fix: middleware gắn header nội bộ `x-login-next` = pathname+search
 * khi rewrite /login và cho page có cookie session; header client tự
 * gửi bị xóa/ghi đè ở mọi nhánh nên vào thẳng /login?next=... vẫn
 * dùng query như cũ. Trang /login giải đích bằng resolveLoginNextPath
 * (header thắng query của URL gốc, header rỗng/toàn khoảng trắng mới
 * fallback query, đích đệm khoảng trắng/xấu -> `/` fail-closed như
 * dot-1852/1911, không trim thành hợp lệ, không fallback khi header
 * có nội dung nhưng xấu). requireOperator redirect
 * /login?next=<đích đã qua resolveSafeNextPath>.
 * Không chạm Shell.tsx/HO71/users.ts/or-api.ts/baseapi.ts/allowlist/
 * backend, Lưu mẫu phí/BedCode, svcOrganizeId fallback, foldText
 * trùng; không probe GetNewFieldUniqueValueDB. Secret không trim.
 * Payload/key/endpoint nguyên.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1923 OR residual', () => {
  it('header x-login-next giữ deep link, thắng query của URL gốc', () => {
    expect(resolveLoginNextPath('/lich-mo', null)).toBe('/lich-mo');
    expect(resolveLoginNextPath('/lich-mo?x=1', '/phong-mo')).toBe('/lich-mo?x=1');
    expect(resolveLoginNextPath('/', '/lich-mo')).toBe('/');
    // Vào thẳng /login?next=...: header vắng -> query như cũ.
    expect(resolveLoginNextPath(null, '/lich-mo')).toBe('/lich-mo');
    expect(resolveLoginNextPath(undefined, '/phong-mo?x=1')).toBe('/phong-mo?x=1');
  });

  it('header rỗng/toàn khoảng trắng không che fallback ?next=', () => {
    expect(resolveLoginNextPath('', '/lich-mo')).toBe('/lich-mo');
    expect(resolveLoginNextPath('   ', '/lich-mo')).toBe('/lich-mo');
    expect(resolveLoginNextPath('\t\n', '/phong-mo')).toBe('/phong-mo');
    expect(resolveLoginNextPath('', null)).toBe('/');
    expect(resolveLoginNextPath('  ', '//evil.example')).toBe('/');
  });

  it('đích đệm khoảng trắng/xấu fail-closed, không nới dot-1852/1911', () => {
    // Không trim thành hợp lệ, không fallback sang query hợp lệ.
    expect(resolveLoginNextPath(' /lich-mo ', '/phong-mo')).toBe('/');
    expect(resolveLoginNextPath('/lich mo', '/phong-mo')).toBe('/');
    expect(resolveLoginNextPath('//evil.example', '/lich-mo')).toBe('/');
    expect(resolveLoginNextPath('https://evil.example/', '/lich-mo')).toBe('/');
    expect(resolveLoginNextPath(null, 'https://evil.example/')).toBe('/');
    expect(resolveSafeNextPath('/lich-mo')).toBe('/lich-mo');
    expect(resolveSafeNextPath(' /lich-mo')).toBe('/');
  });

  it('middleware gắn/xóa x-login-next, hết rewrite /login trần', () => {
    const mw = read('src/middleware.ts');
    // Header giả từ client bị xóa trước khi quyết định nhánh.
    expect(mw).toContain("requestHeaders.delete('x-login-next');");
    // Rewrite /login khi không có cookie SSO mang theo deep link.
    expect(mw).toContain("requestHeaders.set('x-login-next', target);");
    expect(mw).toContain("return NextResponse.rewrite(new URL('/login', req.url), {");
    expect(mw).not.toContain("return NextResponse.rewrite(new URL('/login', req.url));");
    // Đường adopt giữ nguyên header riêng.
    expect(mw).toContain("requestHeaders.set('x-adopt-next', target);");
  });

  it('trang login + LoginForm + requireOperator dùng đích đã giải', () => {
    const page = read('src/app/login/page.tsx');
    expect(page).toContain("import { resolveLoginNextPath } from '@/lib/safe-next';");
    expect(page).toContain("(await headers()).get('x-login-next')");
    expect(page).toContain('<LoginForm initialNext={initialNext} />');

    const form = read('src/components/LoginForm.tsx');
    expect(form).toContain(
      "router.push(resolveSafeNextPath(initialNext ?? searchParams.get('next')))",
    );
    expect(form).not.toContain("router.push(searchParams.get('next')");
    // Mật khẩu nguyên văn, không trim.
    expect(form).toContain('username: username.trim(), password');
    expect(form).not.toContain('password.trim()');

    const guard = read('src/lib/require-operator.ts');
    expect(guard).toContain(
      "const target = resolveSafeNextPath((await headers()).get('x-login-next'));",
    );
    expect(guard).toContain(
      "redirect(target === '/' ? '/login' : `/login?next=${encodeURIComponent(target)}`);",
    );
    expect(guard).not.toContain("redirect('/login');");
  });
});

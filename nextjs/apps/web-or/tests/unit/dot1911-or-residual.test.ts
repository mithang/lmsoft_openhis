import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveAdoptNextPath, resolveSafeNextPath } from '@/lib/safe-next';

/**
 * dot-1911 OR residual (stacked dot-1902 7d45e8449, base V2.2
 * 544f734ca; verify dot-1902 CONDITIONAL xuất hiện trước commit:
 * fix-forward bắt buộc needle stale dot223 name:'ysgh' count=0 ->
 * catalogField({ name: 'ysgh', ..., required: true trong chính
 * dot223-required-fields.test.ts, không nới khóa).
 * Rà env/config trần còn lại: 6 URL qua envUrl (dot-1894),
 * NEXT_PUBLIC_SSO_URL qua resolveSsoLoginUrl (dot-1885/1894),
 * OR_E2E_BASE_URL trim/strip (dot-1894), BASE_API_APP_ID +
 * SVC_NEXTJS_ACCOUNT trim (dot-1879), NODE_ENV trim/lower
 * (dot-1902); không còn cờ boolean env nào khác; secret/mật khẩu
 * (BFF_SESSION_SECRET/REDIS_PASSWORD/SVC_NEXTJS_PASSWORD/
 * OR_E2E_PASSWORD) giữ nguyên văn, không trim.
 * Residual thật ở header/redirect: route sso-adopt chọn đích bằng
 * `headers.get('x-adopt-next') ?? searchParams.get('next')` — header
 * rỗng/toàn khoảng trắng (Headers/HTTP chuẩn hóa khoảng trắng bao
 * thành '') không null nên che mất fallback `?next=` thật, deep link
 * rơi về `/` (hoặc /login?next=%2F) oan. Chỉ header vắng/rỗng/toàn
 * khoảng trắng mới fallback; header có nội dung vẫn thắng và truyền
 * nguyên văn qua resolveSafeNextPath (đệm khoảng trắng vẫn từ chối
 * như dot-1852, đích xấu không fallback sang query).
 * Không chạm users.ts/or-api.ts/baseapi.ts/Shell/HO71/allowlist/
 * backend, Lưu mẫu phí/BedCode, svcOrganizeId fallback, foldText
 * trùng; không probe GetNewFieldUniqueValueDB.
 * Payload/key/endpoint nguyên.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1911 OR residual', () => {
  it('header x-adopt-next rỗng/toàn khoảng trắng không che fallback ?next=', () => {
    expect(resolveAdoptNextPath('', '/lich-mo')).toBe('/lich-mo');
    expect(resolveAdoptNextPath('   ', '/lich-mo')).toBe('/lich-mo');
    expect(resolveAdoptNextPath('\t\n', '/phong-mo?x=1')).toBe('/phong-mo?x=1');
    // Vắng header: fallback như cũ.
    expect(resolveAdoptNextPath(null, '/lich-mo')).toBe('/lich-mo');
    expect(resolveAdoptNextPath(undefined, '/lich-mo')).toBe('/lich-mo');
    // Không có đích nào / đích query xấu: vẫn `/` như cũ.
    expect(resolveAdoptNextPath('', null)).toBe('/');
    expect(resolveAdoptNextPath('', '')).toBe('/');
    expect(resolveAdoptNextPath('  ', '//evil.example')).toBe('/');
    expect(resolveAdoptNextPath('', 'https://evil.example/')).toBe('/');
  });

  it('header có nội dung vẫn thắng nguyên văn, không nới luật dot-1852', () => {
    expect(resolveAdoptNextPath('/phong-mo', '/lich-mo')).toBe('/phong-mo');
    expect(resolveAdoptNextPath('/', '/lich-mo')).toBe('/');
    // Đệm khoảng trắng quanh đích thật: KHÔNG trim thành hợp lệ,
    // KHÔNG fallback sang query — từ chối về `/` như trước.
    expect(resolveAdoptNextPath(' /phong-mo ', '/lich-mo')).toBe('/');
    expect(resolveAdoptNextPath('/phong mo', '/lich-mo')).toBe('/');
    // Đích header xấu: không fallback sang query hợp lệ.
    expect(resolveAdoptNextPath('//evil.example', '/lich-mo')).toBe('/');
    expect(resolveAdoptNextPath('https://evil.example/', '/lich-mo')).toBe('/');
    // Helper kề bên không đổi.
    expect(resolveSafeNextPath('/lich-mo')).toBe('/lich-mo');
    expect(resolveSafeNextPath(' /lich-mo')).toBe('/');
  });

  it('route sso-adopt dùng helper mới, hết dạng ?? che fallback', () => {
    const route = read('src/app/api/auth/sso-adopt/route.ts');
    expect(route).toContain("import { resolveAdoptNextPath } from '@/lib/safe-next';");
    expect(route).toContain('const target = resolveAdoptNextPath(');
    expect(route).toContain("req.headers.get('x-adopt-next'),");
    expect(route).toContain("req.nextUrl.searchParams.get('next'),");
    expect(route).not.toContain("req.headers.get('x-adopt-next') ??");
    const safeNext = read('src/lib/safe-next.ts');
    expect(safeNext).toContain(
      'return resolveSafeNextPath(headerNext?.trim() ? headerNext : queryNext);',
    );
  });
});

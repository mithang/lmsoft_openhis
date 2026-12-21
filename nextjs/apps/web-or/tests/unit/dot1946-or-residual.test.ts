import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveSafeNextPath } from '@/lib/safe-next';

/**
 * dot-1946 OR residual (stacked dot-1939 02ded5168, base V2.2
 * 544f734ca). Residual query/dedupe thật còn lại:
 * - Dashboard khai searchParams q/page/yplx là string trần, nhưng
 *   query trùng (?q=a&q=b) Next trả string[] (trang /login đã khai
 *   string | string[] và lấy [0]) -> (sp.q ?? '').trim() /
 *   (sp.yplx ?? '').trim() ném TypeError 500 cả trang,
 *   ?page=2&page=3 qua Number(array) = NaN rơi về trang 1. Fix:
 *   khai đúng type + firstParam lấy giá trị đầu như
 *   searchParams.get ở BFF; trim/yplx 1-2/clamp trang giữ nguyên.
 * - GET /api/nguoi-dung dùng Object.fromEntries(entries) lấy giá
 *   trị CUỐI khi query trùng (?keyword=a&keyword=b -> b,
 *   ?order=asc&order=desc -> desc), lệch mọi route BFF khác dùng
 *   searchParams.get (giá trị ĐẦU). Fix: dedupe giá trị đầu,
 *   chuẩn hóa order dot-1805 + zod schema giữ nguyên.
 * Rà còn lại: applied filter/pagination đã tách dot-1933 +
 * Users/Staff/DrugUsage; race seq GridPanel/ChargeItemSearch/
 * DrugUsageDictionary, Users/Staff đang tải controls unmount,
 * PatientSearch/LoginForm nút submit disabled khi loading
 * (AppButton disabled || loading); header x-login-next bị xóa/
 * ghi đè mọi nhánh middleware, x-adopt-next chỉ route adopt đọc
 * và vẫn qua resolveSafeNextPath fail-closed; env URL/AppId trim,
 * secret/mật khẩu (BFF_SESSION_SECRET/REDIS_PASSWORD/
 * SVC_NEXTJS_PASSWORD, mật khẩu LoginForm) không trim — không
 * residual chứng minh được khác. Không chạm Shell.tsx/HO71/
 * users.ts/or-api.ts/session.ts, Lưu mẫu phí/BedCode,
 * svcOrganizeId fallback, foldText trùng; không probe
 * GetNewFieldUniqueValueDB.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1946 OR residual — query trùng dedupe giá trị đầu', () => {
  it('ngữ nghĩa giá trị đầu khớp searchParams.get / login [0]', () => {
    const u = new URLSearchParams('keyword=a&keyword=b&order=asc&order=desc');
    const rawQuery: Record<string, string> = {};
    for (const [key, value] of u.entries()) {
      if (!(key in rawQuery)) rawQuery[key] = value;
    }
    expect(rawQuery).toEqual({ keyword: 'a', order: 'asc' });
    expect(rawQuery.keyword).toBe(u.get('keyword'));
    const firstParam = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
    expect(firstParam(['thuoc', 'khac'])).toBe('thuoc');
    expect(firstParam(['2', '3'])).toBe('2');
    expect(firstParam('1')).toBe('1');
    expect(firstParam(undefined)).toBeUndefined();
    // Giá trị đầu vẫn qua trim/yplx như cũ, không nới.
    expect((firstParam([' 1 ', '2']) ?? '').trim()).toBe('1');
  });

  it('needle dashboard: khai string[] + firstParam, hết crash trim', () => {
    const page = read('src/app/page.tsx');
    expect(page).toContain(
      'searchParams: Promise<{ q?: string | string[]; page?: string | string[]; yplx?: string | string[] }>;',
    );
    expect(page).toContain(
      'const firstParam = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);',
    );
    expect(page).toContain(
      'const sp = { q: firstParam(rawSp.q), page: firstParam(rawSp.page), yplx: firstParam(rawSp.yplx) };',
    );
    expect(page).not.toContain('const sp = await searchParams;');
    // Luật cũ giữ nguyên sau chuẩn hóa.
    expect(page).toContain("const q = (sp.q ?? '').trim();");
    expect(page).toContain("const rawYplx = (sp.yplx ?? '').trim();");
    // dot-2140: needle cu Number(sp.page ?? '1') da bi intParamOf thay
    // (Number tran nhan 0x10/1e2/1.5/Infinity thanh trang gia) — khoa
    // ban that chat hon: chi nguyen thap phan qua, con lai fallback 1.
    expect(page).toContain('const page = Math.max(1, intParamOf(sp.page, 1) || 1);');
    expect(page).not.toContain('Number(sp.page');
    // Tiền lệ trang login lấy [0] còn nguyên.
    const login = read('src/app/login/page.tsx');
    expect(login).toContain('const queryNext = Array.isArray(sp.next) ? sp.next[0] : sp.next;');
  });

  it('needle nguoi-dung: dedupe đầu, order dot-1805 + zod nguyên', () => {
    const route = read('src/app/api/nguoi-dung/route.ts');
    expect(route).not.toContain('Object.fromEntries(req.nextUrl.searchParams.entries())');
    expect(route).toContain('if (!(key in rawQuery)) rawQuery[key] = value;');
    expect(route).toContain('rawQuery.order = rawQuery.order.trim().toLowerCase();');
    expect(route).toContain('const parsed = QuerySchema.safeParse(rawQuery);');
  });

  it('redirect fail-closed + mật khẩu không trim không nới', () => {
    expect(resolveSafeNextPath('/login/')).toBe('/');
    expect(resolveSafeNextPath('//evil.example')).toBe('/');
    expect(resolveSafeNextPath('/lich-mo')).toBe('/lich-mo');
    const loginForm = read('src/components/LoginForm.tsx');
    expect(loginForm).toContain('body: JSON.stringify({ username: username.trim(), password }),');
    expect(loginForm).not.toContain('password.trim()');
    const env = read('src/lib/env.ts');
    expect(env).toContain("return process.env.BFF_SESSION_SECRET || 'dev-only-change-me';");
    expect(env).toContain('const v = process.env.SVC_NEXTJS_PASSWORD;');
    expect(env).not.toContain('SVC_NEXTJS_PASSWORD?.trim()');
  });
});

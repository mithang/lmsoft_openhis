import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pickOrganizeId, resolveOrganizeId, resolveTopOrganizeId } from '@/lib/catalog';
import { createSession, getSession, normalizeSessionOperator, sessionCookieHeader } from '@/lib/session';
import { normalizeOperator, ssoRedisKey } from '@/lib/sso-adopt';
import { baseApiAppId, baseApiUrl, settApiUrl, svcNextjsAccount, svcNextjsPassword } from '@/lib/env';
import { buildSysUserPageBody, resolveUserOrganizeId } from '@/lib/users';
import { buildChargeItemPageQuery, pageOffset, parsePageParams, toCatalogPage } from '@/lib/manage-api';
import { RegistrationListSchema } from '@/lib/settapi';
import { buildPersonalPasswordPayload } from '@/lib/hosp-api';
import { emptySectionPrintNote, hasPrintableData, printSectionClassName, shouldShowPrintButton } from '@/lib/print';
import { nextNoticeIndex } from '@/lib/waiting-room';
import { latestNotices } from '@/lib/hospital-notices';
import { blockKindExplainer, blockKindLabel, findBlocked } from '@/lib/blocked';

/**
 * dot-1651 Sett residual (stacked dot-1637 25b33ec98, base V2.2 544f734ca):
 * 1) OrganizeId/identity toàn khoảng trắng qua guard ??/truthy: route Sett
 *    gửi OrganizeId "   "/"" dù organizeId thật có, Shell hiện trắng, role
 *    [" "] chặn enrich menu, chon-co-so lấy org đầu tiên làm cơ sở giả.
 * 2) Env URL/AppId/account trắng qua guard thiếu cấu hình.
 * 3) total/pagination/offset/limit Infinity-âm-lẻ thành tổng giả/JSON null/
 *    pagination hỏng xuống gốc.
 * 4) Pure print/waiting/notices/blocked số hỏng thành in/tin/nhãn giả.
 * 5) Cookie session/SSO trắng chặn adopt; session cookie header id lạ/
 *    expiresAt Infinity thành Max-Age hỏng/chèn thuộc tính.
 * Không đổi payload tiền/ghi: org/user thật giữ nguyên giá trị (chỉ trim),
 * ưu tiên top/organize từng luồng giữ như cũ.
 * Residual chỉ ghi, không tự quyết: schema allowlist, manual selector
 * existence/readonly, formatCellValue package.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1651 OrganizeId/identity trắng fail-closed, thật giữ nguyên', () => {
  it('pick/resolve: trắng bỏ qua, fallback đúng ưu tiên từng luồng', () => {
    expect(pickOrganizeId('   ', ' org-1 ')).toBe('org-1');
    expect(pickOrganizeId(null, {}, [])).toBe('');
    expect(resolveTopOrganizeId({ topOrganizeId: '  ', organizeId: 'org-2' })).toBe('org-2');
    expect(resolveTopOrganizeId({ topOrganizeId: ' top ', organizeId: 'org-2' })).toBe('top');
    expect(resolveOrganizeId({ topOrganizeId: 'top', organizeId: '  ' })).toBe('top');
    expect(resolveUserOrganizeId({ topOrganizeId: '', organizeId: 'org-3' })).toBe('org-3');
  });

  it('mọi route Sett/khu dùng resolveTopOrganizeId, không top thô', () => {
    const walk = (dir: string): string[] =>
      readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : e.name === 'route.ts' ? [join(dir, e.name)] : [],
      );
    for (const f of walk('src/app/api')) {
      expect(src(f), f).not.toContain("operator.topOrganizeId ?? ''");
    }
    expect(src('src/app/chon-co-so/page.tsx')).not.toContain('?? orgs[0]');
    expect(src('src/middleware.ts')).toContain("SESSION_COOKIE)?.value?.trim()");
    expect(src('src/middleware.ts')).toContain("SSO_COOKIE)?.value?.trim()");
  });

  it('session/SSO normalize: trắng -> null, list bỏ trắng/trùng, thật trim', () => {
    const op = normalizeSessionOperator({
      userId: ' u1 ',
      userCode: '   ',
      userName: ' A Binh ',
      topOrganizeId: ' ',
      organizeId: ' org-1 ',
      roleIdList: [' ', 'r1', ' r1 ', 'r2'],
    });
    expect(op).toMatchObject({ userId: 'u1', userCode: null, userName: 'A Binh', topOrganizeId: null, organizeId: 'org-1' });
    expect(op.roleIdList).toEqual(['r1', 'r2']);
    const s = createSession({ userCode: ' 000000 ', topOrganizeId: ' org-1 ' });
    expect(getSession(` ${s.id} `)?.userCode).toBe('000000');
    expect(getSession('   ')).toBeNull();
    const sso = normalizeOperator({ UserId: ' ', UserCode: ' 000000 ', RoleIdList: [' '], TopOrganizeId: ' ' });
    expect(sso).toMatchObject({ userId: null, userCode: '000000', topOrganizeId: null });
    expect(sso?.roleIdList).toEqual([]);
    expect(ssoRedisKey(' guid-1 ')).toBe('OHIS:guid-1');
  });

  it('hosp payload: org trắng fallback top thật, user trim, newpwd nguyên', () => {
    const payload = buildPersonalPasswordPayload('abc123', 'tok', {
      organizeId: ' ',
      topOrganizeId: ' org-9 ',
      userCode: ' 000000 ',
      userName: ' ',
    });
    expect(payload).toMatchObject({ OrganizeId: 'org-9', userCode: '000000', userName: '', newpwd: 'abc123' });
  });

  it('session cookie header: id lạ/expires hỏng không chèn/không Max-Age giả', () => {
    // dot-1664 (verify dot-1651 CONDITIONAL): 1ms trôi giữa hai Date.now()
    // làm Max-Age thành 1799 — chấp nhận cả hai, logic clamp không đổi.
    expect(sessionCookieHeader('sid-1', Date.now() + 30 * 60 * 1000)).toMatch(/Max-Age=(1799|1800)(;|$)/);
    expect(sessionCookieHeader('x; Secure', Date.now() + 1000)).toContain('Max-Age=0');
    expect(sessionCookieHeader('sid-1', Infinity)).toContain('Max-Age=0');
    expect(sessionCookieHeader('sid-1', NaN)).not.toContain('NaN');
    expect(sessionCookieHeader('sid-1', Date.now() - 5000)).toContain('Max-Age=0');
  });
});

describe('dot-1651 env trắng = thiếu cấu hình, thật trim', () => {
  it('URL/AppId/account trim; trắng throw/default; password thật không trim', () => {
    const keys = ['BASE_API_URL', 'BASE_API_APP_ID', 'SETT_API_URL', 'SVC_NEXTJS_ACCOUNT', 'SVC_NEXTJS_PASSWORD'] as const;
    const old = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
    try {
      process.env.BASE_API_URL = ' http://127.0.0.1:7001/// ';
      expect(baseApiUrl()).toBe('http://127.0.0.1:7001');
      process.env.BASE_API_URL = '   ';
      expect(() => baseApiUrl()).toThrow('Thiếu cấu hình BASE_API_URL');
      process.env.BASE_API_APP_ID = ' ';
      expect(baseApiAppId()).toBe('HIS.BaseAPI');
      process.env.SETT_API_URL = ' ';
      expect(settApiUrl()).toBe('http://127.0.0.1:7002');
      process.env.SVC_NEXTJS_ACCOUNT = ' svc-nextjs ';
      expect(svcNextjsAccount()).toBe('svc-nextjs');
      process.env.SVC_NEXTJS_PASSWORD = '   ';
      expect(() => svcNextjsPassword()).toThrow('Thiếu cấu hình SVC_NEXTJS_PASSWORD');
      process.env.SVC_NEXTJS_PASSWORD = ' abc123 ';
      expect(svcNextjsPassword()).toBe(' abc123 ');
    } finally {
      for (const k of keys) {
        if (old[k] === undefined) delete process.env[k];
        else process.env[k] = old[k];
      }
    }
  });
});

describe('dot-1651 total/pagination/offset hỏng fail-closed', () => {
  it('users body: offset/limit/keyword/order/org sanitize, thật giữ', () => {
    const body = buildSysUserPageBody(' org-1 ', {
      offset: Infinity,
      limit: 1.5,
      keyword: '  ',
      order: 'desc',
      sort: 'account',
    }) as { OrganizeId: string; Data: Record<string, unknown> };
    expect(body.OrganizeId).toBe('org-1');
    expect(body.Data).toMatchObject({ offset: 0, limit: 20, order: 'desc', queryParams: {} });
    const real = buildSysUserPageBody('org-1', { offset: 40, limit: 1000, keyword: ' a ' }) as {
      Data: Record<string, unknown>;
    };
    expect(real.Data).toMatchObject({ offset: 40, limit: 1000, queryParams: { keyword: 'a' } });
    expect(src('src/lib/users.ts')).toContain('total: z.number().int().nonnegative()');
    expect(src('src/lib/baseapi.ts')).toContain('total: z.number().int().nonnegative()');
  });

  it('registration pagination hỏng bị bỏ, list thật + records thật giữ', () => {
    const bad = RegistrationListSchema.parse({
      list: [{ mzh: 'm1', queno: 0 }],
      pagination: { page: Infinity, rows: -1, records: 1.5, total: 'x' },
    });
    expect(bad.list).toHaveLength(1);
    expect(bad.pagination).toEqual({});
    const real = RegistrationListSchema.parse({ list: [], pagination: { page: 1, rows: 10, records: 0, total: 1 } });
    expect(real.pagination).toMatchObject({ page: 1, rows: 10, records: 0, total: 1 });
    expect(() => RegistrationListSchema.parse({ list: [{ queno: Infinity }] })).toThrow();
  });

  it('manage page pure: Infinity/âm/lẻ/0 không totalPages/offset giả', () => {
    expect(pageOffset(Infinity, 0)).toBe(0);
    expect(pageOffset(3, 20)).toBe(40);
    expect(toCatalogPage(['a'], Infinity, NaN, 0)).toEqual({
      rows: ['a'],
      total: 1,
      page: 1,
      pageSize: 20,
      totalPages: 1,
    });
    expect(toCatalogPage([], 0, 1, 20).totalPages).toBe(1);
    expect(buildChargeItemPageQuery(null as unknown as string, Infinity, Infinity)).toEqual({
      offset: 0,
      limit: 20,
      queryParams: {},
    });
    expect(parsePageParams(null as unknown as URLSearchParams)).toEqual({ page: 1, pageSize: 20 });
  });
});

describe('dot-1651 pure print/waiting/notices/blocked', () => {
  it('print: chỉ count nguyên dương là dữ liệu thật', () => {
    expect(shouldShowPrintButton(null as never)).toBe(false);
    expect(shouldShowPrintButton({ hasData: true, loading: false, error: false })).toBe(true);
    expect(hasPrintableData([0, Infinity, 1.5])).toBe(false);
    expect(hasPrintableData([0, 2])).toBe(true);
    expect(hasPrintableData(null as never)).toBe(false);
    expect(printSectionClassName(NaN)).toBe('print-empty-section');
    expect(printSectionClassName(1)).toBe('');
    expect(emptySectionPrintNote(-1)).not.toBeNull();
    expect(emptySectionPrintNote(1)).toBeNull();
  });

  it('waiting/notices/blocked: index/count/kind hỏng không giả', () => {
    expect(nextNoticeIndex(NaN, 2)).toBe(0);
    expect(nextNoticeIndex(0, Infinity)).toBe(0);
    expect(nextNoticeIndex(1, 2)).toBe(0);
    expect(nextNoticeIndex(0, 2)).toBe(1);
    expect(latestNotices(-1)).toEqual([]);
    expect(latestNotices(0)).toEqual([]);
    expect(latestNotices(1)).toHaveLength(1);
    expect(blockKindLabel('LA' as never)).toContain('Chưa kết nối');
    expect(blockKindExplainer(undefined as never)).toContain('Chưa kết nối');
    expect(findBlocked(' sett-write ')?.id).toBe('sett-write'); // dot-2002: menu đã prune khỏi catalog
    expect(findBlocked('   ')).toBeUndefined();
  });
});

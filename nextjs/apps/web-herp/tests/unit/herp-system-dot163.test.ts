import { describe, expect, it } from 'vitest';
import { buildHerpEnvelope, identityFromOperator } from '@/lib/herp-api';
import { findBlocked } from '@/lib/blocked';

describe('herp system dot-163 — SysConfig/SysLog/SysRole', () => {
  it('không còn blocked herp-system-admin', () => {
    expect(findBlocked('herp-system-admin')).toBeUndefined();
  });

  it('envelope: identity/OrganizeId từ session thắng payload client', () => {
    const identity = identityFromOperator({
      userCode: '000000',
      rygh: '000000',
      userName: 'Admin',
      departmentCode: 'K01',
      staffId: 's1',
    } as never);
    const env = buildHerpEnvelope(
      { keyword: 'x', OrganizeId: 'org-client', userCode: 'hacker', topOrganizeId: 'top-1' },
      'tok',
      identity,
      'org-session',
      new Date(2026, 11, 16, 7, 0, 0),
    );
    expect(env.OrganizeId).toBe('org-session');
    expect(env.userCode).toBe('000000');
    expect(env.keyword).toBe('x');
    // topOrganizeId do BFF inject server-side (lọc Sys_Log) đi qua payload.
    expect(env.topOrganizeId).toBe('top-1');
  });
});

describe('dot-193 sanitize nhật ký Herp', () => {
  it('che secret + bỏ trường thừa OrganizeId/CreateTime', async () => {
    const { sanitizeHerpSysLogGrid } = await import('@/lib/herp-api');
    const g = sanitizeHerpSysLogGrid({ rows: [{ Date: '2026-12-16T01:00:00', Account: '000000', Result: true, Description: 'token=abc', OrganizeId: 'org-1', CreateTime: 'x' }], total: 1, page: 1, records: 1 }) as { rows: Record<string, unknown>[] };
    expect(g.rows[0]).toMatchObject({ Account: '000000', Description: 'token=***' });
    expect(g.rows[0]).not.toHaveProperty('OrganizeId');
    expect(g.rows[0]).not.toHaveProperty('CreateTime');
  });
});

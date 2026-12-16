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

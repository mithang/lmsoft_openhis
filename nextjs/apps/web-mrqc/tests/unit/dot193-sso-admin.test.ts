import { describe, expect, it } from 'vitest';
import { isSsoAdminReadAction, normalizeSysLog } from '@/lib/sso-admin';

describe('dot-193 nhật ký MRQC', () => {
  it('chỉ 2 action đọc, che secret Description', () => {
    expect(isSsoAdminReadAction('GetSysLogGridJson')).toBe(true);
    expect(isSsoAdminReadAction('SubmitRoleForm')).toBe(false);
    expect(normalizeSysLog({ Account: '000000', Description: 'token=abc' }).description).toBe('token=***');
  });
});

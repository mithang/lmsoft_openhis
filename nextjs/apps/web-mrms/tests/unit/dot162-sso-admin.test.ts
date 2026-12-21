import { describe, expect, it } from 'vitest';
import {
  isSsoAdminReadAction, normalizeGrid, normalizeRole, normalizeSysLog, ssoAdminIdentity,
} from '@/lib/sso-admin';

describe('dot-162 sso-admin rút gọn (MRMS)', () => {
  it('chỉ cho phép 2 action đọc SysLog/Role', () => {
    expect(isSsoAdminReadAction('GetSysLogGridJson')).toBe(true);
    expect(isSsoAdminReadAction('GetRoleGridJson')).toBe(true);
    expect(isSsoAdminReadAction('SubmitRoleForm')).toBe(false);
    expect(isSsoAdminReadAction('DeleteRoleForm')).toBe(false);
  });

  it('identity lấy topOrganizeId từ session, fallback organizeId', () => {
    expect(ssoAdminIdentity({ userCode: '000000', topOrganizeId: 'top-1', organizeId: 'org-1' }).topOrganizeId).toBe('top-1');
    expect(ssoAdminIdentity({ userCode: '000000', organizeId: 'org-1' }).topOrganizeId).toBe('org-1');
    expect(ssoAdminIdentity({ userCode: '000000' }).topOrganizeId).toBe('');
  });

  it('normalize SysLog/Role chấp nhận PascalCase backend', () => {
    const log = normalizeSysLog({
      Id: '1', Date: '2026-12-16T01:00:00', Account: '000000', NickName: 'Admin',
      ModuleName: 'Login', Type: 'Login', IPAddress: '127.0.0.1', Result: true, Description: 'ok',
    });
    expect(log).toMatchObject({ id: '1', account: '000000', result: true, ipAddress: '127.0.0.1' });
    const role = normalizeRole({ Id: 'r1', Name: 'Quản trị', Code: 'ADMIN', px: 1, zt: '1' });
    expect(role).toMatchObject({ id: 'r1', name: 'Quản trị', code: 'ADMIN', px: 1, zt: '1' });
  });

  it('normalizeGrid giữ rows/total/page/records, payload thiếu -> lỗi (dot-2163 fail-closed)', () => {
    const g = normalizeGrid({ rows: [{ Id: '1', Account: 'a' }], total: 3, page: 2, records: 41 }, normalizeSysLog);
    expect(g).toMatchObject({ total: 3, page: 2, records: 41 });
    expect(g.rows[0]?.account).toBe('a');
    expect(() => normalizeGrid(null, normalizeRole)).toThrow('không đúng định dạng');
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }, normalizeRole)).toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });

});

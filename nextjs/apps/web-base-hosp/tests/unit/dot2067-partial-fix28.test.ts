import { describe, expect, it } from 'vitest';
import { identityText } from '@/lib/identity-text';
import { normalizeOrg } from '@/lib/orgs';
import { authTypeLabel, normalizeRegApp } from '@/lib/reg-apps';

/**
 * dot-2067 partial fix28 (verify63): identityText base còn nhận
 * 'Infinity'/'NaN' dạng chữ làm mã (CIS/SSO dot-2064 đã chặn);
 * alias đầu rác/trắng không chặn alias thật phía sau.
 */
describe('dot-2067 Base HOSP identity/org/reg-app guard', () => {
  it("identityText: chuỗi 'Infinity'/'NaN' là thiếu, mã thật giữ", () => {
    for (const v of ['Infinity', '-Infinity', '+NaN', ' NaN ']) expect(identityText(v)).toBe('');
    expect(identityText(' KS01 ')).toBe('KS01');
    expect(identityText(0)).toBe('0');
  });

  it('normalizeOrg: OrganizeId/Name rác/trắng lùi alias sau, số vẫn rỗng', () => {
    expect(normalizeOrg({ OrganizeId: ['org-1'], organizeId: 'org-1', Name: '  ', name: 'Benh vien' })).toEqual({
      organizeId: 'org-1',
      name: 'Benh vien',
    });
    expect(normalizeOrg({ OrganizeId: 'Infinity', Name: 'Infinity' })).toEqual({ organizeId: '', name: 'Infinity' });
    expect(normalizeOrg({ OrganizeId: 123, Name: 456 })).toEqual({ organizeId: '', name: '' });
  });

  it('normalizeRegApp: alias rác/trắng lùi sau, authType không hữu hạn/chuỗi lùi AuthType', () => {
    expect(
      normalizeRegApp({
        authId: {},
        AuthId: 'a1',
        appId: '   ',
        AppId: 'CIS',
        appName: true,
        AppName: 'Kham benh',
        domain: ['x'],
        Domain: 'http://localhost/',
        host: ' ',
        Host: 'localhost',
        authType: '2',
        AuthType: 2,
      }),
    ).toEqual({ authId: 'a1', appId: 'CIS', appName: 'Kham benh', domain: 'http://localhost/', host: 'localhost', authType: 2 });
    expect(normalizeRegApp({ appId: 'NaN', authType: Infinity }).appId).toBe('');
    expect(normalizeRegApp({ authType: Infinity }).authType).toBeNull();
    expect(normalizeRegApp({ authType: NaN, AuthType: 1 }).authType).toBe(1);
    expect(authTypeLabel(normalizeRegApp({ authType: Infinity }).authType)).toBe('Không rõ');
  });
});

import { describe, expect, it } from 'vitest';
import { filterOrgs, normalizeOrg, type Org } from '@/lib/orgs';

/**
 * Unit dot-124 #136 — cơ sở y tế (SysOrg/GetOrgList).
 * Fixture = dòng THẬT probe-gate dot-124 (1 dòng, OrganizeId null).
 * KHÔNG gọi mạng.
 */
const ROWS: Org[] = [normalizeOrg({ OrganizeId: null, Name: 'Benh vien Newtouch HIS' })];

describe('normalizeOrg', () => {
  it('giữ nguyên văn dòng thật probe, OrganizeId null → rỗng', () => {
    expect(ROWS[0]).toEqual({ organizeId: '', name: 'Benh vien Newtouch HIS' });
  });
  it('chấp nhận camelCase + null/missing không crash', () => {
    expect(normalizeOrg({ organizeId: 'org-1', name: 'x' })).toEqual({ organizeId: 'org-1', name: 'x' });
    expect(normalizeOrg(null)).toEqual({ organizeId: '', name: '' });
    expect(normalizeOrg({ OrganizeId: 123, Name: 456 })).toEqual({ organizeId: '', name: '' });
  });
});

describe('filterOrgs', () => {
  it('keyword rỗng/trắng trả đủ', () => {
    expect(filterOrgs(ROWS, '')).toHaveLength(1);
    expect(filterOrgs(ROWS, '  ')).toHaveLength(1);
  });
  it('lọc theo tên không phân biệt hoa/thường', () => {
    expect(filterOrgs(ROWS, 'newtouch').map((r) => r.name)).toEqual(['Benh vien Newtouch HIS']);
    expect(filterOrgs(ROWS, 'BENH VIEN')).toHaveLength(1);
  });
  it('không khớp → rỗng', () => {
    expect(filterOrgs(ROWS, 'khong-ton-tai-xyz')).toHaveLength(0);
  });
});

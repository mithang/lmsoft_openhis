import { describe, expect, it } from 'vitest';
import { asArray, filterByKeyword, normalizeGrid, parityEnvelope } from '@/lib/pds-parity';
import { findParityEndpoint, PARITY_ENDPOINTS } from '@/lib/pds-parity-allowlist';

describe('dot-150 pds parity', () => {
  it('envelope lấy OrganizeId/UserCode từ session, không kèm TokenType', () => {
    const env = parityEnvelope({ organizeId: 'org-1', topOrganizeId: 'top-1', userCode: '000000' }, { keyword: 'a' });
    expect(env.AppId).toBe('PDS');
    expect(env.OrganizeId).toBe('org-1');
    expect(env.TopOrganizeId).toBe('top-1');
    expect(env.UserCode).toBe('000000');
    expect(env.keyword).toBe('a');
    expect('TokenType' in env).toBe(false);
    expect(typeof env.Timestamp).toBe('string');
  });

  it('allowlist chứa endpoint parity và chặn endpoint ngoài danh sách', () => {
    expect(findParityEndpoint('/api/AntibioticType/submitForm')?.write).toBe(true);
    expect(findParityEndpoint('/api/Purchase/GetPurchaseGridJson')?.write).toBeUndefined();
    expect(findParityEndpoint('/api/Stock/query')).toBeNull();
    expect(findParityEndpoint('/api/PharmacyDepartment/EmpowermentPharmacyDepartment')).toBeNull();
    expect(PARITY_ENDPOINTS.length).toBeGreaterThanOrEqual(80);
    const paths = PARITY_ENDPOINTS.map((e) => e.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('normalizeGrid/asArray fail-closed (dot-2180); filterByKeyword giữ', () => {
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(normalizeGrid({ rows: [{ a: 1 }], total: 5, records: 9, page: 2 }).records).toBe(9);
    expect(() => normalizeGrid(null)).toThrow('Dữ liệu lưới trả về không đúng định dạng');
    expect(asArray([])).toEqual([]);
    expect(() => asArray(null)).toThrow('Dữ liệu lưới trả về không đúng định dạng');
    const rows = [{ name: 'Aspirin' }, { name: 'Paracetamol' }];
    expect(filterByKeyword(rows, 'asp', ['name'])).toHaveLength(1);
    expect(filterByKeyword(rows, '', ['name'])).toHaveLength(2);
  });
});

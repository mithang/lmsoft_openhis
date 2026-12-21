import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drugDictPageState } from '@/lib/drug-usage-dict';

// dot-2129 (partial-fix83) web-or: DrugUsageDictionary chi kiem !json.data
// roi set thang — spec BFF /api/drug-usage + /api/drug-formulations tra
// data {rows,total,page,records,totalPages} so nguyen (records=total).
// rows khong phai mang/null tung vo render, total am-thap phan-chuoi
// hien tho, HTTP loi kem ok:true van bao tai duoc (mau CIS dot-1619 +
// medicinePageState dot-2105). PDS cung con residual nay nhung dang
// rebuild nen khong cham dot nay.
describe('dot-2129 web-or drugDictPageState (partial-fix83)', () => {
  it('sai shape -> null (component hien loi, khong rong gia)', () => {
    for (const bad of [null, undefined, 5, 'x', [], {}, { rows: null }, { rows: 'x' }, { total: 3 }]) {
      expect(drugDictPageState(bad, 1, 10)).toBeNull();
    }
  });
  // dot-2213: fallback dot-2129 (loc dong rac/lui total/kep page)
  // da bo, fail-closed theo invariant paginate() cua BFF.
  it('dong rac/total hong/page vuot -> null, khong loc/lui/kep', () => {
    expect(drugDictPageState(
      { rows: [null, { yfCode: '1' }], total: 43, page: 2, records: 43, totalPages: 5 }, 1, 10,
    )).toBeNull();
    for (const bad of [-3, 2.5, '43', Number.NaN, Number.POSITIVE_INFINITY, null]) {
      expect(drugDictPageState({ rows: [{ yfCode: '1' }], total: bad, page: 1, records: bad, totalPages: 1 }, 1, 10)).toBeNull();
    }
    expect(drugDictPageState({ rows: [{}, {}], total: 1, page: 1, records: 0, totalPages: 1 }, 1, 10)).toBeNull();
    expect(drugDictPageState({ rows: [], total: 25, page: 99, records: 25, totalPages: 3 }, 1, 10)).toBeNull();
    expect(drugDictPageState({ rows: [], total: 0, page: 1, records: 0, totalPages: 1 }, 1, 10))
      .toEqual({ rows: [], total: 0, page: 1, records: 0, totalPages: 1 });
  });
  it('component guard res.ok/ok/pageState + isLatest nhanh rejected', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/DrugUsageDictionary.tsx'), 'utf8');
    expect(src).toContain('uRes.value.ok && json?.ok === true');
    expect(src).toContain('fRes.value.ok && json?.ok === true');
    expect(src).toContain('drugDictPageState<DrugUsage>(json.data, up, ROWS_PER_PAGE)');
    expect(src).toContain('drugDictPageState<JoinedFormulation>(json.data, fp, ROWS_PER_PAGE)');
    expect(src).toContain('.json().catch(() => null)');
    expect(src).not.toContain('setUsage(json.data)');
    expect(src).not.toContain('setForms(json.data)');
    expect(src.match(/else if \(isLatest\(\)\)/g)).toHaveLength(2);
  });
});

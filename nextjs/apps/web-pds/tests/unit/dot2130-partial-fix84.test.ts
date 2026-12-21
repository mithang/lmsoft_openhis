import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drugDictPageState } from '@/lib/drug-usage-dict';

// dot-2130 (partial-fix84) web-pds: DrugUsageDictionary chi kiem !json.data
// roi set thang — spec BFF /api/drug-usage tra data {rows,total,page,records},
// /api/drug-formulations them totalPages, so nguyen (records=total).
// rows khong phai mang/null tung vo render, total am-thap phan-chuoi
// hien tho, HTTP loi kem ok:true van bao tai duoc (mau EMR/OR dot-2129,
// CIS dot-1619 + medicinePageState dot-2105). Day la residual PDS ma
// dot-2129 ghi ro chua cham vi pds dang rebuild.
describe('dot-2130 web-pds drugDictPageState (partial-fix84)', () => {
  it('sai shape -> null (component hien loi, khong rong gia)', () => {
    for (const bad of [null, undefined, 5, 'x', [], {}, { rows: null }, { rows: 'x' }, { total: 3 }]) {
      expect(drugDictPageState(bad, 1, 10)).toBeNull();
    }
  });
  it('loc dong rac, giu dong that; total/records/page chuan hoa', () => {
    const st = drugDictPageState(
      { rows: [null, 'x', 5, [1], { yfCode: '1' }, { yfCode: '2' }], total: 43, page: 2, records: 43, totalPages: 99 },
      1, 10,
    );
    expect(st).toEqual({ rows: [{ yfCode: '1' }, { yfCode: '2' }], total: 43, page: 2, records: 43, totalPages: 5 });
  });
  it('total am/thap phan/chuoi/NaN/Infinity -> lui so dong that', () => {
    for (const bad of [-3, 2.5, '43', '0x10', Number.NaN, Number.POSITIVE_INFINITY, null]) {
      const st = drugDictPageState({ rows: [{ yfCode: '1' }], total: bad, page: 1, records: bad }, 1, 10);
      expect(st).toMatchObject({ total: 1, records: 1, totalPages: 1, page: 1 });
    }
    // total nho hon so dong da tra -> nang len so dong that
    expect(drugDictPageState({ rows: [{}, {}], total: 1, page: 1, records: 0 }, 1, 10))
      .toMatchObject({ total: 2, records: 2 });
  });
  it('page vuot totalPages -> kep; page rac -> trang yeu cau', () => {
    expect(drugDictPageState({ rows: [], total: 25, page: 99, records: 25 }, 1, 10))
      .toMatchObject({ page: 3, totalPages: 3 });
    expect(drugDictPageState({ rows: [], total: 25, page: '2', records: 25 }, 2, 10))
      .toMatchObject({ page: 2 });
    expect(drugDictPageState({ rows: [], total: 0, page: 0, records: 0 }, 0, 10))
      .toMatchObject({ page: 1, totalPages: 1, total: 0 });
  });
  it('component guard res.ok/ok/pageState, giu isLatest nhanh rejected dot-1967', () => {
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

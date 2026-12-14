import { describe, expect, it } from 'vitest';
import {
  BASE_CATALOG_LINKS,
  BASE_CATALOG_TABS,
  NationSchema,
  NationalitySchema,
  StaffDutySchema,
  baseCatalogTabBySlug,
  distinctDutyCount,
} from '@/lib/base-catalog';
import { filterByOrg } from '@/lib/catalog';

/**
 * dot-128 (#141) — unit test danh mục nền CIS.
 * Fixture là dòng THẬT từ probe-gate sống 2026-12-14
 * (hidden_files/dot-128-probe/probe.json + research-16-probe/16h-*.json,
 * app-token His.NextJS → HIS.BaseAPI): chức vụ 10, dân tộc 71,
 * quốc tịch 262, khu 3, khoa 18 (17 org demo).
 */

const DUTY = [
  { staffId: 's1', staffName: 'Quan tri vien', staffPY: 'GLY', staffGh: '000000', organizeId: 'org-demo', dutyCode: 'gatjys', dutyName: 'Bac si kham suc khoe', zt: '1', kflb: null },
  { staffId: 's1', staffName: 'Quan tri vien', staffPY: 'GLY', staffGh: '000000', organizeId: 'org-demo', dutyCode: 'tollman', dutyName: 'Nhan vien thu phi', zt: '1', kflb: null },
  { staffId: 's1', staffName: 'Quan tri vien', staffPY: 'GLY', staffGh: '000000', organizeId: 'org-demo', dutyCode: 'gatjys', dutyName: 'Bac si kham suc khoe', zt: '1', kflb: null },
];

describe('dot-128 base-catalog — schema parse đúng dòng probe thật', () => {
  it('StaffDutySchema parse dòng gán chức vụ thật', () => {
    expect(DUTY.map((r) => StaffDutySchema.parse(r).dutyCode)).toEqual(['gatjys', 'tollman', 'gatjys']);
  });

  it('NationSchema parse dân tộc thật, zt null OK', () => {
    const row = NationSchema.parse({ mzId: 0, mzCode: '000000011', mzmc: 'Bo Y', py: 'BYZ', zt: null });
    expect(row.mzmc).toBe('Bo Y');
  });

  it('NationalitySchema parse quốc tịch thật, zt null OK', () => {
    const row = NationalitySchema.parse({ gjId: 1, gjCode: 'cn', gjmc: 'Trung Quoc', py: 'zg', zt: null });
    expect(row.gjmc).toBe('Trung Quoc');
  });

  it('distinctDutyCount đếm mã chức vụ khác nhau (trùng người không nhân đôi)', () => {
    expect(distinctDutyCount(DUTY.map((r) => StaffDutySchema.parse(r)))).toBe(2);
    expect(distinctDutyCount([])).toBe(0);
  });
});

describe('dot-128 base-catalog — cấu hình tab hub', () => {
  it('đủ 5 tab đúng slug/endpoint probe 16h', () => {
    expect(BASE_CATALOG_TABS.map((t) => [t.slug, t.endpoint])).toEqual([
      ['khoa', 'GetsysDepartList'],
      ['chuc-vu', 'GetsysStaffDutyList'],
      ['dan-toc', 'GetsysNationList'],
      ['quoc-tich', 'GetsysNationalityList'],
      ['khu-benh', 'GetsysPatiAreaList'],
    ]);
  });

  it('slug lạ → null (BFF trả 404)', () => {
    expect(baseCatalogTabBySlug('khong-co')).toBeNull();
    expect(baseCatalogTabBySlug('dan-toc')?.label).toBe('Dân tộc');
  });

  it('mỗi tab có cột + searchKeys + rowKeyFields không rỗng', () => {
    for (const tab of BASE_CATALOG_TABS) {
      expect(tab.columns.length).toBeGreaterThan(0);
      expect(tab.searchKeys.length).toBeGreaterThan(0);
      expect(tab.rowKeyFields.length).toBeGreaterThan(0);
    }
  });

  it('link gom trang đã có, không trùng href tab', () => {
    expect(BASE_CATALOG_LINKS.map((l) => l.href)).toEqual([
      '/khoa-phong',
      '/quan-ly-giuong',
      '/tu-dien-chan-doan',
      '/tu-dien-thu-thuat',
      '/tra-cuu-cach-dung-thuoc',
    ]);
  });
});

describe('dot-128 base-catalog — lọc org cho chức vụ/khu', () => {
  it('filterByOrg giữ dòng org phiên, bỏ org khác (không phân biệt hoa/thường)', () => {
    const rows = [
      { dutyCode: 'a', organizeId: 'ORG-DEMO' },
      { dutyCode: 'b', organizeId: 'org-khac' },
    ];
    expect(filterByOrg(rows, 'org-demo').map((r) => r.dutyCode)).toEqual(['a']);
  });
});

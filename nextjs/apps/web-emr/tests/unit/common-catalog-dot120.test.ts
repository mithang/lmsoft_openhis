import { describe, expect, it } from 'vitest';
import { DepartSchema, NationSchema, filterByOrg } from '@/lib/catalog';
import { CATALOG_CONFIG, CATALOG_KINDS, cellText, parseCatalogQuery } from '@/lib/common-catalog';
import {
  BllxDataSchema,
  HisDiagnoseSchema,
  HisDoctorSchema,
  filterByKeyword,
  getCachedFullList,
  paginateRows,
} from '@/lib/manage-api';

// Dòng thật từ probe-gate dot-120 (hidden_files/dot-120-probe/).
const departDemo = {
  id: '05c13562-c99c-4a6c-b2eb-0d0c64ef422d',
  organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
  topOrganizeId: 'd8ee85f8-d8d1-4b5c-bd9e-1761f44242d8',
  parentId: null,
  name: 'Khoa Phu san',
  code: 'KS04',
  py: 'FK',
  mzzybz: 0,
  yjbz: true,
  // dot-2317: creatorCode/createTime NOT NULL entity (probe
  // Sys_Department 0/18 null) — fixture du field theo spec.
  creatorCode: '000000',
  createTime: '2024-03-28T15:11:22.477',
  px: null,
  zt: '1',
  zxks: '1',
  ybksbm: 'A05.01',
};
const doctorRow = {
  RYDM: '000000',
  RYXM: 'Quan tri vien',
  RYGW: 'Bac si kham suc khoe',
  RYDM_HIS: '000000',
  RYLXDH: null,
  RYKSJS: 'zzys',
  RYZC: 'Bac si kham suc khoe',
};

describe('dot-120 #132 schema dòng thật', () => {
  it('Depart/Nation/HisDoctor parse dòng probe (null không vỡ)', () => {
    expect(DepartSchema.parse(departDemo).code).toBe('KS04');
    expect(
      NationSchema.parse({ mzId: 0, mzCode: '000000011', mzmc: 'Bo Y', py: 'BYZ', zt: null }).mzmc,
    ).toBe('Bo Y');
    expect(HisDoctorSchema.parse(doctorRow).RYLXDH).toBeNull();
  });

  it('HisDiagnose + BllxData parse đúng shape probe', () => {
    expect(HisDiagnoseSchema.parse({ ZDDM: 'A00', ZDMC: 'x', ZDDM_ICD10: 'A00' }).ZDDM).toBe('A00');
    const bllx = BllxDataSchema.parse({
      bllxRecord: [{ Id: '217d4a10', OrganizeId: '6d5752a7', Bllx: 'yzd', Bllxmc: 'Y lenh don', ParentId: null, IsRoot: '1' }],
    });
    expect(bllx.bllxRecord[0]?.Bllx).toBe('yzd');
  });
});

describe('dot-120 lọc + phân trang', () => {
  const rows = [
    { code: 'KS04', name: 'Khoa Phu san' },
    { code: 'KS01', name: 'Khoa Noi' },
    { code: 'KS02', name: 'Khoa Ngoai' },
  ];

  it('filterByKeyword: rỗng trả đủ, mã/tên không phân biệt hoa thường, không khớp → rỗng', () => {
    expect(filterByKeyword(rows, '', ['code', 'name'])).toHaveLength(3);
    expect(filterByKeyword(rows, 'ks04', ['code', 'name'])).toHaveLength(1);
    expect(filterByKeyword(rows, 'NOI', ['code', 'name'])).toHaveLength(1);
    expect(filterByKeyword(rows, 'zzz', ['code', 'name'])).toHaveLength(0);
  });

  it('paginateRows: trang 1/2 khác nhau, vượt cuối rỗng nhưng total giữ nguyên', () => {
    const many = Array.from({ length: 40 }, (_, i) => ({ n: i }));
    const p1 = paginateRows(many, 1, 15);
    const p2 = paginateRows(many, 2, 15);
    expect(p1.data).toHaveLength(15);
    expect(p2.data[0]).toEqual({ n: 15 });
    expect(paginateRows(many, 99, 15)).toEqual({ data: [], total: 40, count: 0 });
  });

  it('filterByOrg: bỏ khoa org khác, giữ org demo + dòng thiếu org', () => {
    const org = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
    const list = [
      departDemo,
      { ...departDemo, code: 'XX', organizeId: 'org-khac', topOrganizeId: 'org-khac' },
      { code: 'YY', name: 'Thieu org' },
    ];
    const out = filterByOrg(list as Record<string, unknown>[], org);
    expect(out.map((r) => r['code'])).toEqual(['KS04', 'YY']);
  });

  it('getCachedFullList: loader gọi 1 lần trong TTL', async () => {
    let calls = 0;
    const loader = async () => {
      calls += 1;
      return [{ n: calls }];
    };
    const a = await getCachedFullList('dot120-test', loader);
    const b = await getCachedFullList('dot120-test', loader);
    expect(calls).toBe(1);
    expect(a).toEqual(b);
  });
});

describe('dot-120 validate query + cấu hình', () => {
  it('parseCatalogQuery: hợp lệ + mặc định page/pageSize', () => {
    expect(parseCatalogQuery(new URLSearchParams('kind=bac-si'))).toEqual({
      kind: 'bac-si',
      keyword: '',
      page: 1,
      pageSize: 15,
    });
    expect(parseCatalogQuery(new URLSearchParams('kind=chan-doan&keyword=A00&page=2&pageSize=100'))?.page).toBe(2);
  });

  it('parseCatalogQuery: kind sai/thiếu, page sai, pageSize vượt → null (400)', () => {
    expect(parseCatalogQuery(new URLSearchParams('kind=khong-co'))).toBeNull();
    expect(parseCatalogQuery(new URLSearchParams(''))).toBeNull();
    expect(parseCatalogQuery(new URLSearchParams('kind=khoa&page=0'))).toBeNull();
    expect(parseCatalogQuery(new URLSearchParams('kind=khoa&page=abc'))).toBeNull();
    expect(parseCatalogQuery(new URLSearchParams('kind=khoa&pageSize=101'))).toBeNull();
  });

  it('9 kind đều có cột + searchFields; cellText null → —', () => {
    expect(CATALOG_KINDS).toHaveLength(9);
    for (const k of CATALOG_KINDS) {
      expect(CATALOG_CONFIG[k].columns.length).toBeGreaterThan(0);
      expect(CATALOG_CONFIG[k].searchFields.length).toBeGreaterThan(0);
    }
    expect(cellText(null)).toBe('—');
    expect(cellText('')).toBe('—');
    expect(cellText(0)).toBe('0');
  });
});

import { describe, expect, it } from 'vitest';
import { catalogEnvelope, SysItemGroupSchema, type SysItemGroup } from '@/lib/catalog';
import {
  cellText,
  filterGroups,
  findGroup,
  groupSummaries,
  normalizeGroups,
  paginateRows,
  parseDictionaryQuery,
  summarizeGroups,
} from '@/lib/sys-dictionary';

/**
 * dot-127 — unit test từ điển dùng chung Base HOSP (#140, copy mẫu PDS
 * dot-121). Fixture là dòng THẬT từ probe-gate 2026-12-14 (app-token
 * His.NextJS → HIS.BaseAPI, GetItemDetailsList code 10000: 72 loại / 388 mục;
 * OrganizeType 7, XT_YP_TSSX 5, DoctorTitle 9, test1803151207 4, 10 loại
 * 0 mục, type trailing-space `YB_DLBM `).
 */
const SAMPLE: SysItemGroup[] = [
  {
    type: 'OrganizeType',
    items: [
      { name: 'Tap doan', code: '001', zt: '1' },
      { name: 'Khu vuc', code: '002', zt: '1' },
      { name: 'Benh vien', code: 'Hospital', zt: '1' },
    ],
  },
  {
    type: 'XT_YP_TSSX',
    items: [
      { name: 'Binh thuong', code: '000001', zt: '1' },
      { name: 'Co gia tri cao', code: '000002', zt: '1' },
      { name: 'Gay me', code: '000003', zt: '1' },
    ],
  },
  { type: 'BloodCompClassifi', items: [] },
  { type: 'YB_DLBM ', items: [{ name: 'Muc YB', code: '1', zt: '1' }] },
  { type: '  ', items: [{ name: 'bo', code: 'x', zt: '1' }] },
  { type: 'EmptyItems', items: [] },
];

describe('catalog.ts — schema/envelope từ điển dot-127', () => {
  it('SysItemGroupSchema parse dòng thật (dot-2229: name/code/zt reqStr)', () => {
    for (const row of SAMPLE) expect(SysItemGroupSchema.parse(row).type).toBe(row.type);
    expect(SysItemGroupSchema.parse(SAMPLE[0]).items[0]).toMatchObject({
      name: 'Tap doan',
      code: '001',
      zt: '1',
    });
  });

  it('catalogEnvelope(organizeId) không có field Data (L14-1)', () => {
    const body = catalogEnvelope('org-1');
    expect(body).toMatchObject({ AppId: 'His.NextJS', OrganizeId: 'org-1' });
    expect(body).not.toHaveProperty('Data');
  });
});

describe('sys-dictionary.ts — hàm thuần dot-127', () => {
  const groups = normalizeGroups(SAMPLE);

  it('normalizeGroups bỏ type toàn khoảng trắng, items [] giữ [], giữ nguyên trailing-space', () => {
    expect(groups.map((g) => g.type)).toEqual([
      'OrganizeType',
      'XT_YP_TSSX',
      'BloodCompClassifi',
      'YB_DLBM ',
      'EmptyItems',
    ]);
    expect(groups.at(-1)?.items).toEqual([]);
  });

  it('summarizeGroups đếm tổng thật từ dữ liệu (không hardcode 72/388)', () => {
    expect(summarizeGroups(groups)).toEqual({ typeCount: 5, itemCount: 7 });
    expect(summarizeGroups([])).toEqual({ typeCount: 0, itemCount: 0 });
  });

  it('filterGroups: keyword khớp type (XT_YP_TSSX → 1 loại), tên mục (Gay me), mã mục (Hospital)', () => {
    expect(filterGroups(groups, 'XT_YP_TSSX').map((g) => g.type)).toEqual(['XT_YP_TSSX']);
    expect(filterGroups(groups, 'gay me').map((g) => g.type)).toEqual(['XT_YP_TSSX']);
    expect(filterGroups(groups, 'hospital').map((g) => g.type)).toEqual(['OrganizeType']);
    expect(filterGroups(groups, '')).toHaveLength(5);
    expect(filterGroups(groups, 'khong-ton-tai')).toEqual([]);
  });

  it('findGroup khớp chính xác nguyên văn; type lạ → undefined (found:false ở BFF)', () => {
    expect(findGroup(groups, 'XT_YP_TSSX')?.items).toHaveLength(3);
    expect(findGroup(groups, 'YB_DLBM ')).toBeDefined();
    expect(findGroup(groups, 'YB_DLBM')).toBeUndefined();
    expect(findGroup(groups, 'KhongCo')).toBeUndefined();
  });

  it('groupSummaries giữ loại 0 mục đúng dữ liệu (không lọc giả)', () => {
    expect(groupSummaries(groups)).toContainEqual({ type: 'BloodCompClassifi', itemCount: 0 });
    expect(groupSummaries(groups)).toContainEqual({ type: 'OrganizeType', itemCount: 3 });
  });

  it('parseDictionaryQuery: mặc định page 1/pageSize 15; page=abc → throw (BFF 400)', () => {
    expect(parseDictionaryQuery(new URLSearchParams(''))).toEqual({
      keyword: '',
      type: '',
      page: 1,
      pageSize: 15,
    });
    expect(parseDictionaryQuery(new URLSearchParams('type=XT_YP_TSSX&page=2&pageSize=5'))).toEqual({
      keyword: '',
      type: 'XT_YP_TSSX',
      page: 2,
      pageSize: 5,
    });
    expect(() => parseDictionaryQuery(new URLSearchParams('page=abc'))).toThrow();
    expect(() => parseDictionaryQuery(new URLSearchParams('pageSize=101'))).toThrow();
  });

  it('paginateRows: 72 loại, pageSize 15 → 5 trang, trang cuối 12 dòng', () => {
    const rows = Array.from({ length: 72 }, (_, i) => i);
    expect(paginateRows(rows, 1, 15)).toMatchObject({ total: 72, count: 15, totalPages: 5 });
    expect(paginateRows(rows, 5, 15)).toMatchObject({ count: 12, totalPages: 5 });
    expect(paginateRows([], 1, 15)).toMatchObject({ total: 0, count: 0, totalPages: 1 });
  });

  it('cellText: null/rỗng → —, còn lại nguyên văn', () => {
    expect(cellText(null)).toBe('—');
    expect(cellText('')).toBe('—');
    expect(cellText('000003')).toBe('000003');
    expect(cellText(1)).toBe('1');
  });
});

import { describe, expect, it } from 'vitest';
import { SysItemGroupSchema, catalogEnvelope } from '@/lib/catalog';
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
 * Unit dot-121 #133: từ điển dùng chung PDS (GetItemDetailsList).
 * Fixture = dòng THẬT probe-gate 2026-12-14 (app-token His.NextJS):
 * 72 loại / 388 mục; OrganizeType 7 mục, XT_YP_TSSX 5, DoctorTitle 9;
 * type trailing-space 'YB_DLBM ' giữ nguyên văn.
 */

const organType = {
  type: 'OrganizeType',
  items: [
    { name: 'Tap doan', code: '001', zt: '1' },
    { name: 'Khu vuc', code: '002', zt: '1' },
    { name: 'Benh vien', code: 'Hospital', zt: '1' },
    { name: 'Test 1', code: '005', zt: '1' },
    { name: 'Duong pho', code: 'jiedao', zt: '1' },
    { name: 'Phong kham', code: 'Clinic', zt: '1' },
    { name: '11', code: '111112', zt: '1' },
  ],
};
const tssx = {
  type: 'XT_YP_TSSX',
  items: [
    { name: 'Binh thuong', code: '000001', zt: '1' },
    { name: 'Co gia tri cao', code: '000002', zt: '1' },
    { name: 'Gay me', code: '000003', zt: '1' },
    { name: 'Doc cao', code: '000004', zt: '1' },
    { name: 'Co gia tri cao', code: 'guizhong', zt: '1' },
  ],
};
const doctorTitle = {
  type: 'DoctorTitle',
  items: [
    { name: 'Bac si / Bac si noi tru', code: 'ys', zt: '1' },
    { name: 'Bac si dieu tri chinh', code: 'zzys', zt: '1' },
    { name: 'Truong khoa bac si', code: 'zrys', zt: '1' },
    { name: 'Pho chu nhiem bac si', code: 'fzrys', zt: '1' },
    { name: 'Y ta', code: 'hs', zt: '1' },
    { name: 'Dieu duong', code: 'hshi', zt: '1' },
    { name: 'Chu nhiem dieu duong', code: 'zghs', zt: '1' },
    { name: 'Pho chu nhiem dieu duong', code: 'fzrhs', zt: '1' },
    { name: 'Truong dieu duong', code: 'zrhs', zt: '1' },
  ],
};
const trailingSpace = { type: 'YB_DLBM ', items: [{ name: 'Muc mau', code: '01', zt: '1' }] };

const groups = normalizeGroups([organType, tssx, doctorTitle, trailingSpace]);

describe('SysItemGroupSchema + catalogEnvelope', () => {
  it('parse dòng thật probe, giữ nguyên type/items', () => {
    const parsed = SysItemGroupSchema.parse(tssx);
    expect(parsed.type).toBe('XT_YP_TSSX');
    expect(parsed.items).toHaveLength(5);
    expect(parsed.items?.[2]).toEqual({ name: 'Gay me', code: '000003', zt: '1' });
  });
  it('zt số/null qua guard; items null/thiếu fail-closed từ dot-2291 (service luôn gán List)', () => {
    expect(SysItemGroupSchema.parse({ type: 'X', items: [{ name: null, code: 1, zt: 1 }] }).items).toHaveLength(1);
    expect(SysItemGroupSchema.safeParse({ type: 'X', items: null }).success).toBe(false);
    expect(SysItemGroupSchema.safeParse({ type: 'X' }).success).toBe(false);
    expect(SysItemGroupSchema.parse({ type: 'X', items: [] }).items).toEqual([]);
  });
  it('envelope KHÔNG có field Data (L14-1), có AppId/OrganizeId/Timestamp', () => {
    const env = catalogEnvelope('org-1');
    expect(env.AppId).toBe('His.NextJS');
    expect(env.OrganizeId).toBe('org-1');
    expect(env).not.toHaveProperty('Data');
    expect(typeof env.Timestamp).toBe('string');
  });
});

describe('normalizeGroups / summarizeGroups / groupSummaries', () => {
  it('giữ nguyên văn type trailing-space, nhóm items [] giữ []', () => {
    const g = normalizeGroups([{ type: 'YB_DLBM ', items: [] }, { type: '  ', items: [] }]);
    expect(g).toEqual([{ type: 'YB_DLBM ', items: [] }]);
  });
  it('đếm tổng thật từ fixture: 4 loại / 22 mục', () => {
    expect(summarizeGroups(groups)).toEqual({ typeCount: 4, itemCount: 22 });
  });
  it('summary từng loại đúng số mục probe', () => {
    expect(groupSummaries(groups)).toEqual([
      { type: 'OrganizeType', itemCount: 7 },
      { type: 'XT_YP_TSSX', itemCount: 5 },
      { type: 'DoctorTitle', itemCount: 9 },
      { type: 'YB_DLBM ', itemCount: 1 },
    ]);
  });
});

describe('filterGroups (kiểm chứng phân biệt)', () => {
  it("keyword 'XT_YP_TSSX' → đúng 1 loại 5 mục", () => {
    const r = filterGroups(groups, 'XT_YP_TSSX');
    expect(r).toHaveLength(1);
    expect(r[0]?.items).toHaveLength(5);
  });
  it('keyword theo tên mục, không phân biệt hoa/thường', () => {
    expect(filterGroups(groups, 'gay me').map((g) => g.type)).toEqual(['XT_YP_TSSX']);
    expect(filterGroups(groups, 'BENH VIEN').map((g) => g.type)).toEqual(['OrganizeType']);
  });
  it('keyword theo mã mục', () => {
    expect(filterGroups(groups, 'guizhong').map((g) => g.type)).toEqual(['XT_YP_TSSX']);
  });
  it('keyword không khớp → 0; keyword rỗng → giữ nguyên', () => {
    expect(filterGroups(groups, 'khong-ton-tai-xyz')).toEqual([]);
    expect(filterGroups(groups, '  ')).toHaveLength(4);
  });
});

describe('findGroup', () => {
  it('khớp chính xác nguyên văn, kể cả trailing-space', () => {
    expect(findGroup(groups, 'DoctorTitle')?.items).toHaveLength(9);
    expect(findGroup(groups, 'YB_DLBM ')?.items).toHaveLength(1);
    expect(findGroup(groups, 'YB_DLBM')).toBeUndefined();
    expect(findGroup(groups, 'KhongCo')).toBeUndefined();
  });
});

describe('parseDictionaryQuery / paginateRows / cellText', () => {
  it('mặc định page 1 pageSize 15, keyword/type rỗng', () => {
    expect(parseDictionaryQuery(new URLSearchParams(''))).toEqual({
      keyword: '',
      type: '',
      page: 1,
      pageSize: 15,
    });
  });
  it('đọc type nguyên văn + phân trang hợp lệ', () => {
    expect(parseDictionaryQuery(new URLSearchParams('type=XT_YP_TSSX&page=2&pageSize=100'))).toEqual({
      keyword: '',
      type: 'XT_YP_TSSX',
      page: 2,
      pageSize: 100,
    });
  });
  it.each(['page=0', 'page=-1', 'page=1.5', 'page=abc', 'pageSize=0', 'pageSize=101', 'pageSize=abc'])(
    'tham số sai %s → throw (BFF 400)',
    (qs) => {
      expect(() => parseDictionaryQuery(new URLSearchParams(qs))).toThrow();
    },
  );
  it('keyword quá dài → throw', () => {
    expect(() => parseDictionaryQuery(new URLSearchParams(`keyword=${'a'.repeat(101)}`))).toThrow();
  });
  it('paginate: 22 dòng pageSize 15 → trang 1: 15, trang 2: 7, totalPages 2', () => {
    const rows = Array.from({ length: 22 }, (_, i) => i);
    expect(paginateRows(rows, 1, 15)).toMatchObject({ total: 22, count: 15, totalPages: 2 });
    expect(paginateRows(rows, 2, 15).data).toEqual([15, 16, 17, 18, 19, 20, 21]);
    expect(paginateRows([], 1, 15)).toMatchObject({ total: 0, count: 0, totalPages: 1 });
  });
  it('cellText null/rỗng → —, còn lại nguyên văn', () => {
    expect(cellText(null)).toBe('—');
    expect(cellText('')).toBe('—');
    expect(cellText('001')).toBe('001');
    expect(cellText(1)).toBe('1');
  });
});

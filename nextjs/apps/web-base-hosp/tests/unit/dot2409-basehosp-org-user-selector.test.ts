import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildOrganizeGridQuery,
  flattenOrganizeTree,
  organizeGridFromData,
  organizeTreeFromData,
} from '@/app/to-chuc/OrganizeLookup';
import {
  buildUserSelectorQuery,
  checkedUsersSummary,
  flattenSelectorTree,
  selectorNodeKey,
  userSelectorTreeFromData,
} from '@/app/to-chuc/nguoi-dung/UserSelectorTree';

/**
 * dot-2409 (verify389 review13): 3 action BFF-only nhóm Tổ chức/Người
 * dùng được nối UI thật — Organize_GetGridJson (Areas/Sys Organize
 * Index lưới phân trang GetPagintionListByTopOrg, keyword Tên/Mã),
 * Organize_GetTreeSelectJson (thả xuống cây cơ sở
 * GetValidListByTopOrg), User_GetSysUserSelectorTree (User/Selector
 * cây cơ sở -> khoa -> người dùng, checkbox chỉ ở nút người dùng).
 * Parser fail-closed theo spec Node()/entity HOSP.API; rỗng thật giữ.
 */

const orgRow = {
  Id: 'org-1',
  Name: 'Bệnh viện A',
  Code: 'BV01',
  ShortName: 'BVA',
  CategoryCode: '1',
  TelePhone: '0900',
  WeChat: null,
  Fax: '',
  Email: 'a@example.vn',
  Address: 'Số 1',
  Description: 'Ghi chú',
  px: 2,
  zt: '1',
  CreateTime: '2026-01-02 03:04:05',
  LastModifyTime: null,
};

describe('dot-2409 Organize_GetGridJson parser', () => {
  it('đọc lưới phân trang đúng cột gốc, zt=1 hiệu lực', () => {
    const out = organizeGridFromData({ rows: [orgRow], total: 3, page: 1, records: 25 });
    expect(out.total).toBe(3);
    expect(out.page).toBe(1);
    expect(out.records).toBe(25);
    expect(out.rows[0]).toMatchObject({
      id: 'org-1', name: 'Bệnh viện A', code: 'BV01', shortName: 'BVA',
      categoryCode: '1', telePhone: '0900', weChat: '', email: 'a@example.vn',
      px: '2', active: true, createTime: '2026-01-02', lastModifyTime: '',
    });
  });

  it('rỗng thật 0/0 giữ nguyên, trang vượt cuối rows rỗng records>0 giữ', () => {
    expect(organizeGridFromData({ rows: [], total: 0, page: 1, records: 0 }).rows).toEqual([]);
    expect(organizeGridFromData({ rows: [], total: 2, page: 3, records: 15 }).records).toBe(15);
  });

  it('fail-closed: thiếu total, records<rows, dòng thiếu Id, zt sai kiểu', () => {
    expect(() => organizeGridFromData({ rows: [orgRow], page: 1, records: 1 })).toThrow();
    expect(() => organizeGridFromData({ rows: [orgRow], total: 1, page: 1, records: 0 })).toThrow();
    expect(() => organizeGridFromData({ rows: [{ Name: 'x' }], total: 1, page: 1, records: 1 })).toThrow();
    expect(() => organizeGridFromData({ rows: [{ ...orgRow, zt: 1 }], total: 1, page: 1, records: 1 })).toThrow();
    expect(() => organizeGridFromData(null)).toThrow();
    expect(() => organizeGridFromData([orgRow])).toThrow();
  });

  it('query keyword trim + page/rows kẹp nguyên dương', () => {
    const qs = new URLSearchParams(buildOrganizeGridQuery('  BV ', 2, 10));
    expect(qs.get('action')).toBe('Organize_GetGridJson');
    expect(qs.get('keyword')).toBe('BV');
    expect(qs.get('page')).toBe('2');
    expect(qs.get('rows')).toBe('10');
    const qs2 = new URLSearchParams(buildOrganizeGridQuery('', 0, 9999));
    expect(qs2.get('keyword')).toBeNull();
    expect(qs2.get('page')).toBe('1');
    expect(qs2.get('rows')).toBe('500');
  });
});

describe('dot-2409 Organize_GetTreeSelectJson parser + flatten', () => {
  const nodes = [
    { id: 'root', text: 'Tập đoàn', value: 'root', parentId: null },
    { id: 'child', text: 'Bệnh viện A', value: 'child', parentId: 'root' },
    { id: 'grand', text: 'Cơ sở 2', value: 'grand', parentId: 'child' },
    { id: 'orphan', text: 'Mồ côi', value: 'orphan', parentId: 'missing' },
  ];

  it('cây DFS đúng cấp, nút mồ côi thành gốc (không mất dữ liệu)', () => {
    const flat = flattenOrganizeTree(organizeTreeFromData(nodes));
    expect(flat.map((f) => [f.node.id, f.depth])).toEqual([
      ['root', 0], ['child', 1], ['grand', 2], ['orphan', 0],
    ]);
  });

  it('rỗng thật giữ, fail-closed trùng id / thiếu id / text sai kiểu / vòng lặp', () => {
    expect(organizeTreeFromData([])).toEqual([]);
    expect(() => organizeTreeFromData([nodes[0], nodes[0]])).toThrow();
    expect(() => organizeTreeFromData([{ text: 'x', parentId: null }])).toThrow();
    expect(() => organizeTreeFromData([{ id: 'a', text: 1, parentId: null }])).toThrow();
    const cyclic = organizeTreeFromData([
      { id: 'a', text: 'A', parentId: 'b' },
      { id: 'b', text: 'B', parentId: 'a' },
    ]);
    expect(flattenOrganizeTree(cyclic).map((f) => f.node.id).sort()).toEqual(['a', 'b']);
  });
});

const selectorNodes = [
  { id: 'staff-1', text: 'Nguyễn Văn A', value: 'user-1', parentId: 'dept-1', Code: '000001', Ex3: 'org-1', showcheck: true, checkstate: 1, hasChildren: false, isexpand: true },
  { id: 'dept-1', text: 'Khoa Nội', value: 'KN', parentId: 'org-1', Code: null, Ex3: null, showcheck: false, checkstate: 0, hasChildren: true, isexpand: true },
  { id: 'org-1', text: 'Bệnh viện A', value: 'BV01', parentId: null, Code: null, Ex3: null, showcheck: false, checkstate: 0, hasChildren: true, isexpand: true },
  { id: 'staff-2', text: 'Trần Thị B', value: 'user-2', parentId: 'dept-1', Code: '000002', Ex3: 'org-1', showcheck: true, checkstate: 0, hasChildren: false, isexpand: true },
];

describe('dot-2409 User_GetSysUserSelectorTree parser + flatten + chọn', () => {
  it('cây cơ sở -> khoa -> người dùng, checkbox chỉ nút người dùng', () => {
    const flat = flattenSelectorTree(userSelectorTreeFromData(selectorNodes));
    expect(flat.map((f) => [f.node.id, f.depth, f.node.showcheck])).toEqual([
      ['org-1', 0, false], ['dept-1', 1, false],
      ['staff-1', 2, true], ['staff-2', 2, true],
    ]);
  });

  it('checkstate=1 là đã chọn sẵn; summary chỉ người dùng đã tích', () => {
    const nodes = userSelectorTreeFromData(selectorNodes);
    const checked = new Set(nodes.filter((n) => n.checkstate > 0).map(selectorNodeKey));
    expect(checkedUsersSummary(nodes, checked)).toEqual([
      { name: 'Nguyễn Văn A', code: '000001', userId: 'user-1', orgId: 'org-1' },
    ]);
    // Tích nút khoa (không showcheck) không lọt vào summary.
    checked.add(selectorNodeKey(nodes[1]));
    expect(checkedUsersSummary(nodes, checked)).toHaveLength(1);
  });

  it('rỗng thật giữ; fail-closed sai kiểu bool/checkstate, thiếu id', () => {
    expect(userSelectorTreeFromData([])).toEqual([]);
    expect(() => userSelectorTreeFromData([{ ...selectorNodes[0], showcheck: 'true' }])).toThrow();
    expect(() => userSelectorTreeFromData([{ ...selectorNodes[0], checkstate: -1 }])).toThrow();
    expect(() => userSelectorTreeFromData([{ ...selectorNodes[0], id: '' }])).toThrow();
    expect(() => userSelectorTreeFromData({ rows: [] })).toThrow();
  });

  it('query đúng param gốc Selector.cshtml (không gửi organizeId client)', () => {
    const qs = new URLSearchParams(buildUserSelectorQuery({
      isShowEmpty: false, isExpand: true, isContansChildOrg: false,
    }));
    expect(qs.get('action')).toBe('User_GetSysUserSelectorTree');
    expect(qs.get('isShowEmpty')).toBe('false');
    expect(qs.get('isExpand')).toBe('true');
    expect(qs.get('isContansChildOrg')).toBe('false');
    expect(qs.get('organizeId')).toBeNull();
  });
});

describe('dot-2409 nối trang thật (không BFF-only nữa)', () => {
  const root = join(process.cwd(), 'src/app');
  it('trang tổ chức mount OrganizeLookup, trang người dùng mount UserSelectorTree', () => {
    expect(readFileSync(join(root, 'to-chuc/page.tsx'), 'utf8')).toContain('<OrganizeLookup');
    const users = readFileSync(join(root, 'to-chuc/nguoi-dung/page.tsx'), 'utf8');
    expect(users).toContain('<UserSelectorTree');
    expect(users).not.toContain('chưa có dữ liệu — chờ xác minh');
  });
});

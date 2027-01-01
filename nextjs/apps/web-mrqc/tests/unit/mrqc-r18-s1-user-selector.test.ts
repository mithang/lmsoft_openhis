import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isSsoAdminReadAction } from '@/lib/sso-admin';
import {
  buildSelectorTree,
  filterSelectorTree,
  initialCheckedUserIds,
  normalizeSelectorTree,
  selectedSelectorUsers,
  selectorAcceptError,
  selectorResultText,
} from '@/lib/user-selector';

/**
 * Vòng 18 S1 — đóng mục 32 SysUser/Selector + 34
 * SysUser/GetSysUserSelectorTree (MISSING).
 * Gốc MRQC: Selector trả SysManageNotice (không view vendor),
 * GetSysUserSelectorTree(keyValue) đánh dấu người dùng thuộc vai trò
 * qua GetOrgUserTreeWithDept (probe dot-56 data=null). Next.js dùng
 * endpoint sẵn có BaseAPI api/ssoadmin/GetSysUserSelectorTree (logic
 * cây tổ chức > khoa > người dùng của Selector gốc CIS/SSO, checkstate
 * theo vai trò) — không sửa backend.
 */
const RAW = [
  { id: 'u1', parentId: 'd1', text: 'Nguyễn Văn An', value: 'user-1', Code: 'BS01', showcheck: true, checkstate: 1, Ex3: 'org1' },
  { id: 'd1', parentId: 'org1', text: 'Khoa Nội', value: 'NOI', showcheck: false, isexpand: true, hasChildren: true },
  { id: 'org1', parentId: null, text: 'Bệnh viện Đa khoa', value: 'BV', showcheck: false, isexpand: true, hasChildren: true },
  { id: 'u2', parentId: 'd1', text: 'Trần Thị Bình', value: 'user-2', Code: 'DD02', showcheck: true, checkstate: 0, Ex3: 'org1' },
];

describe('mrqc r18 s1 cây chọn người dùng (mục 32+34)', () => {
  it('allowlist BFF thêm GetSysUserSelectorTree đọc, ghi vẫn chặn', () => {
    expect(isSsoAdminReadAction('GetSysUserSelectorTree')).toBe(true);
    expect(isSsoAdminReadAction('SubmitRoleUser')).toBe(false);
    expect(isSsoAdminReadAction('UpdateUserRole')).toBe(false);
  });

  it('normalize fail-closed: không mảng/dòng rác/bí mật -> ném, [] thật giữ', () => {
    expect(normalizeSelectorTree([])).toEqual([]);
    expect(() => normalizeSelectorTree(null)).toThrow();
    expect(() => normalizeSelectorTree({ rows: [] })).toThrow();
    expect(() => normalizeSelectorTree([null])).toThrow();
    expect(() => normalizeSelectorTree([{ id: 'u1', userPassword: 'x' }])).toThrow();
    const nodes = normalizeSelectorTree(RAW);
    expect(nodes[0]).toMatchObject({ id: 'u1', value: 'user-1', code: 'BS01', ex3: 'org1', showcheck: true, checkstate: 1 });
  });

  it('dựng cây tổ chức > khoa > người dùng, mồ côi thành gốc', () => {
    const tree = buildSelectorTree(normalizeSelectorTree(RAW));
    expect(tree).toHaveLength(1);
    expect(tree[0].text).toBe('Bệnh viện Đa khoa');
    expect(tree[0].children[0].text).toBe('Khoa Nội');
    expect(tree[0].children[0].children.map((n) => n.text)).toEqual(['Nguyễn Văn An', 'Trần Thị Bình']);
    const orphan = buildSelectorTree(normalizeSelectorTree([
      // Vòng 19 S3: nút người dùng phải có value=UserId (fail-closed
      // danh tính) nên fixture bổ sung value, ý nghĩa test giữ nguyên.
      { id: 'x', parentId: 'missing', text: 'Mồ côi', value: 'user-x', showcheck: true },
    ]));
    expect(orphan).toHaveLength(1);
  });

  it('checkstate vai trò thành lựa chọn ban đầu; chọn trả UserId như gốc', () => {
    const nodes = normalizeSelectorTree(RAW);
    expect(initialCheckedUserIds(nodes)).toEqual(['u1']);
    expect(selectedSelectorUsers(nodes, new Set(['u1', 'u2', 'd1'])).map((n) => n.value))
      .toEqual(['user-1', 'user-2']);
    expect(selectorResultText(nodes, new Set(['u1']), 'values')).toBe('user-1');
    expect(JSON.parse(selectorResultText(nodes, new Set(['u2']), 'json')))
      .toEqual([{ id: 'u2', value: 'user-2', text: 'Trần Thị Bình', code: 'DD02', organizeId: 'org1' }]);
  });

  it('single=true bắt đúng một người như AcceptClick gốc', () => {
    expect(selectorAcceptError(0, true)).toContain('một người dùng');
    expect(selectorAcceptError(2, true)).toContain('một người dùng');
    expect(selectorAcceptError(1, true)).toBeNull();
    expect(selectorAcceptError(0, false)).toBeNull();
    expect(selectorAcceptError(3, false)).toBeNull();
  });

  it('lọc theo từ khóa giữ nút tổ tiên, không dấu vẫn khớp', () => {
    const tree = buildSelectorTree(normalizeSelectorTree(RAW));
    const filtered = filterSelectorTree(tree, 'binh');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].children[0].children.map((n) => n.id)).toEqual(['u2']);
    expect(filterSelectorTree(tree, '')).toEqual(tree);
    expect(filterSelectorTree(tree, 'không có')).toEqual([]);
  });

  it('route/lib/UI nối đúng: keyValue -> from vai trò, trang chọn có mặt', () => {
    const route = readFileSync('src/app/api/sso-admin/route.ts', 'utf8');
    expect(route).toContain('normalizeSelectorTree(raw)');
    const lib = readFileSync('src/lib/sso-admin.ts', 'utf8');
    expect(lib).toContain("'rolerelatioinuser'");
    const page = readFileSync('src/app/nguoi-dung/chon/page.tsx', 'utf8');
    expect(page).toContain('Chọn người dùng');
    const shell = readFileSync('src/components/Shell.tsx', 'utf8');
    expect(shell).toContain("href: '/nguoi-dung/chon'");
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractDepartmentItems } from '@/lib/department-dictionary';
import { dedupeMenuNodes, groupMenuByWorkspace, type MenuNode } from '@/lib/menu';
import { departmentOptionsFromRows, userZtSuffix } from '@/lib/or-lookup';

/**
 * dot-1797 OR residual (stacked dot-1788 7047e90e4, base V2.2
 * 544f734ca; đọc dot-1788-report + dot-1776-verify PASS tĩnh).
 * FE/BFF tĩnh, không backend: menu id/parentId GUID còn phân biệt
 * hoa-thường (node trùng hiện 2 lần, con thành mồ côi oan),
 * department-dictionary zt 'True'/true bị bỏ (bản sao sót cyfs/menu
 * dot-1768), userZtSuffix zt bool chưa xác minh oan, route chi tiết
 * người dùng account dòng bao khoảng trắng -> 404 oan, yplx query
 * bao khoảng trắng bỏ lọc thuốc. Không chạm users.ts/or-api.ts
 * (union merge-tree, users sort nguyên), Shell/HO71/allowlist/
 * backend, svcOrganizeId fallback/Lưu mẫu phí/BedCode, không probe
 * GetNewFieldUniqueValueDB; hủy-only/multi-cancel nguyên.
 */

const node = (p: Partial<MenuNode> & { id: string; name: string }): MenuNode =>
  ({ parentId: null, zt: '1', ...p }) as MenuNode;

describe('dot-1797 OR residual', () => {
  it('menu dedupe/group: id/parentId GUID khác hoa-thường là cùng node/cha-con', () => {
    expect(
      dedupeMenuNodes([
        node({ id: 'ABC-1', name: 'Gốc' }),
        node({ id: ' abc-1 ', name: 'Bản sao' }),
        node({ id: 'def-2', name: 'Khác' }),
      ]).map((n) => n.name),
    ).toEqual(['Gốc', 'Khác']);
    const { groups, orphans } = groupMenuByWorkspace([
      node({ id: 'ROOT-1', name: 'Quan ly phau thuat' }),
      node({ id: 'child-1', name: 'Con', parentId: ' root-1 ' }),
      node({ id: 'orphan-1', name: 'Mồ côi', parentId: 'khong-co' }),
    ]);
    expect(groups[0].roots[0].children.map((c) => c.name)).toEqual(['Con']);
    expect(orphans.map((o) => o.name)).toEqual(['Mồ côi']);
  });

  it('extractDepartmentItems: zt True/true hiệu lực, 0/false/2 vẫn bỏ, rỗng vắng mặt', () => {
    const rows = [
      { code: 'K1', name: 'Khoa Một', organizeId: 'ORG-A', zt: 'True' },
      { code: 'K2', name: 'Khoa Hai', organizeId: 'org-a', zt: true },
      { code: 'K3', name: 'Khoa Ba', organizeId: 'org-a', zt: '  ' },
      { code: 'K4', name: 'Ngừng', organizeId: 'org-a', zt: 'false' },
      { code: 'K5', name: 'Ngừng hai', organizeId: 'org-a', zt: '0' },
      { code: 'K6', name: 'Lạ', organizeId: 'org-a', zt: '2' },
      { code: 'K7', name: 'Org khác', organizeId: 'org-b', zt: 'true' },
    ];
    expect(extractDepartmentItems(rows, ['org-a'])).toEqual([
      { code: 'K1', name: 'Khoa Một' },
      { code: 'K2', name: 'Khoa Hai' },
      { code: 'K3', name: 'Khoa Ba' },
    ]);
  });

  it('userZtSuffix: zt bool/True/False như 1/0, lạ/rỗng nguyên', () => {
    expect(userZtSuffix(true)).toBe(' (Đang dùng)');
    expect(userZtSuffix(' True ')).toBe(' (Đang dùng)');
    expect(userZtSuffix(false)).toBe(' (Ngừng dùng)');
    expect(userZtSuffix('FALSE')).toBe(' (Ngừng dùng)');
    expect(userZtSuffix('1')).toBe(' (Đang dùng)');
    expect(userZtSuffix('0')).toBe(' (Ngừng dùng)');
    expect(userZtSuffix('9')).toBe(' (Mã 9 (chưa xác minh ý nghĩa))');
    expect(userZtSuffix('   ')).toBe('');
    expect(userZtSuffix(null)).toBe('');
  });

  it('departmentOptionsFromRows: tên khoa trim (residual tùy chọn verify dot-1788)', () => {
    expect(
      departmentOptionsFromRows([
        { departmentCode: ' KS01 ', departmentName: '  Khoa Ngoại  ' },
        { departmentCode: 'ks01', departmentName: 'Tên sau' },
      ]),
    ).toEqual([{ code: 'KS01', name: 'Khoa Ngoại' }]);
  });

  it('needle route: account trim khi khớp, yplx trim cả 2 route thuốc', () => {
    const app = (f: string) => readFileSync(join(process.cwd(), 'src/app', f), 'utf8');
    expect(app('api/nguoi-dung/[account]/route.ts')).toContain(
      'r.account.trim().toLowerCase() === account.toLowerCase()',
    );
    expect(app('api/drug-usage/route.ts')).toContain("(sp.get('yplx') ?? '').trim()");
    expect(app('api/drug-formulations/route.ts')).toContain("(sp.get('yplx') ?? '').trim()");
  });

  it('needle: không chạm users sort/or-api/svcOrganizeId khóa cũ', () => {
    const lib = (f: string) => readFileSync(join(process.cwd(), 'src/lib', f), 'utf8');
    expect(lib('users.ts')).toContain('(Object.keys(USER_SORT_FIELDS) as UserSortKey[]).find');
    expect(lib('baseapi.ts')).toContain('svcOrganizeId');
    expect(lib('menu.ts')).toContain('n.id.trim().toLowerCase()');
    expect(lib('department-dictionary.ts')).toContain("ztCode !== 'true'");
  });
});

import { describe, expect, it } from 'vitest';
import {
  buildMenuTree,
  countTreeNodes,
  dedupeMenuNodes,
  filterMenuByKeyword,
  joinMenuSync,
  normalizeMenuNode,
  normalizeSysUser,
  type MenuNode,
} from '@/lib/menu-admin';

function node(partial: Partial<MenuNode> & { id: string; name: string }): MenuNode {
  return { parentId: null, urlAddress: null, target: 'iframe', zt: '1', ...partial };
}

describe('menu-admin — dựng cây từ list phẳng (dot-63 mục 1/2)', () => {
  it('27 root mẫu: gốc + con + cháu giữ đúng quan hệ parentId', () => {
    const nodes = [
      node({ id: 'r1', name: 'Quan ly nguon so kham' }),
      node({ id: 'r2', name: 'Cong thong tin cong viec' }),
      node({ id: 'c1', name: 'Phan loai lon benh an', parentId: 'r1', urlAddress: '/SystemManage/Common/RecordType' }),
      node({ id: 'g1', name: 'Chi tiet phan loai', parentId: 'c1' }),
    ];
    const tree = buildMenuTree(nodes);
    expect(tree.roots.map((r) => r.name)).toEqual(['Quan ly nguon so kham', 'Cong thong tin cong viec']);
    expect(tree.roots[0]?.children.map((c) => c.name)).toEqual(['Phan loai lon benh an']);
    expect(tree.roots[0]?.children[0]?.children.map((c) => c.name)).toEqual(['Chi tiet phan loai']);
    expect(countTreeNodes(tree.roots)).toBe(4);
    expect(tree.orphans).toEqual([]);
  });

  it('node mồ côi (parentId không có trong list) tách riêng, không tự gắn gốc', () => {
    // Probe thật: cây SSO 200 node có 21 node mồ côi (cha nằm ngoài list trả về).
    const nodes = [
      node({ id: 'r1', name: 'Goc' }),
      node({ id: 'o1', name: 'Mo coi', parentId: 'khong-ton-tai' }),
    ];
    const tree = buildMenuTree(nodes);
    expect(tree.roots.map((r) => r.id)).toEqual(['r1']);
    expect(tree.orphans.map((o) => o.id)).toEqual(['o1']);
  });

  it('normalizeMenuNode parse đủ 14 field SysModuleVO, lỗi khi thiếu id/name', () => {
    const raw = {
      id: 'deded96c-89b2-4177-a9b3-e5703d5f303d',
      organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      parentId: 'f0224c99-9c5a-481e-ad66-de9381e3694d',
      name: 'Phan loai lon benh an',
      enName: null,
      code: null,
      appId: null,
      icon: null,
      urlAddress: '/SystemManage/Common/RecordType',
      target: 'iframe',
      px: null,
      description: null,
      zt: '1',
    };
    const parsed = normalizeMenuNode(raw);
    expect(parsed.name).toBe('Phan loai lon benh an');
    expect(parsed.urlAddress).toBe('/SystemManage/Common/RecordType');
    expect(() => normalizeMenuNode({ name: 'thieu id' })).toThrow();
  });
});

describe('menu-admin — dedupe + lọc keyword (dot-63 mục 4)', () => {
  it('dedupe 88 → 44: trùng đúng 2× theo id, giữ bản đầu', () => {
    // Mô phỏng probe thật: mỗi id xuất hiện đúng 2 lần.
    const distinct = Array.from({ length: 44 }, (_, i) =>
      node({ id: `m${i}`, name: i === 0 ? 'Quan ly he thong' : `Menu ${i}`, target: i === 0 ? 'expand' : 'iframe' }),
    );
    const doubled = [...distinct, ...distinct.map((n) => ({ ...n }))];
    expect(doubled).toHaveLength(88);
    const deduped = dedupeMenuNodes(doubled);
    expect(deduped).toHaveLength(44);
    expect(deduped[0]?.name).toBe('Quan ly he thong');
    expect(new Set(deduped.map((n) => n.id)).size).toBe(44);
  });

  it('lọc keyword theo tên (Name.Contains phía SSO), rỗng thì trả đủ', () => {
    const nodes = [
      node({ id: '1', name: 'Quan ly he thong' }),
      node({ id: '2', name: 'Nha thuoc Thuoc Bao tri' }),
      node({ id: '3', name: 'To chuc' }),
    ];
    expect(filterMenuByKeyword(nodes, 'thuoc').map((n) => n.id)).toEqual(['2']);
    expect(filterMenuByKeyword(nodes, 'QUAN LY')).toHaveLength(1);
    expect(filterMenuByKeyword(nodes, '')).toHaveLength(3);
    expect(filterMenuByKeyword(nodes, 'khong-co')).toHaveLength(0);
  });
});

describe('menu-admin — join đồng bộ menu (dot-63 mục 3)', () => {
  it('join theo {name, urlAddress}: khớp thì IsSync=true, lệch tên/URL thì false', () => {
    const app = [
      node({ id: 'a1', name: 'Menu A', urlAddress: '/A' }),
      node({ id: 'a2', name: 'Menu B', urlAddress: '/B' }),
      node({ id: 'a3', name: 'Menu A', urlAddress: '/A-khac' }),
    ];
    const role = [node({ id: 'r1', name: 'Menu A', urlAddress: '/A' })];
    const rows = joinMenuSync(app, role);
    expect(rows.map((r) => r.isSync)).toEqual([true, false, false]);
  });

  it('demo CIS: 69 dòng đều IsSync=false khi role không chứa cặp nào', () => {
    const cis = Array.from({ length: 69 }, (_, i) => node({ id: `c${i}`, name: `CIS ${i}`, urlAddress: `/cis/${i}` }));
    const role = [node({ id: 'x', name: 'Quan ly he thong', urlAddress: null })];
    const rows = joinMenuSync(cis, role);
    expect(rows).toHaveLength(69);
    expect(rows.filter((r) => r.isSync)).toHaveLength(0);
    expect(rows.filter((r) => !r.isSync)).toHaveLength(69);
  });
});

describe('menu-admin — map user an toàn (dot-63 mục 6)', () => {
  it('normalizeSysUser giữ đúng 12 field đã probe, LOẠI userPassword/userSecretkey', () => {
    const raw = {
      gh: 'bacsi',
      name: 'Bac si Demo',
      departmentCode: 'KS01',
      departmentName: 'Khoa Noi',
      organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      organizeName: null,
      id: '499dba66-3f48-44f5-bf18-e9e42852be19',
      topOrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      account: 'bacsi',
      languageType: null,
      userPassword: 'KHONG-DUOC-LO',
      userSecretkey: 'KHONG-DUOC-LO',
      locked: false,
      zt: '1',
    };
    const row = normalizeSysUser(raw);
    expect(row.account).toBe('bacsi');
    expect(row.name).toBe('Bac si Demo');
    expect(row.departmentName).toBe('Khoa Noi');
    expect(row.locked).toBe(false);
    expect(row).not.toHaveProperty('userPassword');
    expect(row).not.toHaveProperty('userSecretkey');
    expect(JSON.stringify(row)).not.toContain('KHONG-DUOC-LO');
  });
});

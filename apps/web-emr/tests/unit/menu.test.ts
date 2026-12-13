import { describe, expect, it } from 'vitest';
import { groupMenuByWorkspace, normalizeMenuNode, workspaceOf, type MenuNode } from '@/lib/menu';

/**
 * Unit test dot-54 #59 — helper nhóm workspace + parse menu (src/lib/menu.ts).
 * Dữ liệu mẫu lấy từ probe thật 2026-12-13 (GetMenuListbyAppId, code 10000):
 * CIS 69 node / 10 nhóm gốc, EMR 17 node / 4 nhóm gốc — test dùng tập con
 * đủ để phủ mọi quy tắc nhóm + trường hợp node mồ côi của CIS ('Mau').
 */

function node(partial: Partial<MenuNode> & { id: string; name: string }): MenuNode {
  return {
    organizeId: null,
    parentId: null,
    enName: null,
    code: null,
    appId: null,
    icon: null,
    urlAddress: null,
    target: 'iframe',
    px: null,
    description: null,
    zt: '1',
    ...partial,
  };
}

describe('workspaceOf — quy tắc nhóm từ tên nhóm gốc thật', () => {
  it.each([
    ['Tram bac si ngoai tru', 'Khám ngoại trú'],
    ['Tram y ta ngoai tru', 'Khám ngoại trú'],
    ['Benh an ngoai tru', 'Khám ngoại trú'],
    ['Tram bac si noi tru', 'Nội trú'],
    ['Tram y ta Noi tru', 'Nội trú'],
    ['Benh an noi tru', 'Nội trú'],
    ['Khoa Vat tu Quan ly', 'Dược / Vật tư'],
    ['Kham chua tu xa', 'Khám từ xa'],
    ['Benh an dien tu', 'Bệnh án'],
    ['Bao tri ho so dieu duong', 'Điều dưỡng'],
    ['Quan ly mau', 'Quản trị, mẫu & kỹ thuật'],
    ['Cau hinh Quan ly', 'Quản trị, mẫu & kỹ thuật'],
    ['Quan ly goi', 'Quản trị, mẫu & kỹ thuật'],
  ])('%s → %s', (name, expected) => {
    expect(workspaceOf(name)).toBe(expected);
  });
});

describe('groupMenuByWorkspace — nhóm cây phẳng theo workspace', () => {
  it('CIS: 10 nhóm gốc thành 5 workspace, giữ thứ tự gặp đầu tiên', () => {
    const roots = [
      'Kham chua tu xa',
      'Khoa Vat tu Quan ly',
      'Tram bac si ngoai tru',
      'Tram bac si noi tru',
      'Tram y ta ngoai tru',
      'Tram y ta Noi tru',
      'Benh an noi tru',
      'Quan ly goi',
      'Quan ly mau',
      'Quan ly y ky thuat',
    ].map((name, i) => node({ id: `root-${i}`, name }));
    const { groups, orphans } = groupMenuByWorkspace(roots);
    expect(orphans).toEqual([]);
    expect(groups.map((g) => g.workspace)).toEqual([
      'Khám từ xa',
      'Dược / Vật tư',
      'Khám ngoại trú',
      'Nội trú',
      'Quản trị, mẫu & kỹ thuật',
    ]);
    expect(groups.find((g) => g.workspace === 'Khám ngoại trú')?.roots.map((r) => r.node.name)).toEqual([
      'Tram bac si ngoai tru',
      'Tram y ta ngoai tru',
    ]);
    expect(groups.find((g) => g.workspace === 'Nội trú')?.roots.map((r) => r.node.name)).toEqual([
      'Tram bac si noi tru',
      'Tram y ta Noi tru',
      'Benh an noi tru',
    ]);
  });

  it('EMR: 4 nhóm gốc thành 4 workspace', () => {
    const roots = ['Benh an dien tu', 'Benh an ngoai tru', 'Cau hinh Quan ly', 'Bao tri ho so dieu duong'].map(
      (name, i) => node({ id: `emr-root-${i}`, name }),
    );
    const { groups, orphans } = groupMenuByWorkspace(roots);
    expect(orphans).toEqual([]);
    expect(groups.map((g) => g.workspace)).toEqual(['Bệnh án', 'Khám ngoại trú', 'Quản trị, mẫu & kỹ thuật', 'Điều dưỡng']);
  });

  it('con gắn đúng nhóm cha; node mồ côi tách riêng, không tự gắn nhóm khác', () => {
    const nodes = [
      node({ id: 'r1', name: 'Tram bac si ngoai tru' }),
      node({ id: 'c1', name: 'Mo Don thuoc', parentId: 'r1', urlAddress: '/DoctorManage/Prescription/Index' }),
      node({ id: 'c2', name: 'Ho so kham ngoai tru', parentId: 'r1' }),
      // Node mồ côi thật của CIS: parentId d9b1797f… không có trong danh sách trả về.
      node({ id: '8a72d54c-2cb2-4f95-87c4-e02a86fec755', name: 'Mau', parentId: 'd9b1797f-0b09-4e1b-acef-c063437a2620', urlAddress: '/SystemManage/Template/Index' }),
    ];
    const { groups, orphans } = groupMenuByWorkspace(nodes);
    expect(groups).toHaveLength(1);
    expect(groups[0].roots[0].children.map((c) => c.name)).toEqual(['Mo Don thuoc', 'Ho so kham ngoai tru']);
    expect(orphans.map((o) => o.name)).toEqual(['Mau']);
  });
});

describe('normalizeMenuNode — parse 1 node SysModuleVO', () => {
  it('parse đúng node thật (camelCase, nullable)', () => {
    const parsed = normalizeMenuNode({
      id: 'c11271b2-8ffe-459d-bf54-515f30cba23d',
      organizeId: null,
      parentId: '18d68872-7ae2-4913-9f7f-9dbb0cdac820',
      name: 'Don thuoc Mau',
      enName: null,
      code: null,
      appId: null,
      icon: null,
      urlAddress: '/TemplateManage/PresTemplate/Index',
      target: 'iframe',
      px: null,
      description: null,
      zt: '1',
    });
    expect(parsed.name).toBe('Don thuoc Mau');
    expect(parsed.urlAddress).toBe('/TemplateManage/PresTemplate/Index');
    expect(parsed.zt).toBe('1');
  });

  it('thiếu id hoặc name thì throw (không bịa node)', () => {
    expect(() => normalizeMenuNode({ name: 'Khong co id' })).toThrow();
    expect(() => normalizeMenuNode({ id: 'x' })).toThrow();
  });
});

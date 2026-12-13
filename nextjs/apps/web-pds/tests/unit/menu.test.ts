import { describe, expect, it } from 'vitest';
import {
  dedupeMenuNodes,
  groupMenuByWorkspace,
  normalizeMenuNode,
  workspaceOf,
  type MenuNode,
} from '@/lib/menu';

/**
 * Unit test dot-107 #59 — helper nhóm workspace + parse menu (src/lib/menu.ts).
 * Dữ liệu mẫu lấy từ probe thật 2026-12-13 (dot-107 probe-gate, app-token
 * His.NextJS → GetMenuListbyAppId, code 10000): PDS 93 node / 11 nhóm gốc /
 * 0 node mồ côi, tất cả zt=1. OR: 17 node / 3 nhóm gốc / 2 mồ côi.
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

describe('workspaceOf — quy tắc nhóm từ tên nhóm gốc thật của PDS', () => {
  it.each([
    ['Quan ly tu dien', 'Quản trị, mẫu & kỹ thuật'],
    ['Mua sam Quan ly', 'Quản trị, mẫu & kỹ thuật'],
    ['Bao cao', 'Quản trị, mẫu & kỹ thuật'],
    ['Thuoc Co so Thong tin Bao tri', 'Dược / Vật tư'],
    ['Thuoc Thong tin Quan ly', 'Dược / Vật tư'],
    ['Quan ly nhap xuat kho thuoc', 'Dược / Vật tư'],
    ['Quan ly ton kho kho thuoc', 'Dược / Vật tư'],
    ['Quan ly nha thuoc', 'Dược / Vật tư'],
    ['Quan ly ton kho nha thuoc', 'Dược / Vật tư'],
    ['Nha thuoc ngoai tru', 'Khám ngoại trú'],
    ['Nha thuoc noi tru', 'Nội trú'],
    ['Tram bac si ngoai tru', 'Khám ngoại trú'],
    ['Benh an noi tru', 'Nội trú'],
  ])('%s → %s', (name, expected) => {
    expect(workspaceOf(name)).toBe(expected);
  });
});

describe('groupMenuByWorkspace — nhóm cây phẳng theo workspace (PDS thật)', () => {
  it('PDS: 11 nhóm gốc thành 4 workspace, giữ thứ tự gặp đầu tiên', () => {
    const roots = [
      'Quan ly tu dien',
      'Mua sam Quan ly',
      'Thuoc Co so Thong tin Bao tri',
      'Thuoc Thong tin Quan ly',
      'Quan ly nhap xuat kho thuoc',
      'Quan ly ton kho kho thuoc',
      'Quan ly nha thuoc',
      'Quan ly ton kho nha thuoc',
      'Nha thuoc ngoai tru',
      'Nha thuoc noi tru',
      'Bao cao',
    ].map((name, i) => node({ id: `pds-root-${i}`, name }));
    const { groups, orphans } = groupMenuByWorkspace(roots);
    expect(orphans).toEqual([]);
    expect(groups.map((g) => g.workspace)).toEqual([
      'Quản trị, mẫu & kỹ thuật',
      'Dược / Vật tư',
      'Khám ngoại trú',
      'Nội trú',
    ]);
    expect(groups.find((g) => g.workspace === 'Quản trị, mẫu & kỹ thuật')?.roots.map((r) => r.node.name)).toEqual([
      'Quan ly tu dien',
      'Mua sam Quan ly',
      'Bao cao',
    ]);
    expect(groups.find((g) => g.workspace === 'Dược / Vật tư')?.roots.map((r) => r.node.name)).toEqual([
      'Thuoc Co so Thong tin Bao tri',
      'Thuoc Thong tin Quan ly',
      'Quan ly nhap xuat kho thuoc',
      'Quan ly ton kho kho thuoc',
      'Quan ly nha thuoc',
      'Quan ly ton kho nha thuoc',
    ]);
    expect(groups.find((g) => g.workspace === 'Khám ngoại trú')?.roots.map((r) => r.node.name)).toEqual([
      'Nha thuoc ngoai tru',
    ]);
    expect(groups.find((g) => g.workspace === 'Nội trú')?.roots.map((r) => r.node.name)).toEqual([
      'Nha thuoc noi tru',
    ]);
  });

  it('con gắn đúng nhóm cha; tên con trùng nhau ở 2 nhóm cha vẫn giữ đủ (dedupe theo id, không theo tên)', () => {
    const nodes = [
      node({ id: 'r1', name: 'Quan ly nhap xuat kho thuoc' }),
      node({ id: 'r2', name: 'Quan ly nha thuoc' }),
      // 'Tra cuu chung tu' thật: cùng tên, 2 id khác nhau, ở 2 nhóm cha khác nhau.
      node({ id: 'c1', name: 'Tra cuu chung tu', parentId: 'r1', urlAddress: '/BillManage/OutOrInStorageBill/Query' }),
      node({ id: 'c2', name: 'Tra cuu chung tu', parentId: 'r2', urlAddress: '/BillManage/OutOrInStorageBill/Query' }),
      node({ id: 'c3', name: 'Tra cuu ton kho nha thuoc', parentId: 'r1' }),
    ];
    const { groups, orphans } = groupMenuByWorkspace(dedupeMenuNodes(nodes));
    expect(orphans).toEqual([]);
    expect(groups).toHaveLength(1);
    expect(groups[0].roots[0].children.map((c) => c.name)).toEqual([
      'Tra cuu chung tu',
      'Tra cuu ton kho nha thuoc',
    ]);
    expect(groups[0].roots[1].children.map((c) => c.name)).toEqual(['Tra cuu chung tu']);
  });
});

describe('dedupeMenuNodes — trùng id chỉ giữ lần đầu (bài học dot-54)', () => {
  it('node trùng id bị loại, giữ lần xuất hiện đầu; tên trùng nhưng id khác thì giữ', () => {
    const nodes = [
      node({ id: 'dup-1', name: 'Thong ke xuat kho thuoc' }),
      node({ id: 'dup-1', name: 'Thong ke xuat kho thuoc (ban sao)' }),
      node({ id: 'dup-2', name: 'Thong ke xuat kho thuoc' }),
    ];
    const deduped = dedupeMenuNodes(nodes);
    expect(deduped.map((n) => n.id)).toEqual(['dup-1', 'dup-2']);
    expect(deduped[0].name).toBe('Thong ke xuat kho thuoc');
    expect(dedupeMenuNodes([])).toEqual([]);
  });
});

describe('normalizeMenuNode — parse 1 node SysModuleVO', () => {
  it('parse đúng node thật của PDS (camelCase, nullable)', () => {
    const parsed = normalizeMenuNode({
      id: '01801609-7985-4edf-9fda-5f8dadb4e958',
      organizeId: null,
      parentId: null,
      name: 'Quan ly ton kho nha thuoc',
      enName: null,
      code: null,
      appId: null,
      icon: null,
      urlAddress: null,
      target: null,
      px: null,
      description: null,
      zt: '1',
    });
    expect(parsed.name).toBe('Quan ly ton kho nha thuoc');
    expect(parsed.zt).toBe('1');
  });

  it('thiếu id hoặc name thì throw (không bịa node)', () => {
    expect(() => normalizeMenuNode({ name: 'Khong co id' })).toThrow();
    expect(() => normalizeMenuNode({ id: 'x' })).toThrow();
  });
});

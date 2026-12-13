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
 * His.NextJS → GetMenuListbyAppId, code 10000): OR 17 node / 3 nhóm gốc /
 * 2 node mồ côi, tất cả zt=1. PDS: 93 node / 11 nhóm gốc / 0 mồ côi.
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

describe('workspaceOf — quy tắc nhóm từ tên nhóm gốc thật của OR', () => {
  it.each([
    ['Module test', 'Quản trị, mẫu & kỹ thuật'],
    ['Quan ly phau thuat', 'Quản trị, mẫu & kỹ thuật'],
    ['Quan ly tu dien', 'Quản trị, mẫu & kỹ thuật'],
    ['Tram bac si ngoai tru', 'Khám ngoại trú'],
    ['Nha thuoc noi tru', 'Nội trú'],
    ['Khoa Vat tu Quan ly', 'Dược / Vật tư'],
  ])('%s → %s', (name, expected) => {
    expect(workspaceOf(name)).toBe(expected);
  });
});

describe('groupMenuByWorkspace — nhóm cây phẳng theo workspace (OR thật)', () => {
  it('OR: 3 nhóm gốc thành 1 workspace, giữ thứ tự gặp đầu tiên', () => {
    const roots = ['Module test', 'Quan ly phau thuat', 'Quan ly tu dien'].map((name, i) =>
      node({ id: `or-root-${i}`, name }),
    );
    const { groups, orphans } = groupMenuByWorkspace(roots);
    expect(orphans).toEqual([]);
    expect(groups.map((g) => g.workspace)).toEqual(['Quản trị, mẫu & kỹ thuật']);
    expect(groups[0].roots.map((r) => r.node.name)).toEqual([
      'Module test',
      'Quan ly phau thuat',
      'Quan ly tu dien',
    ]);
  });

  it('con gắn đúng nhóm cha; 2 node mồ côi thật của OR tách riêng', () => {
    const nodes = [
      node({ id: '5a6bc0e0-7202-41b7-94c1-630522eaaad2', name: 'Module test' }),
      node({
        id: 'or-child-1',
        name: 'test khung co ban',
        parentId: '5a6bc0e0-7202-41b7-94c1-630522eaaad2',
        urlAddress: '/ORApplyInfo/Index',
      }),
      node({ id: '3527b31d-afe8-434a-9eee-aa27b211997f', name: 'Quan ly phau thuat' }),
      node({
        id: 'or-child-2',
        name: 'Phau thuat Dang ky',
        parentId: '3527b31d-afe8-434a-9eee-aa27b211997f',
        urlAddress: '/Operation/OpApply/ApplyIndex',
      }),
      // 2 node mồ côi thật của OR: parentId 39aa1f52… không có trong danh sách trả về.
      node({
        id: '84c30e9c-62f9-4caa-a2ae-842fd5469426',
        name: 'Phau thuat Dang ky Tra cuu',
        parentId: '39aa1f52-7a62-4fc8-980a-8bb0522dc221',
        urlAddress: '/Operation/OpApply/ApplyQuery',
      }),
      node({
        id: 'a6e5e375-ab97-494b-b2b8-f164c7329e21',
        name: 'Tra cuu chi phi phau thuat',
        parentId: '39aa1f52-7a62-4fc8-980a-8bb0522dc221',
      }),
    ];
    const { groups, orphans } = groupMenuByWorkspace(nodes);
    expect(groups).toHaveLength(1);
    expect(groups[0].roots[0].children.map((c) => c.name)).toEqual(['test khung co ban']);
    expect(groups[0].roots[1].children.map((c) => c.name)).toEqual(['Phau thuat Dang ky']);
    expect(orphans.map((o) => o.name)).toEqual(['Phau thuat Dang ky Tra cuu', 'Tra cuu chi phi phau thuat']);
  });
});

describe('dedupeMenuNodes — trùng id chỉ giữ lần đầu (bài học dot-54)', () => {
  it('node trùng id bị loại, giữ lần xuất hiện đầu; tên trùng nhưng id khác thì giữ', () => {
    const nodes = [
      node({ id: 'dup-1', name: 'Ten phau thuat' }),
      node({ id: 'dup-1', name: 'Ten phau thuat (ban sao)' }),
      node({ id: 'dup-2', name: 'Ten phau thuat' }),
    ];
    const deduped = dedupeMenuNodes(nodes);
    expect(deduped.map((n) => n.id)).toEqual(['dup-1', 'dup-2']);
    expect(deduped[0].name).toBe('Ten phau thuat');
    expect(dedupeMenuNodes([])).toEqual([]);
  });
});

describe('normalizeMenuNode — parse 1 node SysModuleVO', () => {
  it('parse đúng node thật của OR (camelCase, nullable)', () => {
    const parsed = normalizeMenuNode({
      id: '3527b31d-afe8-434a-9eee-aa27b211997f',
      organizeId: null,
      parentId: null,
      name: 'Quan ly phau thuat',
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
    expect(parsed.name).toBe('Quan ly phau thuat');
    expect(parsed.zt).toBe('1');
  });

  it('thiếu id hoặc name thì throw (không bịa node)', () => {
    expect(() => normalizeMenuNode({ name: 'Khong co id' })).toThrow();
    expect(() => normalizeMenuNode({ id: 'x' })).toThrow();
  });
});

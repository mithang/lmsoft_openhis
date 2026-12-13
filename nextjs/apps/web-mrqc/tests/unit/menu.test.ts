import { describe, expect, it } from 'vitest';
import { groupMenuByWorkspace, normalizeMenuNode, workspaceOf, type MenuNode } from '@/lib/menu';

/**
 * Unit test dot-54 (#59) — helper nhóm workspace + parse menu.
 * Fixture = 5 node thật của AppId MRQC (probe dot-54, GetMenuListbyAppId
 * code 10000): 1 root + 4 con, tất cả thuộc workspace Chung.
 */
const n = (id: string, parentId: string | null, name: string, target = 'iframe'): MenuNode => ({
  id,
  parentId,
  name,
  urlAddress: target === 'iframe' ? `/Qc/${name.replaceAll(' ', '')}` : '',
  target,
});

const MRQC_NODES: MenuNode[] = [
  n('20d5a18a-62d5-4ba4-b806-fb97a710f782', null, 'Kiem soat chat luong Quan ly', 'expand'),
  n('b253216d-ed55-4538-aad7-c3a7902c7239', '20d5a18a-62d5-4ba4-b806-fb97a710f782', 'Kiem soat chat luong Hang muc Bao tri'),
  n('24a940d0-badd-48fe-a97b-591d8c4f1932', '20d5a18a-62d5-4ba4-b806-fb97a710f782', 'Trung tam kiem soat chat luong'),
  n('a9a0e765-671c-4a1c-8c79-1b5e9209a2f0', '20d5a18a-62d5-4ba4-b806-fb97a710f782', 'Tra cuu thong bao kiem soat chat luong'),
  n('d47ca016-202a-4dbb-b688-8bef57890553', '20d5a18a-62d5-4ba4-b806-fb97a710f782', 'Kiem soat chat luong Benh an Dang ky'),
];

describe('normalizeMenuNode', () => {
  it('chuẩn hóa camelCase từ BaseAPI', () => {
    expect(
      normalizeMenuNode({
        id: 'x',
        parentId: 'p',
        name: 'Trung tam kiem soat chat luong',
        urlAddress: '/Qc/Center',
        target: 'iframe',
      }),
    ).toEqual({
      id: 'x',
      parentId: 'p',
      name: 'Trung tam kiem soat chat luong',
      urlAddress: '/Qc/Center',
      target: 'iframe',
    });
  });

  it('chấp nhận PascalCase', () => {
    const node = normalizeMenuNode({ Id: 'y', ParentId: null, Name: 'Quan ly', UrlAddress: '/A', Target: 'expand' });
    expect(node.id).toBe('y');
    expect(node.parentId).toBeNull();
    expect(node.name).toBe('Quan ly');
  });
});

describe('workspaceOf', () => {
  it('xếp đúng 5 workspace theo từ khóa', () => {
    expect(workspaceOf('Ngoai tru Lich truc Bao cao thong ke')).toBe('Ngoại trú');
    expect(workspaceOf('Noi tru Bao cao thong ke')).toBe('Nội trú');
    expect(workspaceOf('Phan loai lon thu phi')).toBe('Viện phí');
    expect(workspaceOf('Chan doan benh')).toBe('Chung');
  });

  it('ưu tiên từ khóa đầu tiên: chứa cả noi tru và thu phi → Nội trú', () => {
    expect(workspaceOf('Noi tru Bao cao thu phi')).toBe('Nội trú');
  });

  it('không phân biệt dấu/hoa-thường', () => {
    expect(workspaceOf('Nội trú Báo cáo')).toBe('Nội trú');
    expect(workspaceOf('DƯỢC')).toBe('Dược');
  });
});

describe('groupMenuByWorkspace (5 node thật MRQC)', () => {
  it('chỉ có 1 section Chung (4 mục con + 1 root = 5 node)', () => {
    const sections = groupMenuByWorkspace(MRQC_NODES);
    expect(sections.map((s) => s.workspace)).toEqual(['Chung']);
    expect(sections[0]!.groups).toHaveLength(1);
    expect(sections[0]!.groups[0]!.rootName).toBe('Kiem soat chat luong Quan ly');
    expect(sections[0]!.groups[0]!.items.map((i) => i.name)).toEqual([
      'Kiem soat chat luong Hang muc Bao tri',
      'Trung tam kiem soat chat luong',
      'Tra cuu thong bao kiem soat chat luong',
      'Kiem soat chat luong Benh an Dang ky',
    ]);
  });
});

import { describe, expect, it } from 'vitest';
import { buildMenuTree, dedupeMenuNodes, type MenuNode } from '@/lib/menu-admin';
import { normalizeRegApp } from '@/lib/reg-apps';

const node = (id: string, parentId: string | null, name: string): MenuNode => ({
  id, parentId, name, urlAddress: `/${id}`,
});

describe('dot-162 sso-index menu + ứng dụng thật', () => {
  it('dedupe GetMenuList trùng 2× theo id, giữ bản đầu', () => {
    const nodes = [node('a', null, 'A'), node('b', 'a', 'B'), node('a', null, 'A trùng'), node('b', 'a', 'B trùng')];
    expect(dedupeMenuNodes(nodes).map((n) => n.id)).toEqual(['a', 'b']);
  });

  it('buildMenuTree xếp con vào cha, node mồ côi tách riêng', () => {
    const tree = buildMenuTree([node('a', null, 'A'), node('b', 'a', 'B'), node('c', 'thieu', 'C')]);
    expect(tree.roots).toHaveLength(1);
    expect(tree.roots[0]?.children.map((n) => n.id)).toEqual(['b']);
    expect(tree.orphans.map((n) => n.id)).toEqual(['c']);
  });

  it('normalizeRegApp giữ host/domain để dựng link ứng dụng', () => {
    const app = normalizeRegApp({ AuthId: '1', AppId: 'EMR', AppName: 'Bệnh án', Host: 'http://127.0.0.1:5235', AuthType: 1 });
    expect(app).toMatchObject({ appId: 'EMR', host: 'http://127.0.0.1:5235', authType: 1 });
  });
});

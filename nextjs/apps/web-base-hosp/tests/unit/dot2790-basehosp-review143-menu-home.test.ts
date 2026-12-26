import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildDynamicMenu,
  parseMenuResponse,
  pinnedNavItems,
  type DynamicMenuItem,
} from '@/lib/dynamic-menu';

/**
 * dot-2790 review143 slice1 (X-03/A020, residual r142): menu động
 * normal (authorized) thiếu link Trang chủ '/' khi cây Sys_Module
 * được cấp không chứa trang chủ/thông báo — người dùng vào sâu
 * không có đường về đầu nav. Senior tự approve (quy trình 6 bước;
 * mẫu admin console healthcare: mục ghim đầu nav luôn hiện, phần
 * theo quyền nằm dưới): khi menu động OK luôn ghim Trang chủ +
 * Thông báo hệ thống ở đầu nav (tầng hiển thị DynamicMenuNav qua
 * helper thuần pinnedNavItems), cây authorized gốc giữ nguyên để
 * không phá khóa dot-2768/2784; fallback/empty/đang tải giữ đúng
 * tập tối thiểu dot-2784, không nhân đôi.
 */

const appRoot = join(__dirname, '..', '..');
const nav = readFileSync(
  join(appRoot, 'src', 'components', 'DynamicMenuNav.tsx'),
  'utf8',
);
const doc = readFileSync(join(appRoot, 'docs', 'menu-matrix.md'), 'utf8');

function hrefs(items: DynamicMenuItem[]): string[] {
  return items.flatMap((i) => [
    ...(i.href ? [i.href] : []),
    ...hrefs(i.children),
  ]);
}

const grantedNoHome = [
  {
    id: 'g',
    parentId: null,
    name: 'Tổ chức',
    urlAddress: null,
    ChildNodes: [
      {
        id: 'c',
        parentId: 'g',
        name: 'Người dùng',
        urlAddress: '/User/Index',
        ChildNodes: [],
      },
    ],
  },
];

describe('dot-2790 menu authorized luôn có Trang chủ + Thông báo đầu nav', () => {
  it('cây được cấp thiếu / và /thong-bao: ghim 2 mục đầu, menu quyền giữ nguyên phía dưới', () => {
    const state = buildDynamicMenu(grantedNoHome);
    expect(state.kind).toBe('authorized');
    // Cây gốc không bị sửa (khóa dot-2768/2784 còn nguyên).
    expect(hrefs(state.items)).toEqual(['/to-chuc/nguoi-dung']);
    const items = pinnedNavItems(state);
    expect(items.slice(0, 2).map((i) => [i.label, i.href])).toEqual([
      ['Trang chủ', '/'],
      ['Thông báo hệ thống', '/thong-bao'],
    ]);
    expect(hrefs(items)).toEqual(['/', '/thong-bao', '/to-chuc/nguoi-dung']);
  });

  it('root authorizeMenu=null dựng từ data phẳng cũng được ghim đầu nav', () => {
    const state = parseMenuResponse({
      ok: true,
      authorizeMenu: null,
      data: [
        {
          id: 'r1',
          parentId: null,
          name: 'Vai trò',
          urlAddress: '/Role/Index',
        },
      ],
    });
    expect(state.kind).toBe('authorized');
    expect(hrefs(pinnedNavItems(state))).toEqual([
      '/',
      '/thong-bao',
      '/to-chuc/vai-tro',
    ]);
  });

  it('cây đã chứa / hoặc /thong-bao (kể cả lồng nhóm): không trùng link, vẫn đầu nav', () => {
    const state = buildDynamicMenu([
      {
        id: 'home',
        parentId: null,
        name: 'Trang chủ gốc',
        urlAddress: '/',
        ChildNodes: [],
      },
      {
        id: 'g',
        parentId: null,
        name: 'Hệ thống',
        urlAddress: null,
        ChildNodes: [
          {
            id: 'n',
            parentId: 'g',
            name: 'Thông báo',
            urlAddress: '/thong-bao',
            ChildNodes: [],
          },
          {
            id: 'c',
            parentId: 'g',
            name: 'Người dùng',
            urlAddress: '/User/Index',
            ChildNodes: [],
          },
        ],
      },
    ]);
    expect(state.kind).toBe('authorized');
    const items = pinnedNavItems(state);
    expect(hrefs(items)).toEqual(['/', '/thong-bao', '/to-chuc/nguoi-dung']);
    expect(items[0].label).toBe('Trang chủ');
    expect(items[1].label).toBe('Thông báo hệ thống');
  });

  it('nút href ghim có con: giữ con dưới nhãn nhóm, link ghim chỉ 1 lần đầu nav', () => {
    const state = buildDynamicMenu([
      {
        id: 'home',
        parentId: null,
        name: 'Tổng quan',
        urlAddress: '/',
        ChildNodes: [
          {
            id: 'c',
            parentId: 'home',
            name: 'Người dùng',
            urlAddress: '/User/Index',
            ChildNodes: [],
          },
        ],
      },
    ]);
    const items = pinnedNavItems(state);
    expect(hrefs(items)).toEqual(['/', '/thong-bao', '/to-chuc/nguoi-dung']);
    const group = items.find((i) => i.label === 'Tổng quan');
    expect(group?.href).toBeNull();
    expect(hrefs(group?.children ?? [])).toEqual(['/to-chuc/nguoi-dung']);
  });
});

describe('dot-2790 fallback tối thiểu dot-2784 không bị phá', () => {
  it('fallback/empty: đúng 2 mục tối thiểu, không ghim thêm, giữ message', () => {
    for (const state of [
      buildDynamicMenu('hong'),
      buildDynamicMenu([]),
      parseMenuResponse({ ok: false }),
    ]) {
      expect(state.kind).not.toBe('authorized');
      expect(pinnedNavItems(state)).toEqual(state.items);
      expect(hrefs(pinnedNavItems(state))).toEqual(['/', '/thong-bao']);
      expect(state.message).toBeTruthy();
    }
  });

  it('DynamicMenuNav render qua pinnedNavItems, không sửa Shell, không cache menu cũ', () => {
    expect(nav).toContain('pinnedNavItems(state)');
    expect(nav).not.toContain('cachedMenu');
    expect(nav).toContain('LOADING_STATE');
    // Không nhúng full menu tĩnh vào component.
    expect(nav).not.toContain('/to-chuc/nguoi-dung');
    expect(doc).toContain('dot-2790');
    expect(doc).toContain('PARTIAL');
  });
});

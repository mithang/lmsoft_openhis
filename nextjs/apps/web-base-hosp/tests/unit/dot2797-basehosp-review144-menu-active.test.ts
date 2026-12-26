import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  activeMenuItem,
  buildDynamicMenu,
  pinnedNavItems,
  resolveMenuHref,
  type DynamicMenuItem,
} from '@/lib/dynamic-menu';

/**
 * dot-2797 review144 slice2 (X-03/A020, residual sau dot-2790 ghim
 * Trang chủ/Thông báo). Audit tìm 2 defect thật:
 * 1. DynamicMenuNav chỉ active khi pathname === href đúng tuyệt đối:
 *    vào trang chi tiết lồng dưới mục menu (vd
 *    /to-chuc/nguoi-dung/[account], /du-lieu-co-ban/danh-muc-thuoc/
 *    [ypCode] — page thật trong src/app) thì nav mất hẳn highlight +
 *    aria-current, người dùng không biết đang ở mục nào. Ngược lại
 *    cha + con trùng đích (Index/Form cùng trang Next) cùng
 *    aria-current="page" một lúc — sai a11y (chỉ 1 trang hiện tại).
 * 2. resolveMenuHref: urlAddress MVC có "/" cuối được legacy resolver
 *    chuẩn hóa (segments) nhưng href Next đã biết có "/" cuối
 *    (/to-chuc/nguoi-dung/) lại bị loại + đếm unmapped — mục đã được
 *    cấp biến mất khỏi nav chỉ vì dấu "/" cuối do quản trị nhập.
 * Senior tự approve (quy trình 6 bước; mẫu admin console healthcare
 * Epic/Cerner/Oracle Health: sidebar giữ ngữ cảnh mục cha ở trang
 * chi tiết, đúng 1 mục current): helper thuần activeMenuItem chọn
 * href khớp dài nhất theo biên segment (Trang chủ "/" chỉ khớp đúng
 * "/"), trả đúng 1 node; chuẩn hóa 1 dấu "/" cuối cho href Next đã
 * biết, vẫn fail-closed với route lạ/external//login.
 */

const appRoot = join(__dirname, '..', '..');
const nav = readFileSync(
  join(appRoot, 'src', 'components', 'DynamicMenuNav.tsx'),
  'utf8',
);
const doc = readFileSync(join(appRoot, 'docs', 'menu-matrix.md'), 'utf8');

function item(
  id: string,
  href: string | null,
  children: DynamicMenuItem[] = [],
): DynamicMenuItem {
  return { id, label: id, href, children };
}

const tree: DynamicMenuItem[] = [
  item('pinned-home', '/'),
  item('pinned-notice', '/thong-bao'),
  item('org', '/to-chuc', [
    item('users', '/to-chuc/nguoi-dung'),
    item('roles', '/to-chuc/vai-tro'),
  ]),
  item('meds', '/du-lieu-co-ban/danh-muc-thuoc'),
  item('med', '/du-lieu-co-ban/thuoc'),
];

describe('dot-2797 active menu ở trang chi tiết lồng dưới mục được cấp', () => {
  it('trang chi tiết [account]/[ypCode] active đúng mục cha dài nhất', () => {
    expect(
      activeMenuItem(tree, '/to-chuc/nguoi-dung/000000')?.id,
    ).toBe('users');
    expect(
      activeMenuItem(tree, '/du-lieu-co-ban/danh-muc-thuoc/YP001')?.id,
    ).toBe('meds');
    // Khớp đúng tuyệt đối vẫn thắng mục cha ngắn hơn.
    expect(activeMenuItem(tree, '/to-chuc/vai-tro')?.id).toBe('roles');
    expect(activeMenuItem(tree, '/to-chuc')?.id).toBe('org');
    expect(activeMenuItem(tree, '/thong-bao')?.id).toBe('pinned-notice');
  });

  it('Trang chủ "/" chỉ active ở đúng "/", không nuốt mọi trang', () => {
    expect(activeMenuItem(tree, '/')?.id).toBe('pinned-home');
    expect(activeMenuItem(tree, '/gioi-thieu')).toBeNull();
    expect(activeMenuItem(tree, '/login')).toBeNull();
  });

  it('khớp theo biên segment: tiền tố chuỗi không đủ, "/" cuối vẫn khớp', () => {
    // /du-lieu-co-ban/thuoc là tiền tố chuỗi của .../thuoc-x nhưng
    // khác segment — không được active nhầm.
    expect(activeMenuItem(tree, '/du-lieu-co-ban/thuoc-x')).toBeNull();
    expect(activeMenuItem(tree, '/to-chucx/nguoi-dung')).toBeNull();
    expect(activeMenuItem(tree, '/to-chuc/nguoi-dung/')?.id).toBe('users');
    expect(activeMenuItem(tree, null)).toBeNull();
    expect(activeMenuItem(tree, '')).toBeNull();
    expect(activeMenuItem([], '/to-chuc')).toBeNull();
  });

  it('cha + con trùng đích: chỉ đúng 1 node current (node đầu dài nhất)', () => {
    const dup = [
      item('parent', '/to-chuc', [item('child', '/to-chuc')]),
      item('sibling-dup', '/to-chuc'),
    ];
    const active = activeMenuItem(dup, '/to-chuc');
    expect(active).toBe(dup[0]);
    // So theo tham chiếu node trong component: không node nào khác
    // cùng aria-current dù trùng id/href.
    const sameId = [item('x', '/to-chuc'), item('x', '/to-chuc')];
    expect(activeMenuItem(sameId, '/to-chuc')).toBe(sameId[0]);
  });

  it('menu authorized thật qua pinnedNavItems: chi tiết vẫn active mục quyền', () => {
    const state = buildDynamicMenu([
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
    ]);
    const items = pinnedNavItems(state);
    expect(
      activeMenuItem(items, '/to-chuc/nguoi-dung/000000')?.id,
    ).toBe('c');
    expect(activeMenuItem(items, '/')?.id).toBe('pinned-home');
  });
});

describe('dot-2797 href Next đã biết có "/" cuối không bị loại khỏi menu cấp', () => {
  it('chuẩn hóa 1 dấu "/" cuối, vẫn fail-closed route lạ/external/login', () => {
    expect(resolveMenuHref('/to-chuc/nguoi-dung/')).toBe(
      '/to-chuc/nguoi-dung',
    );
    expect(resolveMenuHref('/thong-bao/')).toBe('/thong-bao');
    expect(resolveMenuHref('/')).toBe('/');
    // Legacy MVC "/" cuối đã map từ trước — giữ nguyên nhất quán.
    expect(resolveMenuHref('/User/Index/')).toBe('/to-chuc/nguoi-dung');
    for (const bad of [
      '/to-chuc/khong-co-trang-nay/',
      '/login/',
      '//evil.example/x/',
      'https://evil.example/to-chuc/',
      '/to-chuc//nguoi-dung',
    ]) {
      expect(resolveMenuHref(bad), bad).toBeNull();
    }
  });

  it('cây cấp urlAddress "/" cuối hiện mục, không đếm unmapped', () => {
    const state = buildDynamicMenu([
      {
        id: 'c',
        parentId: null,
        name: 'Người dùng',
        urlAddress: '/to-chuc/nguoi-dung/',
        ChildNodes: [],
      },
    ]);
    expect(state.kind).toBe('authorized');
    expect(state.unmappedCount).toBe(0);
    expect(state.items[0]?.href).toBe('/to-chuc/nguoi-dung');
  });
});

describe('dot-2797 DynamicMenuNav dùng activeMenuItem, không sửa Shell', () => {
  it('component tính 1 active node + giữ ghim dot-2790, doc ghi dot-2797', () => {
    expect(nav).toContain('activeMenuItem(items, pathname)');
    expect(nav).toContain('pinnedNavItems(state)');
    expect(nav).toContain('aria-current');
    // Không quay lại so khớp tuyệt đối từng mục.
    expect(nav).not.toContain('pathname === item.href');
    expect(
      existsSync(join(appRoot, 'src', 'app', 'to-chuc', 'nguoi-dung', '[account]', 'page.tsx')),
    ).toBe(true);
    expect(doc).toContain('dot-2797');
    expect(doc).toContain('PARTIAL');
  });
});

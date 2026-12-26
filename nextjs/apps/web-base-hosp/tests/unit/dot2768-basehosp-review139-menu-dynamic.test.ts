import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  FALLBACK_MENU_ITEMS,
  KNOWN_NEXT_HREFS,
  buildDynamicMenu,
  fetchDynamicMenu,
  parseMenuResponse,
  resolveMenuHref,
  type DynamicMenuItem,
} from '@/lib/dynamic-menu';

/**
 * dot-2768 review139 slice5 (X-03/A020, quyết định VN nhóm 3/4 mục 5):
 * menu động theo Sys_Module/quyền user qua BFF /api/menu
 * (authorizeMenu), fallback tối thiểu khi API lỗi — tuyệt đối không
 * fallback full menu tĩnh 61 mục. Shell.tsx parent-only: slice này
 * giao lib + component sẵn sàng nối, không sửa Shell.
 */

const appRoot = join(__dirname, '..', '..');

const node = (over: Record<string, unknown>) => ({
  id: 'm1',
  parentId: null,
  name: 'Nhóm',
  urlAddress: null,
  ChildNodes: [],
  ...over,
});

function hrefs(items: DynamicMenuItem[]): string[] {
  return items.flatMap((i) => [
    ...(i.href ? [i.href] : []),
    ...hrefs(i.children),
  ]);
}

describe('dot-2768 menu động: 2 tập quyền khác nhau ra menu khác nhau', () => {
  const quyenA = [
    node({
      id: 'g-org',
      name: 'Tổ chức',
      ChildNodes: [
        node({ id: 'a1', parentId: 'g-org', name: 'Tổ chức', urlAddress: '/Sys/Organize/Index' }),
        node({ id: 'a2', parentId: 'g-org', name: 'Nhân viên', urlAddress: '/Staff/Index' }),
      ],
    }),
  ];
  const quyenB = [
    node({
      id: 'g-med',
      name: 'Dược',
      ChildNodes: [
        node({ id: 'b1', parentId: 'g-med', name: 'Thuốc', urlAddress: '/SysMedicine/Index' }),
        node({ id: 'b2', parentId: 'g-med', name: 'Giường bệnh', urlAddress: '/SysWardBed/Index' }),
      ],
    }),
  ];

  it('mỗi user chỉ thấy menu được cấp (least-privilege hiển thị)', () => {
    const a = buildDynamicMenu(quyenA);
    const b = buildDynamicMenu(quyenB);
    expect(a.kind).toBe('authorized');
    expect(b.kind).toBe('authorized');
    expect(hrefs(a.items)).toEqual(['/to-chuc', '/to-chuc/nhan-vien']);
    expect(hrefs(b.items)).toEqual([
      '/du-lieu-co-ban/thuoc',
      '/thanh-toan/giuong-benh',
    ]);
    expect(hrefs(a.items)).not.toEqual(hrefs(b.items));
    // Không rò mục ngoài quyền của tập còn lại / menu hệ thống nhạy cảm.
    expect(hrefs(a.items)).not.toContain('/du-lieu-co-ban/thuoc');
    expect(hrefs(b.items)).not.toContain('/to-chuc/nguoi-dung');
    expect(hrefs(a.items)).not.toContain('/he-thong/cau-hinh-toan-cuc');
  });

  it('qua fetchDynamicMenu: 2 response quyền khác nhau, cùng endpoint /api/menu', async () => {
    const seen: string[] = [];
    const mk = (tree: unknown) => async (url: string) => {
      seen.push(url);
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, authorizeMenu: tree, data: [] }),
      } as Response;
    };
    const a = await fetchDynamicMenu(mk(quyenA) as typeof fetch);
    const b = await fetchDynamicMenu(mk(quyenB) as typeof fetch);
    expect(seen).toEqual(['/api/menu', '/api/menu']);
    expect(hrefs(a.items)).not.toEqual(hrefs(b.items));
  });
});

describe('dot-2768 fallback tối thiểu, không bao giờ full menu', () => {
  it('hằng fallback đúng trang chủ + thông báo, đều là page thật', () => {
    expect(FALLBACK_MENU_ITEMS.map((i) => i.href)).toEqual(['/', '/thong-bao']);
    for (const item of FALLBACK_MENU_ITEMS) {
      const page = join(
        appRoot,
        'src',
        'app',
        item.href === '/' ? '' : (item.href as string),
        'page.tsx',
      );
      expect(existsSync(page), item.href as string).toBe(true);
    }
  });

  it('API lỗi mạng / 502 / payload hỏng / ok=false đều về fallback tối thiểu', async () => {
    const throwing = (async () => {
      throw new Error('network down');
    }) as unknown as typeof fetch;
    const bad502 = (async () =>
      ({
        ok: false,
        status: 502,
        json: async () => ({ ok: false, error: 'upstream' }),
      }) as Response) as unknown as typeof fetch;
    for (const state of [
      await fetchDynamicMenu(throwing),
      await fetchDynamicMenu(bad502),
      parseMenuResponse(null),
      parseMenuResponse({ ok: false, error: 'x' }),
      parseMenuResponse({ ok: true, authorizeMenu: 'khong-phai-cay' }),
      parseMenuResponse({ ok: true, authorizeMenu: [{ id: 1 }] }),
      buildDynamicMenu(null),
      buildDynamicMenu(undefined),
    ]) {
      expect(state.kind).toBe('fallback');
      expect(hrefs(state.items)).toEqual(['/', '/thong-bao']);
      expect(state.items.length).toBeLessThan(KNOWN_NEXT_HREFS.length);
      expect(hrefs(state.items)).not.toContain('/to-chuc/nguoi-dung');
      expect(state.message).toBeTruthy();
    }
  });

  it('menu rỗng (chưa được cấp quyền) là empty + tối thiểu, không full menu', () => {
    const state = buildDynamicMenu([]);
    expect(state.kind).toBe('empty');
    expect(hrefs(state.items)).toEqual(['/', '/thong-bao']);
    expect(state.message).toContain('chưa được cấp');
  });

  it('root authorizeMenu=null dựng từ data phẳng được cấp, thiếu data thì fallback', () => {
    const root = parseMenuResponse({
      ok: true,
      authorizeMenu: null,
      data: [
        { id: 'g', parentId: null, name: 'Tổ chức', urlAddress: null },
        { id: 'c', parentId: 'g', name: 'Vai trò', urlAddress: '/Role/Index' },
      ],
    });
    expect(root.kind).toBe('authorized');
    expect(hrefs(root.items)).toEqual(['/to-chuc/vai-tro']);
    // dot-2815: data=[] tường minh là rỗng thật -> empty; thiếu
    // data mới fallback (không đoán rỗng).
    const emptyData = parseMenuResponse({ ok: true, authorizeMenu: null, data: [] });
    expect(emptyData.kind).toBe('empty');
    expect(hrefs(emptyData.items)).toEqual(['/', '/thong-bao']);
    const noData = parseMenuResponse({ ok: true, authorizeMenu: null });
    expect(noData.kind).toBe('fallback');
    expect(hrefs(noData.items)).toEqual(['/', '/thong-bao']);
  });
});

describe('dot-2768 map urlAddress Sys_Module -> route Next fail-closed', () => {
  it('legacy MVC, alias Index và href Next đã biết đều map đúng', () => {
    expect(resolveMenuHref('/Sys/Organize/Index')).toBe('/to-chuc');
    expect(resolveMenuHref('/Staff')).toBe('/to-chuc/nhan-vien');
    expect(resolveMenuHref('/to-chuc/vai-tro')).toBe('/to-chuc/vai-tro');
    expect(resolveMenuHref('/Home/Default')).toBe('/');
    expect(resolveMenuHref(null)).toBeNull();
    expect(resolveMenuHref('')).toBeNull();
  });

  it('external / javascript / protocol-relative / route lạ bị loại, không link chết', () => {
    for (const bad of [
      'https://evil.example/x',
      '//evil.example/x',
      'javascript:alert(1)',
      'data:text/html,x',
      '/KhongCo/Index',
      '/to-chuc/khong-co-trang-nay',
      '/login',
      '\\\\evil',
    ]) {
      expect(resolveMenuHref(bad), bad).toBeNull();
    }
    const state = buildDynamicMenu([
      node({
        id: 'g',
        name: 'Nhóm',
        ChildNodes: [
          node({ id: 'x', parentId: 'g', name: 'Lạ', urlAddress: 'https://evil.example' }),
          node({ id: 'y', parentId: 'g', name: 'Vai trò', urlAddress: '/Role/Index' }),
        ],
      }),
      node({
        id: 'g2',
        name: 'Nhóm toàn link hỏng',
        ChildNodes: [
          node({ id: 'z', parentId: 'g2', name: 'Hỏng', urlAddress: '/KhongCo/Index' }),
        ],
      }),
    ]);
    expect(state.kind).toBe('authorized');
    expect(hrefs(state.items)).toEqual(['/to-chuc/vai-tro']);
    expect(state.unmappedCount).toBe(2);
    expect(state.items.map((i) => i.label)).toEqual(['Nhóm']);
  });

  it('trùng đích trong cùng nhóm (Form/Index) chỉ hiện một mục', () => {
    const state = buildDynamicMenu([
      node({
        id: 'g',
        name: 'Tổ chức',
        ChildNodes: [
          node({ id: 'a', parentId: 'g', name: 'Tổ chức', urlAddress: '/Sys/Organize/Index' }),
          node({ id: 'b', parentId: 'g', name: 'Thêm tổ chức', urlAddress: '/Sys/Organize/Form' }),
        ],
      }),
    ]);
    expect(hrefs(state.items)).toEqual(['/to-chuc']);
  });

  it('KNOWN_NEXT_HREFS 61 href duy nhất; dot-2770 Shell đã nối DynamicMenuNav', () => {
    const shell = readFileSync(
      join(appRoot, 'src', 'components', 'Shell.tsx'),
      'utf8',
    );
    expect(KNOWN_NEXT_HREFS.length).toBe(61);
    expect(new Set(KNOWN_NEXT_HREFS).size).toBe(61);
    // dot-2770 review140: NAV tĩnh đã bỏ, Shell render menu động.
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
    expect(shell).not.toContain('const NAV');
  });
});

describe('dot-2768 component menu động (dot-2770 đã nối Shell)', () => {
  const compPath = join(appRoot, 'src', 'components', 'DynamicMenuNav.tsx');
  const comp = existsSync(compPath) ? readFileSync(compPath, 'utf8') : '';

  it('client component fetch menu động, a11y + touch target, không NAV tĩnh', () => {
    expect(comp).toContain("'use client'");
    expect(comp).toContain('fetchDynamicMenu');
    expect(comp).toContain('aria-current');
    expect(comp).toContain('min-h-[44px]');
    expect(comp).toContain("loading ? 'status' : 'alert'");
    expect(comp).toContain('LogoutButton');
    // Không nhúng lại full menu tĩnh vào component (fallback không full).
    expect(comp).not.toContain('/to-chuc/nguoi-dung');
    expect(comp).not.toContain('/he-thong/cau-hinh-toan-cuc');
  });

  it('lib thuần client-safe: không node:*, không secret/env', () => {
    const lib = readFileSync(join(appRoot, 'src', 'lib', 'dynamic-menu.ts'), 'utf8');
    expect(lib).not.toMatch(/from 'node:/);
    expect(lib).not.toContain('process.env');
    expect(lib).toContain('quyết định');
  });
});

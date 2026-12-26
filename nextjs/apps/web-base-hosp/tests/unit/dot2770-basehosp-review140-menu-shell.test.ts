import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  FALLBACK_MENU_ITEMS,
  KNOWN_NEXT_HREFS,
  fetchDynamicMenu,
} from '@/lib/dynamic-menu';

/**
 * dot-2770 review140 slice1 (X-03/A020): nối DynamicMenuNav vào Shell.
 * Senior tự approve (quy trình 6 bước, quyết định VN nhóm 3/4 mục 5):
 * Shell không có slot nav và mọi page import Shell trực tiếp nên sửa
 * Shell tối thiểu phần nav là bắt buộc — chỉ thay khối <nav> NAV tĩnh
 * bằng <DynamicMenuNav userCode>, giữ nguyên skip-link/aside/main/
 * LogoutButton. Lỗi/rỗng/đang tải -> fallback tĩnh tối thiểu
 * trang chủ + thông báo (+ đăng xuất Shell giữ), tuyệt đối không
 * full menu 61 mục. (dot-2784 bỏ cache SWR hiển thị menu cũ:
 * /api/menu bị chặn/treo không lộ menu không còn quyền.)
 */

const appRoot = join(__dirname, '..', '..');
const shell = readFileSync(
  join(appRoot, 'src', 'components', 'Shell.tsx'),
  'utf8',
);
const nav = readFileSync(
  join(appRoot, 'src', 'components', 'DynamicMenuNav.tsx'),
  'utf8',
);
const doc = readFileSync(join(appRoot, 'docs', 'menu-matrix.md'), 'utf8');

function docCount(key: string): number {
  const match = doc.match(
    new RegExp(`\\|\\s*\`${key}\`\\s*\\|\\s*(\\d+)\\s*\\|`),
  );
  return match ? Number(match[1]) : -1;
}

describe('dot-2770 Shell nối DynamicMenuNav (chỉ phần nav)', () => {
  it('Shell render DynamicMenuNav theo userCode, bỏ NAV tĩnh + BLOCKED-JWT stale', () => {
    expect(shell).toContain("import { DynamicMenuNav } from './DynamicMenuNav';");
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
    expect(shell).not.toContain('const NAV');
    expect(shell).not.toContain('BLOCKED-JWT');
    expect(shell).not.toMatch(/href: '\//);
    expect(shell).not.toContain('usePathname');
  });

  it('Shell giữ nguyên khung ngoài nav: skip-link, main landmark, đăng xuất', () => {
    expect(shell).toContain('href="#base-hosp-main-content"');
    expect(shell).toContain('id="base-hosp-main-content"');
    expect(shell).toContain('<LogoutButton />');
    expect(shell).toContain('Viet HIS — Base HOSP');
  });

  it('ma trận menu khớp trạng thái đã nối', () => {
    expect(docCount('shell-nav-groups')).toBe(0);
    expect(docCount('shell-nav-items')).toBe(0);
    expect(docCount('shell-menu-consumers')).toBe(1);
    expect(docCount('known-next-hrefs')).toBe(KNOWN_NEXT_HREFS.length);
    expect(docCount('fallback-menu-items')).toBe(FALLBACK_MENU_ITEMS.length);
    expect(doc).toContain('dot-2770');
  });
});

describe('dot-2770 fallback tĩnh tối thiểu khi lỗi/rỗng', () => {
  it('lỗi HTTP/mạng -> đúng trang chủ + thông báo, không full menu', async () => {
    const http500 = (async () =>
      new Response('err', { status: 502 })) as typeof fetch;
    const network = (async () => {
      throw new Error('down');
    }) as typeof fetch;
    for (const fetchFn of [http500, network]) {
      const state = await fetchDynamicMenu(fetchFn);
      expect(state.kind).toBe('fallback');
      expect(state.items.map((i) => i.href)).toEqual(['/', '/thong-bao']);
      expect(state.message).toBeTruthy();
    }
  });

  it('menu rỗng (chưa cấp quyền) -> empty tối thiểu, phân biệt lỗi', async () => {
    const empty = (async () =>
      Response.json({
        ok: true,
        data: [],
        authorizeMenu: [],
        orphanCount: 0,
      })) as typeof fetch;
    const state = await fetchDynamicMenu(empty);
    expect(state.kind).toBe('empty');
    expect(state.items.map((i) => i.href)).toEqual(['/', '/thong-bao']);
  });

  it('KNOWN_NEXT_HREFS 61 href đều có page thật (không link chết)', () => {
    expect(KNOWN_NEXT_HREFS.length).toBe(61);
    expect(new Set(KNOWN_NEXT_HREFS).size).toBe(61);
    for (const href of KNOWN_NEXT_HREFS) {
      expect(
        existsSync(join(appRoot, 'src', 'app', href === '/' ? '' : href, 'page.tsx')),
        href,
      ).toBe(true);
    }
  });
});

describe('dot-2770 DynamicMenuNav UX/a11y khi đã nối', () => {
  it('không cache menu cũ (dot-2784), loading role=status + aria-busy, lỗi role=alert', () => {
    expect(nav).toContain('userCode');
    expect(nav).not.toContain('cachedMenu');
    expect(nav).toContain("loading ? 'status' : 'alert'");
    expect(nav).toContain('aria-busy');
    expect(nav).toContain('aria-current');
    expect(nav).toContain('min-h-[44px]');
    // Không nhúng full menu tĩnh vào component.
    expect(nav).not.toContain('/to-chuc/nguoi-dung');
    expect(nav).not.toContain('/he-thong/cau-hinh-toan-cuc');
  });
});

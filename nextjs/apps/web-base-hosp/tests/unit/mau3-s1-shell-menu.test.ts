import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Shell } from '@/components/Shell';
import { DynamicMenuNav } from '@/components/DynamicMenuNav';
import {
  MOBILE_BOTTOM_NAV_ITEMS,
  MobileBottomNav,
  isMobileBottomNavActive,
} from '@/components/MobileBottomNav';
import { statusBadgeTone } from '@/components/PremiumDataTable';

/**
 * MẪU 3 S1 (user chọn mẫu 3, senior tự duyệt — docs/mau3-s1.md):
 * thanh trên xanh đậm phẳng #003087, menu NGANG dưới thanh trên,
 * KHÔNG sidebar, trắng chủ đạo, một xanh duy nhất, full màn hình
 * (không max-width/mx-auto gom giữa ở Shell/thanh đáy/bảng dùng
 * chung), mobile menu thu gọn + thanh đáy phẳng. Khóa trình bày
 * mới đồng thời khóa nghiệp vụ/aria/testid không đổi.
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const shell = read('src/components/Shell.tsx');
const nav = read('src/components/DynamicMenuNav.tsx');
const bottom = read('src/components/MobileBottomNav.tsx');
const crud = read('src/components/BaseCrudClient.tsx');
const globals = read('src/app/globals.css');
const layout = read('src/app/layout.tsx');
const doc = read('docs/mau3-s1.md');

/** Bỏ comment để chỉ kiểm code thật, không kiểm lịch sử ghi chú. */
function codeOnly(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

describe('mẫu 3 S1 — Shell thanh trên + menu ngang, không sidebar', () => {
  it('không còn aside sidebar, có thanh trên xanh đậm phẳng', () => {
    expect(codeOnly(shell)).not.toContain('<aside');
    expect(shell).toContain('bh-topbar');
    expect(shell).toContain('background: #003087');
    expect(shell).toContain('Viet HIS');
    expect(shell).toContain('Hệ thống quản trị bệnh viện');
  });

  it('menu ngang nằm dưới thanh trên trong Shell', () => {
    expect(shell.indexOf('bh-topbar')).toBeLessThan(
      shell.indexOf('<DynamicMenuNav'),
    );
    expect(shell).toContain('bh-menubar');
    expect(nav).toContain('bh-menu-top');
    expect(nav).toContain('flex-direction: row');
  });

  it('full màn hình: không max-w/mx-auto gom giữa, đệm 16/24px', () => {
    expect(codeOnly(shell)).not.toMatch(/max-w-\[\d+px\]/);
    expect(codeOnly(shell)).not.toContain('mx-auto');
    expect(shell).toContain('px-4');
    expect(shell).toContain('sm:px-6');
    expect(codeOnly(bottom)).not.toContain('max-w-xl');
    expect(codeOnly(bottom)).not.toContain('mx-auto');
  });

  it('giữ landmark/aria/route/đăng xuất/skip-link', () => {
    expect(shell).toContain('href="#base-hosp-main-content"');
    expect(shell).toContain('aria-label="Nội dung chính Base HOSP"');
    expect(shell).toContain('aria-label="Đường dẫn vị trí"');
    expect(shell).toContain('href="/thong-bao"');
    expect(shell).toContain('<LogoutButton />');
    expect(shell).toContain('<MobileBottomNav />');
    expect(nav).toContain('aria-label="Điều hướng chính Base HOSP"');
    expect(nav).toContain('aria-current={active ?');
    expect(nav).toContain('data-testid="menu-partial-chip"');
    expect(nav).toContain('data-testid="menu-partial-notice"');
    expect(nav).toContain('data-testid="menu-state-notice"');
    expect(bottom).toContain('data-testid="mobile-bottom-nav"');
  });

  it('không gradient trong code khung dùng chung', () => {
    for (const [name, src] of [
      ['Shell', shell],
      ['DynamicMenuNav', nav],
      ['MobileBottomNav', bottom],
      ['BaseCrudClient', crud],
    ] as const) {
      expect(codeOnly(src), name).not.toContain('gradient');
    }
  });
});

describe('mẫu 3 S1 — menu ngang thả xuống + mobile thu gọn', () => {
  it('nhóm thả xuống hover/focus-within, ẩn bằng clip-path giữ Tab', () => {
    expect(nav).toContain('.bh-menu-top > li:hover > ul');
    expect(nav).toContain('.bh-menu-top > li:focus-within > ul');
    expect(nav).toContain('clip-path: inset(0 0 100% 0)');
  });

  it('mục đang chọn xanh đậm + gạch chân 3px, giữ his-nav-active', () => {
    expect(nav).toContain('his-nav-active');
    expect(nav).toContain('border-b-[3px]');
    expect(nav).toContain('border-[#003087]');
    expect(nav).toContain('text-[#003087]');
  });

  it('mobile giữ disclosure aria-expanded/controls + Escape', () => {
    expect(nav).toContain('aria-expanded={mobileOpen}');
    expect(nav).toContain('aria-controls={MENU_PANEL_ID}');
    expect(nav).toContain("event.key === 'Escape'");
    expect(nav).toContain('Menu điều hướng');
  });

  it('thanh đáy phẳng: mục đang mở gạch trên xanh, không pill gradient', () => {
    expect(bottom).toContain('border-t-[3px]');
    expect(bottom).toContain('border-[#003087]');
    expect(codeOnly(bottom)).not.toContain('bg-gradient');
  });
});

describe('mẫu 3 S1 — globals/bảng/layout một xanh, trắng chủ đạo', () => {
  it('lớp mẫu 3 cuối globals đặt token một xanh #003087', () => {
    const layer = globals.slice(globals.indexOf('MẪU 3 S1'));
    expect(layer).toContain('--his-ocean-primary: #003087');
    expect(layer).toContain('--his-gradient-primary: #003087');
    expect(layer).toContain('background: #f0f4f5');
    expect(layer).toContain('max-width: none');
  });

  it('đầu bảng xám nhạt chữ đen, badge/chip trung tính', () => {
    const layer = globals.slice(globals.indexOf('MẪU 3 S1'));
    expect(layer).toContain('background: #edf2f3');
    expect(layer).toContain('border-bottom: 2px solid #003087');
    expect(layer).toContain('.his-code-chip');
    expect(layer).toContain('background: transparent');
  });

  it('CRUD: nút chính phẳng #003087, bảng full-width, đầu bảng mẫu', () => {
    expect(crud).toContain('bg-[#003087]');
    expect(crud).toContain('.bh-crud3292 .bh-table{width:100%');
    expect(crud).toContain('background:#edf2f3');
  });

  it('layout themeColor xanh đậm duy nhất', () => {
    expect(layout).toContain("themeColor: '#003087'");
  });

  it('docs ghi quyết định senior + residual', () => {
    expect(doc).toContain('Quyết định senior (tự duyệt)');
    expect(doc).toContain('Không sidebar');
    expect(doc).toContain('Residual');
  });
});

describe('mẫu 3 S1 — component nạp được, logic phụ giữ nguyên', () => {
  it('Shell/DynamicMenuNav/MobileBottomNav là component thật', () => {
    expect(typeof Shell).toBe('function');
    expect(typeof DynamicMenuNav).toBe('function');
    expect(typeof MobileBottomNav).toBe('function');
  });

  it('thanh đáy giữ 4 đích thật và luật active cũ', () => {
    expect(MOBILE_BOTTOM_NAV_ITEMS.map((i) => i.href)).toEqual([
      '/',
      '/thong-bao',
      '/chon-co-so',
      '/gioi-thieu',
    ]);
    expect(isMobileBottomNavActive('/', '/')).toBe(true);
    expect(isMobileBottomNavActive('/thong-bao/1', '/thong-bao')).toBe(true);
    expect(isMobileBottomNavActive('/to-chuc', '/')).toBe(false);
  });

  it('tông badge suy từ nguyên văn trạng thái không đổi', () => {
    expect(statusBadgeTone('Đang hoạt động')).toBe('success');
    expect(statusBadgeTone('Ngừng dùng')).toBe('warning');
    expect(statusBadgeTone('Đã khóa')).toBe('danger');
    expect(statusBadgeTone('—')).toBe('neutral');
  });
});

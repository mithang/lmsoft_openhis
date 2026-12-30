import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3326 premium breadcrumb + banner (chỉ Shell/DynamicMenuNav,
 * không globals.css, không route): breadcrumb điện thoại 1 dòng
 * không vỡ/không tràn 390px (ẩn cấp Viet HIS dưới sm, cấp cuối
 * ellipsis + title + aria-current, cuộn ngang ẩn thanh cuộn là
 * lưới an toàn, header không xuống dòng, liên kết Trang
 * chủ/Thông báo header ẩn dưới sm vì thanh đáy + menu ghim đã
 * có đúng 2 đích đó). Banner chỉ khi thật sự cần: đang tải
 * trung tính, lỗi/rỗng alert nguyên văn không ẩn được, thiếu
 * cấu hình một phần thu gọn 1 hàng + Chi tiết/Ẩn trong phiên
 * như cũ — không fixed, không che nội dung, không giấu lỗi
 * thật, tiếng Việt có dấu, đích bấm >=44px.
 *
 * Mẫu 3 hồi quy S1+S6 (31/12/2026): banner "mục menu chưa hiển
 * thị" (menu-partial-notice) bỏ nền vàng bg-[#FFFBEB] chuyển
 * thẻ trắng vạch trái xanh biển #003087; nhãn nhóm menu gốc
 * thiếu dấu được chuẩn hóa hiển thị qua
 * MENU_GROUP_LABEL_OVERRIDES. Nhánh alert lỗi thật
 * (menu-state-notice khi không loading) vẫn giữ bg-[#FFFBEB]
 * có chủ đích làm tín hiệu lỗi riêng, nên assert phải tách
 * đúng từng khối banner, không cấm FFFBEB toàn file.
 */
const root = join(__dirname, '..', '..');
const shell = readFileSync(join(root, 'src/components/Shell.tsx'), 'utf8');
const nav = readFileSync(
  join(root, 'src/components/DynamicMenuNav.tsx'),
  'utf8',
);

describe('dot-3326 breadcrumb 1 dòng, không tràn 390px', () => {
  it('header 1 hàng, breadcrumb nowrap + ellipsis + cuộn ngang ẩn thanh', () => {
    expect(shell).toContain('flex flex-nowrap items-center gap-1 overflow-x-auto whitespace-nowrap');
    expect(shell).toContain('.bh-topbar { background: #003087; }');
    expect(shell).not.toContain('<aside');
    expect(shell).toContain('[scrollbar-width:none]');
    expect(shell).toContain('[&::-webkit-scrollbar]:hidden');
    expect(shell).toContain('aria-label="Đường dẫn vị trí"');
  });

  it('rút gọn mobile: ẩn Viet HIS dưới sm, cấp cuối truncate có title', () => {
    expect(shell).toContain(
      '<li className="hidden shrink-0 sm:block">Viet HIS</li>',
    );
    expect(shell).toContain('aria-current="page"');
    expect(shell).toContain('title="Quản trị bệnh viện"');
    expect(shell).toContain('className="min-w-0 truncate"');
    // Liên kết Base HOSP giữ nguyên đích + đích bấm 44px.
    expect(shell).toMatch(/href="\/"[\s\S]{0,240}min-h-\[44px\][\s\S]{0,320}Base HOSP/);
  });

  it('Trang chủ/Thông báo header ẩn dưới sm, từ sm hiện lại, đích giữ nguyên', () => {
    expect(shell).toContain('aria-label="Trang chủ Base HOSP"');
    expect(shell).toContain('aria-label="Thông báo"');
    expect(shell).toContain('href="/thong-bao"');
    const headerLinks =
      shell.match(/hidden min-h-\[44px\] items-center gap-2 px-2[^"]*sm:inline-flex/g) ?? [];
    expect(headerLinks).toHaveLength(2);
    // Điều hướng đáy điện thoại vẫn được Shell gắn (2 đích trên
    // không mất ở mobile) và đăng xuất mobile vẫn còn.
    expect(shell).toContain('<MobileBottomNav />');
    expect((shell.match(/<LogoutButton \/>/g) ?? []).length).toBe(1);
    expect(shell).not.toMatch(/import[^;]*globals/);
  });
});

/** Khối banner menu một phần: từ testid tới nhánh alert kế tiếp. */
function partialBannerBlock(): string {
  const start = nav.indexOf('data-testid="menu-partial-notice"');
  const end = nav.indexOf('{state.message && !partialNotice ? (', start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return nav.slice(start, end);
}

/** Khối alert lỗi/rỗng: nhánh state.message không phải loading. */
function alertBlock(): string {
  const start = nav.indexOf('{state.message && !partialNotice ? (');
  expect(start).toBeGreaterThanOrEqual(0);
  return nav.slice(start, start + 1200);
}

describe('dot-3326 banner mẫu 3 trắng/xanh, alert lỗi giữ tín hiệu riêng', () => {
  it('đang tải trung tính, không còn hộp vàng đặc mọi màn', () => {
    expect(nav).toContain('data-testid="menu-state-notice"');
    expect(nav).toContain("role={loading ? 'status' : 'alert'}");
    expect(nav).toContain('border border-[#d8dde0] bg-[#f0f4f5]');
    expect(nav).toContain('motion-reduce:animate-none');
    // Hộp vàng đặc cũ (amber-50 + viền trái dày) đã bỏ hẳn.
    expect(nav).not.toContain('border-amber-300 border-l-4 bg-amber-50/80');
    expect(nav).not.toContain('hover:bg-amber-100');
  });

  it('lỗi/rỗng vẫn alert nguyên văn, không ẩn được, giữ vàng có chủ đích', () => {
    expect(nav).toContain('{state.message && !partialNotice ? (');
    expect(nav).toContain('<span className="min-w-0">{state.message}</span>');
    // Chỉ nhánh alert lỗi thật mới còn nền vàng; assert trong
    // đúng khối alert, không suy ra cho banner một phần.
    expect(alertBlock()).toContain('border border-amber-300 bg-[#FFFBEB]');
  });

  it('banner mục chưa hiển thị trắng/xanh mẫu 3, không còn nền vàng', () => {
    const banner = partialBannerBlock();
    expect(banner).not.toContain('bg-[#FFFBEB]');
    expect(banner).not.toContain('amber');
    expect(banner).not.toContain('#78350F');
    expect(banner).not.toContain('#92400E');
    expect(banner).not.toContain('#FEF3C7');
    expect(banner).toContain(
      'border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white',
    );
    expect(banner).toContain('text-[#003087]');
  });

  it('nhãn nhóm menu hiển thị đầy đủ dấu qua MENU_GROUP_LABEL_OVERRIDES', () => {
    expect(nav).toContain('MENU_GROUP_LABEL_OVERRIDES');
    expect(nav).toContain("'Cơ sở dữ liệu'");
    expect(nav).toContain("'Công cụ bảo hiểm y tế'");
    expect(nav).toContain("'Báo cáo quản lý'");
    expect(nav).toContain('menuDisplayLabel(item.label, item.href)');
  });

  it('thiếu cấu hình một phần: 1 hàng gọn, Chi tiết/Ẩn phiên như cũ', () => {
    expect(nav).toContain('data-testid="menu-partial-notice"');
    expect(nav).toContain('flex flex-nowrap items-center gap-x-0.5');
    expect(nav).toContain('<p role="status" className="min-w-0 flex-1 py-2">');
    expect(nav).toContain('Có {hiddenCount} mục menu chưa hiển thị được.');
    expect(nav).toContain('aria-label="Ẩn thông báo menu chưa hiển thị trong phiên này"');
    expect(nav).toContain('window.sessionStorage.setItem(');
    expect(nav).not.toContain('localStorage');
    const noticeButtons = nav.match(/min-h-\[44px\] px-2 font-semibold/g) ?? [];
    expect(noticeButtons).toHaveLength(2);
    // Banner trong luồng tài liệu, không fixed che nội dung.
    expect(nav).not.toMatch(/menu-partial-notice"[^>]*fixed/);
    expect(nav).not.toMatch(/import[^;]*globals/);
  });
});

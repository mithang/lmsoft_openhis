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
 * có đúng 2 đích đó). Banner vàng chỉ khi thật sự cần: đang tải
 * trung tính teal, lỗi/rỗng alert nguyên văn không ẩn được,
 * thiếu cấu hình một phần thu gọn kính tối 1 hàng + Chi tiết/Ẩn
 * trong phiên như cũ — không fixed, không che nội dung, không
 * giấu lỗi thật, tiếng Việt có dấu, đích bấm >=44px.
 */
const root = join(__dirname, '..', '..');
const shell = readFileSync(join(root, 'src/components/Shell.tsx'), 'utf8');
const nav = readFileSync(
  join(root, 'src/components/DynamicMenuNav.tsx'),
  'utf8',
);

describe('dot-3326 breadcrumb 1 dòng, không tràn 390px', () => {
  it('header 1 hàng, breadcrumb nowrap + ellipsis + cuộn ngang ẩn thanh', () => {
    expect(shell).toContain('flex-nowrap items-center gap-x-2');
    expect(shell).not.toContain('flex-wrap items-center gap-x-3 gap-y-2');
    expect(shell).toContain(
      'flex w-fit max-w-full flex-nowrap items-center',
    );
    expect(shell).toContain('overflow-x-auto overflow-y-hidden whitespace-nowrap');
    expect(shell).toContain('[scrollbar-width:none]');
    expect(shell).toContain('[&::-webkit-scrollbar]:hidden');
    expect(shell).toContain('aria-label="Đường dẫn vị trí"');
  });

  it('rút gọn mobile: ẩn Viet HIS dưới sm, cấp cuối truncate có title', () => {
    expect(shell).toContain(
      '<li className="hidden shrink-0 font-medium sm:block">Viet HIS</li>',
    );
    expect(shell).toContain('aria-current="page"');
    expect(shell).toContain('title="Quản trị bệnh viện"');
    expect(shell).toContain('className="min-w-0 truncate font-medium text-slate-700"');
    // Liên kết Base HOSP giữ nguyên đích + đích bấm 44px.
    expect(shell).toMatch(/href="\/"[\s\S]{0,240}min-h-\[44px\][\s\S]{0,320}Base HOSP/);
  });

  it('Trang chủ/Thông báo header ẩn dưới sm, từ sm hiện lại, đích giữ nguyên', () => {
    expect(shell).toContain('aria-label="Trang chủ Base HOSP"');
    expect(shell).toContain('aria-label="Thông báo"');
    expect(shell).toContain('href="/thong-bao"');
    const headerLinks =
      shell.match(/hidden min-h-\[44px\] min-w-\[44px\][^"]*sm:inline-flex/g) ?? [];
    expect(headerLinks).toHaveLength(2);
    // Điều hướng đáy điện thoại vẫn được Shell gắn (2 đích trên
    // không mất ở mobile) và đăng xuất mobile vẫn còn.
    expect(shell).toContain('<MobileBottomNav />');
    expect((shell.match(/<LogoutButton \/>/g) ?? []).length).toBe(2);
    expect(shell).not.toMatch(/import[^;]*globals/);
  });
});

describe('dot-3326 banner vàng chỉ khi cần, thu gọn premium', () => {
  it('đang tải trung tính teal, không còn hộp vàng đặc mọi màn', () => {
    expect(nav).toContain('data-testid="menu-state-notice"');
    expect(nav).toContain("role={loading ? 'status' : 'alert'}");
    expect(nav).toContain('ring-teal-300/20');
    expect(nav).toContain('motion-reduce:animate-none');
    // Hộp vàng đặc cũ (amber-50 + viền trái dày) đã bỏ hẳn.
    expect(nav).not.toContain('border-amber-300 border-l-4 bg-amber-50/80');
    expect(nav).not.toContain('hover:bg-amber-100');
  });

  it('lỗi/rỗng vẫn alert nguyên văn, không ẩn được, vàng nhạt kính tối', () => {
    expect(nav).toContain('{state.message && !partialNotice ? (');
    expect(nav).toContain('<span className="min-w-0">{state.message}</span>');
    expect(nav).toContain('to-amber-400/[0.1]');
    expect(nav).toContain('ring-amber-300/30');
  });

  it('thiếu cấu hình một phần: 1 hàng gọn, Chi tiết/Ẩn phiên như cũ', () => {
    expect(nav).toContain('data-testid="menu-partial-notice"');
    expect(nav).toContain('flex flex-nowrap items-center gap-x-0.5');
    expect(nav).toContain('<p role="status" className="min-w-0 flex-1 py-2">');
    expect(nav).toContain('Có {hiddenCount} mục menu chưa hiển thị được.');
    expect(nav).toContain('aria-label="Ẩn thông báo menu chưa hiển thị trong phiên này"');
    expect(nav).toContain('window.sessionStorage.setItem(');
    expect(nav).not.toContain('localStorage');
    const noticeButtons = nav.match(/min-h-\[44px\] px-2 font-medium/g) ?? [];
    expect(noticeButtons).toHaveLength(2);
    // Banner trong luồng tài liệu, không fixed che nội dung.
    expect(nav).not.toMatch(/menu-partial-notice"[^>]*fixed/);
    expect(nav).not.toMatch(/import[^;]*globals/);
  });
});

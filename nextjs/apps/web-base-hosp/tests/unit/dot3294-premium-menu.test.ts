import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3294 premium redesign slice F (menu/nav), nền V2.2
 * aede682b5. Quy trình 6 bước: Planning (đối chiếu
 * DynamicMenuNav hiện tại + hợp đồng khóa dot-3040/3041/3044,
 * Shell sidebar 72 + đăng xuất mt-auto) → Review (senior tự phê
 * duyệt: mẫu admin console HIS/EMR hiện đại — tiêu đề nhóm có
 * chip, chip biểu tượng phân hệ, active gradient, badge đếm từ
 * cây thật, panel cuộn riêng thanh mảnh; chỉ trình bày, tự chứa
 * trong component, không sửa Shell/globals) → Development (chỉ
 * DynamicMenuNav.tsx + test này) → Testing (khóa dưới đây +
 * targeted vitest các test menu cũ) → Review (logic
 * dữ liệu/route/permission/fetch/active/mobile giữ nguyên văn;
 * chưa web-check trực tiếp trên bản này thì ghi chưa) →
 * Publishing (commit cục bộ chờ parent; không merge/push).
 */

const appRoot = join(__dirname, '..', '..');
const nav = readFileSync(
  join(appRoot, 'src', 'components', 'DynamicMenuNav.tsx'),
  'utf8',
);

describe('dot-3294 premium menu: trình bày mới, logic cũ nguyên', () => {
  it('nhóm cấp một ngang, cấp con thả xuống trắng viền xám', () => {
    expect(nav).toContain('.bh-menu-top { flex-direction: row; flex-wrap: wrap;');
    expect(nav).toContain('border-top: 3px solid #003087');
    expect(nav).toContain('.bh-menu-scroll ul ul');
    expect(nav).toContain('border-left: 1px solid #d8dde0');
    expect(nav).not.toContain('bg-white/10');
  });

  it('mỗi mục nhãn đầy đủ + chevron nhóm, không thêm dữ liệu', () => {
    expect(nav).toContain('min-w-0 break-words leading-snug');
    expect(nav).toContain('m5 7.5 5 5 5-5');
    expect(nav).toContain('hover:text-[#003087] hover:underline');
    expect(nav).not.toContain('menuIconName');
  });

  it('active/hover/focus rõ: gạch chân xanh đậm, vòng focus vàng', () => {
    expect(nav).toContain('his-nav-active border-[#003087] font-bold text-[#003087]');
    expect(nav).not.toContain('linear-gradient');
    expect(nav).toContain('.bh-menu-link:focus-visible');
    expect(nav).toContain('outline: 3px solid #ffdd00');
    expect(nav).toContain('hover:bg-[#f0f4f5] hover:text-[#003087]');
    expect(nav).toContain('prefers-reduced-motion: reduce');
  });

  it('badge đếm từ cây thật đang hiển thị, không số giả', () => {
    expect(nav).toContain('function countMenuLinks(item: DynamicMenuItem)');
    expect(nav).toContain('descendantCount > 0');
    expect(nav).toContain('srSuffix="mục con"');
    expect(nav).toContain('srSuffix="mục trong nhóm"');
    expect(nav).toContain('!loading && totalCount > 0');
    expect(nav).toContain('{totalCount} mục');
  });

  it('panel thả xuống cuộn riêng, mobile giới hạn chiều cao', () => {
    expect(nav).toContain('.bh-menu-scroll { scrollbar-width: thin;');
    expect(nav).toContain('max-height: 72dvh; overflow-y: auto;');
    expect(nav).toContain('max-height: min(70dvh, 560px); overflow-y: auto; overflow-x: hidden;');
    expect(nav).toContain('<style>{MENU_SCOPED_CSS}</style>');
  });

  it('không tràn, target >=44, nhãn tiếng Việt có dấu qua display-fix', () => {
    expect(nav).toContain('bh-menu-link flex min-h-[44px] min-w-0 items-center gap-1.5');
    expect(nav).toContain('min-w-0 break-words leading-snug');
    const sites =
      nav.match(/\{displayMenuLabel\(item\.label, item\.href\)\}/g) ?? [];
    expect(sites.length).toBe(2);
    expect(nav).not.toContain('{item.label}');
    expect(nav).toContain('<span>Menu điều hướng</span>');
    expect(nav).toContain(
      "mobileOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'",
    );
  });

  it('hợp đồng cũ không đổi: pinned/active/aria/mobile/banner/fetch', () => {
    expect(nav).toContain('pinnedNavItems(state)');
    expect(nav).toContain('activeMenuItem(items, pathname)');
    expect(nav).toContain("aria-current={active ? 'page' : undefined}");
    expect(nav).toContain('const [mobileOpen, setMobileOpen] = useState(false)');
    expect(nav).toContain("'hidden lg:flex lg:flex-col'");
    expect(nav).toContain("event.key === 'Escape' && mobileOpen");
    expect(nav).toContain('fetchDynamicMenu(fetch, { expectedUserCode: userCode })');
    expect(nav).toContain("role={loading ? 'status' : 'alert'}");
    expect(nav).toContain('Có {hiddenCount} mục menu chưa hiển thị được.');
    expect(nav).toContain('his-skeleton');
    expect(nav).not.toContain('localStorage');
  });
});

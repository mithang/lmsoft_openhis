import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3041: web-checker mobile 390x844 — menu dọc đầy đủ chiếm
 * toàn màn, nội dung dưới fold; banner vàng "Có 3 mục menu được
 * cấp chưa hiển thị được…" hiện nguyên văn mọi màn.
 * Senior UX tự approve: mobile thu gọn mặc định (disclosure
 * >=44px, aria-expanded/controls, nhãn tiếng Việt có dấu, đổi
 * trang/Escape tự đóng), desktop lg sidebar luôn hiện như cũ,
 * không sửa Shell.tsx. Banner tách mức độ: fallback/empty giữ
 * role=alert nguyên văn không ẩn được; authorized một phần thu
 * thành tóm tắt role=status + Chi tiết nguyên văn + Ẩn chỉ trong
 * phiên (sessionStorage theo userCode + nguyên văn) — không giấu
 * lỗi thật, phiên mới/đổi số mục hiện lại.
 */

const appRoot = join(__dirname, '..', '..');
const nav = readFileSync(join(appRoot, 'src', 'components', 'DynamicMenuNav.tsx'), 'utf8');

describe('dot-3041 nav mobile thu gọn mặc định, desktop không đổi', () => {
  it('mặc định đóng ở mobile, panel ẩn dưới lg nhưng luôn hiện từ lg', () => {
    expect(nav).toContain('const [mobileOpen, setMobileOpen] = useState(false)');
    expect(nav).toContain("'hidden lg:flex lg:flex-col lg:gap-3'");
    expect(nav).toContain("mobileOpen\n            ? 'flex flex-col gap-3'");
  });

  it('nút mở/đóng chỉ ở mobile, >=44px, aria đầy đủ, tiếng Việt có dấu', () => {
    expect(nav).toContain('aria-expanded={mobileOpen}');
    expect(nav).toContain('aria-controls={MENU_PANEL_ID}');
    expect(nav).toContain("mobileOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'");
    expect(nav).toContain('<span>Menu điều hướng</span>');
    // Nút toggle: min-h 44px + ẩn từ lg (desktop không cần nút).
    expect(nav).toMatch(/min-h-\[44px\][^"]*lg:hidden/);
    expect(nav).toContain('id={MENU_PANEL_ID}');
  });

  it('chọn mục xong (đổi pathname) và Escape đều đóng menu mobile', () => {
    expect(nav).toMatch(/useEffect\(\(\) => \{\s*setMobileOpen\(false\);\s*\}, \[pathname\]\)/);
    expect(nav).toContain("event.key === 'Escape' && mobileOpen");
    expect(nav).toContain('toggleRef.current?.focus()');
  });

  it('giữ nguyên hợp đồng cũ: aria-current, touch target mục, skeleton', () => {
    expect(nav).toContain("aria-current={active ? 'page' : undefined}");
    expect(nav).toContain('his-skeleton');
    expect(nav).toContain('pinnedNavItems(state)');
    expect(nav).toContain('activeMenuItem(items, pathname)');
  });
});

describe('dot-3041 banner menu chưa hiển thị: thu gọn, không giấu lỗi', () => {
  it('chỉ authorized một phần mới thu gọn; fallback/empty giữ alert nguyên văn', () => {
    expect(nav).toContain("state.kind === 'authorized' && state.message && hiddenCount > 0");
    expect(nav).toContain('{state.message && !partialNotice ? (');
    expect(nav).toContain("role={loading ? 'status' : 'alert'}");
    expect(nav).toContain('{state.message}');
  });

  it('tóm tắt 1 dòng role=status + Chi tiết hiện nguyên văn thông báo', () => {
    expect(nav).toContain('<p role="status" className="min-w-0 flex-1 py-2">');
    expect(nav).toContain('Có {hiddenCount} mục menu chưa hiển thị được.');
    expect(nav).toContain('const hiddenCount = state.unmappedCount + state.orphanCount;');
    expect(nav).toContain('aria-expanded={noticeDetailOpen}');
    expect(nav).toContain('aria-controls={noticeDetailOpen ? MENU_NOTICE_DETAIL_ID : undefined}');
    expect(nav).toContain('{partialNotice} Chọn Ẩn chỉ ẩn thông báo trong phiên làm');
    expect(nav).toContain('phiên mới sẽ hiện lại nếu cấu hình menu');
  });

  it('Ẩn chỉ trong phiên, khóa theo userCode + nguyên văn, nút >=44px có dấu', () => {
    expect(nav).toContain('window.sessionStorage.setItem(');
    expect(nav).toContain('window.sessionStorage.getItem(');
    expect(nav).toContain('`${userCode}\\n${partialNotice}`');
    expect(nav).toContain('aria-label="Ẩn thông báo menu chưa hiển thị trong phiên này"');
    expect(nav).not.toContain('localStorage');
    // Cả hai nút Chi tiết/Ẩn đều đạt touch target 44px.
    const noticeButtons = nav.match(/min-h-\[44px\] px-2 font-medium/g) ?? [];
    expect(noticeButtons.length).toBe(2);
  });
});

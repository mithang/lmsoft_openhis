import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3331 banner gọn (web-checker: cảnh báo thiếu cấu hình menu
 * một phần hiện 30/32 ảnh mọi màn tới khi bấm Ẩn). Cảnh báo cấu
 * hình một phần (authorized còn mục dùng được, không phải
 * lỗi/rỗng) không chiếm mọi màn: trang chủ hiện banner đầy đủ
 * như cũ, màn khác chỉ chip nhỏ mặc định thu gọn, bấm chip mới
 * mở banner kèm Chi tiết/Ẩn trong phiên như cũ, đổi trang chip
 * tự thu lại. Lỗi/rỗng thật (fallback/empty) giữ role=alert
 * nguyên văn rõ ràng, không ẩn/thu gọn được. Chỉ
 * DynamicMenuNav + test này; không sửa Shell/route/menu data.
 */
const root = join(__dirname, '..', '..');
const nav = readFileSync(
  join(root, 'src/components/DynamicMenuNav.tsx'),
  'utf8',
);

describe('dot-3331 cảnh báo cấu hình một phần: trang chủ đầy đủ, màn khác chip thu gọn', () => {
  it('banner đầy đủ chỉ ở trang chủ hoặc khi chủ động mở chip', () => {
    expect(nav).toContain("const isHomePage = pathname === '/';");
    expect(nav).toContain(
      'const showPartialBanner = isHomePage || noticeChipOpen;',
    );
    expect(nav).toContain('{showPartialBanner ? (');
    expect(nav).toContain('data-testid="menu-partial-notice"');
    // Chip chỉ ở màn ngoài trang chủ, không nhân đôi ở trang chủ.
    expect(nav).toContain('{!isHomePage ? (');
    expect(nav).toContain('data-testid="menu-partial-chip"');
  });

  it('chip mặc định thu gọn, đổi trang tự thu, pathname null không tự mở', () => {
    expect(nav).toContain(
      'const [noticeChipOpenPath, setNoticeChipOpenPath] = useState<string | null>(',
    );
    expect(nav).toContain('!isHomePage && pathname !== null && noticeChipOpenPath === pathname');
    expect(nav).toContain('aria-expanded={noticeChipOpen}');
    expect(nav).toContain(
      'noticeChipOpen ? MENU_PARTIAL_NOTICE_ID : undefined',
    );
    expect(nav).toContain('id={MENU_PARTIAL_NOTICE_ID}');
    // Mở/thu chip luôn đóng Chi tiết về mặc định thu gọn.
    expect(nav).toContain('setNoticeChipOpenPath(noticeChipOpen ? null : pathname);');
  });

  it('chip nhỏ gọn có dấu, đích bấm >=44px, nhãn đọc màn hình rõ', () => {
    expect(nav).toContain('{hiddenCount} mục menu chưa hiển thị');
    expect(nav).toContain('cảnh báo cấu hình menu`');
    expect(nav).toMatch(
      /menu-partial-chip"[\s\S]{0,900}min-h-\[44px\][\s\S]{0,200}rounded-full/,
    );
    expect(nav).toContain('motion-reduce:transition-none');
    // Chip/banner trong luồng tài liệu, không fixed che nội dung.
    expect(nav).not.toMatch(/menu-partial-(chip|notice)"[^>]*fixed/);
  });

  it('Chi tiết/Ẩn trong phiên giữ nguyên khi banner mở', () => {
    expect(nav).toContain('<p role="status" className="min-w-0 flex-1 py-2">');
    expect(nav).toContain('Có {hiddenCount} mục menu chưa hiển thị được.');
    expect(nav).toContain('aria-expanded={noticeDetailOpen}');
    expect(nav).toContain('{partialNotice} Chọn Ẩn chỉ ẩn thông báo trong phiên làm');
    expect(nav).toContain('phiên mới sẽ hiện lại nếu cấu hình menu');
    expect(nav).toContain(
      'aria-label="Ẩn thông báo menu chưa hiển thị trong phiên này"',
    );
    expect(nav).toContain('window.sessionStorage.setItem(');
    expect(nav).not.toContain('localStorage');
    const noticeButtons = nav.match(/min-h-\[44px\] px-2 font-medium/g) ?? [];
    expect(noticeButtons).toHaveLength(2);
  });
});

describe('dot-3331 lỗi/rỗng thật vẫn alert rõ, không thu gọn/ẩn', () => {
  it('chỉ authorized một phần mới vào nhánh chip/banner cấu hình', () => {
    expect(nav).toContain(
      "state.kind === 'authorized' && state.message && hiddenCount > 0",
    );
    expect(nav).toContain('{partialNotice && !noticeDismissed ? (');
  });

  it('fallback/empty giữ role=alert nguyên văn, không nút Ẩn/chip', () => {
    expect(nav).toContain('{state.message && !partialNotice ? (');
    expect(nav).toContain("role={loading ? 'status' : 'alert'}");
    expect(nav).toContain('<span className="min-w-0">{state.message}</span>');
    // Nhánh alert không gắn dismiss/chip: chỉ 1 chip + 1 nút Ẩn
    // trong toàn file, cả hai thuộc nhánh cấu hình một phần.
    expect(nav.match(/menu-partial-chip/g)).toHaveLength(1);
    expect(
      nav.match(/Ẩn thông báo menu chưa hiển thị trong phiên này/g),
    ).toHaveLength(1);
    expect(nav).not.toMatch(/import[^;]*globals/);
  });
});

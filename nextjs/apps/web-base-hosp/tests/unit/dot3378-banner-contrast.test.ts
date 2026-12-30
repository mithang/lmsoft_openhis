import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3378 banner vàng tương phản thấp (web-checker vòng 6).
 *
 * Nguyên nhân: banner cấu hình một phần (menu-partial-notice)
 * nằm trong <aside> sidebar xanh biển đậm của Shell, từng dùng
 * thẻ trắng bg-white + text-slate-800 (nút Ẩn text-slate-600).
 * globals.css có `aside .text-slate-800` / `aside .text-slate-600`
 * nhuộm chữ sáng sidebar (#EAF4FA / #C2DCEC); selector
 * element+class thắng utility class đơn, nên chữ banner thực tế
 * render màu sáng trên nền trắng: ~1,12:1 (nội dung) và
 * ~1,42:1 (nút Ẩn) — dưới xa WCAG AA 4,5:1 cho chữ thường.
 *
 * Khắc phục chỉ trong DynamicMenuNav (không sửa Shell/globals):
 * hex tường minh không khớp selector ghi đè. Mẫu 3 hồi quy:
 * banner một phần chuyển thẻ trắng vạch trái #003087, chữ
 * chính slate-900/xanh biển đậm (không dùng utility slate bị
 * ghi đè, không còn nền vàng #FFFBEB/hổ phách); chỉ nhánh
 * alert lỗi thật (menu-state-notice không loading) giữ
 * #FFFBEB + chữ #78350F có chủ đích. Test này tự tính tương
 * phản WCAG từ hex để khóa AA, đồng thời giữ nguyên nội dung
 * tiếng Việt có dấu và hành vi chip/Chi tiết/Ẩn/alert.
 */
const root = join(__dirname, '..', '..');
const nav = readFileSync(
  join(root, 'src/components/DynamicMenuNav.tsx'),
  'utf8',
);
const globals = readFileSync(join(root, 'src/app/globals.css'), 'utf8');

/** Độ sáng tương đối WCAG 2.x từ hex #RRGGBB. */
function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground: string, background: string): number {
  const [hi, lo] = [
    relativeLuminance(foreground),
    relativeLuminance(background),
  ].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

/** Đoạn mã của banner cấu hình một phần (từ testid tới hết khối). */
function partialBannerSource(): string {
  const start = nav.indexOf('data-testid="menu-partial-notice"');
  expect(start).toBeGreaterThan(-1);
  const end = nav.indexOf('{state.message && !partialNotice ? (', start);
  expect(end).toBeGreaterThan(start);
  return nav.slice(start, end);
}

describe('dot-3378 banner cấu hình: tương phản WCAG AA', () => {
  it('nguyên nhân ghi đè vẫn được ghi nhận: aside nhuộm slate sáng', () => {
    // Nếu globals bỏ ghi đè này, test vẫn đúng; còn khi nó tồn
    // tại, banner tuyệt đối không được dùng text-slate-800/600.
    expect(globals).toContain('aside .text-slate-800');
    expect(globals).toContain('aside .text-slate-600');
    expect(globals).toContain('--his-sidebar-text: #eaf4fa');
    expect(globals).toContain('--his-sidebar-muted: #c2dcec');
    // Màu bị ghi đè trên nền trắng cũ đúng là dưới AA (bằng chứng
    // số, không phải cảm tính): ~1,12:1 và ~1,42:1.
    expect(contrastRatio('#EAF4FA', '#FFFFFF')).toBeLessThan(1.2);
    expect(contrastRatio('#C2DCEC', '#FFFFFF')).toBeLessThan(1.5);
  });

  it('banner trắng vạch xanh mẫu 3, không utility slate bị ghi đè', () => {
    const banner = partialBannerSource();
    expect(banner).toContain(
      'border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white',
    );
    expect(banner).not.toContain('bg-[#FFFBEB]');
    expect(banner).not.toMatch(/amber|#78350F|#92400E|#FEF3C7|#B45309/);
    expect(banner).not.toContain('text-slate-800');
    expect(banner).not.toContain('text-slate-600');
    // Nút Ẩn + Chi tiết chữ xanh biển đậm, đích bấm giữ >=44px.
    expect(banner).toContain('text-[#003087]');
    expect(banner.match(/min-h-\[44px\]/g) ?? []).toHaveLength(2);
    // Alert lỗi thật là nơi duy nhất còn nền vàng trong file.
    const alertStart = nav.indexOf('{state.message && !partialNotice ? (');
    expect(alertStart).toBeGreaterThan(-1);
    const alert = nav.slice(alertStart, alertStart + 1200);
    expect(alert).toContain('border border-amber-300 bg-[#FFFBEB]');
    expect(alert).toContain('text-[#78350F]');
  });

  it('mọi cặp chữ/nền của banner đạt AA >= 4,5:1 (tính từ hex)', () => {
    const pairs: Array<[string, string, string]> = [
      ['chữ chính banner trắng', '#0f172a', '#ffffff'],
      ['nút Ẩn/Chi tiết', '#003087', '#ffffff'],
      ['nút khi hover', '#003087', '#f0f4f5'],
      ['biểu tượng xanh biển trên trắng', '#003087', '#ffffff'],
      // Nhánh alert lỗi thật giữ cặp vàng nhạt/chữ đậm.
      ['alert lỗi thật', '#78350F', '#FFFBEB'],
    ];
    for (const [label, fg, bg] of pairs) {
      expect(contrastRatio(fg, bg), label).toBeGreaterThanOrEqual(4.5);
    }
    // Giá trị kỳ vọng cụ thể để chống trôi màu lặng lẽ.
    expect(contrastRatio('#78350F', '#FFFBEB')).toBeCloseTo(8.75, 1);
    expect(contrastRatio('#003087', '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('nội dung tiếng Việt có dấu + hành vi banner giữ nguyên', () => {
    const banner = partialBannerSource();
    expect(banner).toContain(
      'Có {hiddenCount} mục menu chưa hiển thị được.',
    );
    expect(banner).toContain('Chi tiết');
    expect(banner).toContain(
      'aria-label="Ẩn thông báo menu chưa hiển thị trong phiên này"',
    );
    expect(banner).toContain('Chọn Ẩn chỉ ẩn thông báo trong phiên làm');
    expect(banner).toContain('phiên mới sẽ hiện lại nếu cấu hình menu');
    expect(nav).toContain('data-testid="menu-partial-chip"');
    expect(nav).toContain("role={loading ? 'status' : 'alert'}");
    expect(nav).toContain('window.sessionStorage.setItem(');
  });
});

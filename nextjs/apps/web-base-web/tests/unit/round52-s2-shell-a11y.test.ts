import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { shellMenuKeyIndex } from '@/components/Shell';

/**
 * Vòng 52 slice S2 web-base-web — a11y khung Shell/layout
 * (Shell.tsx + globals.css): skip-link, aria-label điều hướng,
 * focus-visible rõ, landmark banner/main/nav/contentinfo, tương
 * phản chữ phụ, đích chạm ≥44px, bàn phím menu.
 *
 * Họ lỗi thật đã sửa: (1) hai landmark điều hướng chính máy
 * tính/điện thoại trùng một aria-label; (2) nhóm menu đang xem
 * chỉ nhận biết bằng mắt (đậm/gạch chân), trình đọc màn hình
 * không biết; (3) bàn phím chỉ có Tab/Escape — danh mục thả
 * xuống không đi bằng phím mũi tên/Home/End, Tab qua khỏi thanh
 * menu vẫn để danh mục mở che nội dung; (4) landmark
 * banner/main/contentinfo chưa khai tường minh/tên; (5) skip-link
 * đưa tiêu điểm vào main trải hết chiều ngang mà vòng focus lệch
 * ra ngoài bị overflow-x clip cắt hai mép. Nay nhãn điện thoại
 * riêng, nhóm đang xem có chữ ẩn, mũi tên dọc/ngang + Home/End,
 * tiêu điểm rời thanh menu đóng danh mục, landmark khai rõ, vòng
 * focus main vẽ vào trong 3px và lớp bảo vệ đích chạm ≥44px ở
 * cuối globals.css. Mẫu 3 trắng trong nghiêm túc, không màu mới.
 *
 * Kiểm chứng trình đọc màn hình thật (NVDA/VoiceOver/Orca) vẫn
 * BLOCKED trong VM này — guard ở đây là quét tĩnh + hàm thuần;
 * web-checker live của vòng cần Tab/Shift+Tab qua khung, dùng
 * mũi tên trong menu ngang và danh mục điện thoại, kích hoạt
 * skip-link xác nhận tiêu điểm tới nội dung chính trên desktop
 * và mobile.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const shell = read('src/components/Shell.tsx');
const globals = read('src/app/globals.css');

function contrastRatio(fg: string, bg: string): number {
  const lum = (hex: string) => {
    const channels = [0, 2, 4].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 52 S2 — Shell a11y', () => {
  it('skip-link tới nội dung chính, hiện khi focus, đích ≥44px', () => {
    expect(shell).toContain('href="#base-web-main-content"');
    expect(shell).toContain('Bỏ qua điều hướng — tới nội dung chính');
    expect(shell).toContain('sr-only focus:not-sr-only');
    expect(shell).toContain('focus:min-h-[44px] focus:min-w-[44px]');
    expect(shell).toContain('id="base-web-main-content"');
    expect(shell).toContain('tabIndex={-1}');
  });

  it('landmark banner/main/contentinfo khai tường minh, main có tên', () => {
    expect(shell).toContain('<header role="banner" className="his-topbar');
    expect(shell).toContain('aria-label="Nội dung chính"');
    expect(shell).toContain(
      '<footer role="contentinfo" aria-label="Thông tin cổng quản trị"',
    );
  });

  it('mọi nav có aria-label riêng, không trùng nhãn điều hướng chính', () => {
    const labels = [...shell.matchAll(/<nav[^>]*aria-label="([^"]+)"/g)].map(
      (m) => m[1],
    );
    // nav máy tính, nav điện thoại, đường dẫn phân cấp, điều hướng nhanh
    expect(labels).toHaveLength(4);
    expect(new Set(labels).size).toBe(labels.length);
    expect(labels).toContain('Điều hướng chính Base Web');
    expect(labels).toContain('Điều hướng chính Base Web trên điện thoại');
    expect(labels).toContain('Đường dẫn phân cấp');
    expect(labels).toContain('Điều hướng nhanh');
  });

  it('nhóm đang xem có chữ ẩn cho trình đọc màn hình ở cả hai menu', () => {
    expect(shell.match(/\(nhóm đang xem\)/g)).toHaveLength(2);
    expect(shell).toContain('<span className="sr-only">(nhóm đang xem)</span>');
    expect(shell).toContain("aria-current={active ? 'page' : undefined}");
  });

  it('shellMenuKeyIndex: mũi tên dọc vòng quanh, Home/End', () => {
    expect(shellMenuKeyIndex('ArrowDown', 0, 3, 'vertical')).toBe(1);
    expect(shellMenuKeyIndex('ArrowDown', 2, 3, 'vertical')).toBe(0);
    expect(shellMenuKeyIndex('ArrowUp', 0, 3, 'vertical')).toBe(2);
    expect(shellMenuKeyIndex('ArrowUp', 2, 3, 'vertical')).toBe(1);
    expect(shellMenuKeyIndex('Home', 2, 3, 'vertical')).toBe(0);
    expect(shellMenuKeyIndex('End', 0, 3, 'vertical')).toBe(2);
  });

  it('shellMenuKeyIndex: mũi tên ngang giữa nhóm, phím khác trả null', () => {
    expect(shellMenuKeyIndex('ArrowRight', 4, 5, 'horizontal')).toBe(0);
    expect(shellMenuKeyIndex('ArrowLeft', 0, 5, 'horizontal')).toBe(4);
    expect(shellMenuKeyIndex('ArrowDown', 0, 5, 'horizontal')).toBeNull();
    expect(shellMenuKeyIndex('ArrowRight', 0, 5, 'vertical')).toBeNull();
    expect(shellMenuKeyIndex('Tab', 0, 5, 'vertical')).toBeNull();
    expect(shellMenuKeyIndex('Enter', 0, 5, 'horizontal')).toBeNull();
    expect(shellMenuKeyIndex('ArrowDown', 0, 0, 'vertical')).toBeNull();
    expect(shellMenuKeyIndex('ArrowDown', 5, 5, 'vertical')).toBeNull();
  });

  it('thanh menu gắn xử lý phím mũi tên và đóng khi tiêu điểm rời', () => {
    expect(shell).toContain('onKeyDown={onMenubarKeyDown}');
    expect(shell).toContain('onBlur={closeMenusOnFocusLeave}');
    expect(shell).toContain("event.key === 'ArrowDown'");
    expect(shell).toContain('requestAnimationFrame(() => first?.focus())');
    // Escape trả tiêu điểm về summary của vòng trước vẫn giữ
    expect(shell).toContain("if (event.key !== 'Escape') return;");
  });

  it('focus-visible rõ: vòng main vẽ vào trong, forced-colors trả Highlight', () => {
    expect(globals).toContain(
      '.his-main:focus-visible {\n  outline: 3px solid #003087;\n  outline-offset: -3px;\n}',
    );
    const tail = globals.slice(globals.lastIndexOf('Vòng 52 S2'));
    expect(tail).toContain('@media (forced-colors: active)');
    expect(tail).toContain('outline-color: Highlight;');
    // vòng tiêu điểm khung sẵn có không bị gỡ
    expect(globals).toContain('.his-topbar :focus-visible');
    expect(globals).toContain('.his-menubar :focus-visible');
  });

  it('đích chạm ≥44px: tiện ích tại chỗ và lớp bảo vệ cuối globals', () => {
    // mọi summary/liên kết khung tự khai min-h 44px (điều hướng nhanh 56px)
    expect(shell.match(/min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(8);
    expect(shell).toContain('min-h-[56px]');
    const tail = globals.slice(globals.lastIndexOf('Vòng 52 S2'));
    expect(tail).toContain('.his-menubar summary,');
    expect(tail).toContain('.his-menubar a,');
    expect(tail).toContain('.his-footer a,');
    expect(tail).toContain('.his-topbar a {');
    expect(tail).toContain('min-height: var(--his-shell-target);');
    expect(globals).toContain('--his-shell-target: 44px;');
  });

  it('tương phản chữ phụ khung đạt AA trên mọi nền của khung', () => {
    // chữ phụ #4c6272 trên trắng/xám nền/xám tiêu đề
    expect(contrastRatio('4c6272', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('4c6272', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('4c6272', 'e8edee')).toBeGreaterThanOrEqual(4.5);
    // chữ phụ trên thanh trên xanh đậm và chữ chính trên vàng tiêu điểm
    expect(contrastRatio('c2dcec', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('212b32', 'ffdd00')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
  });

  it('giữ mẫu 3: một xanh #003087, không gradient/chip màu trong Shell', () => {
    expect(shell).not.toMatch(/bg-gradient|linear-gradient|bg-(red|green|amber|purple|pink)-/);
    expect(globals.slice(globals.lastIndexOf('Vòng 52 S2'))).not.toMatch(
      /linear-gradient/,
    );
  });
});

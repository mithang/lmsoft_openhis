import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { metadata, viewport } from '../../src/app/layout';

/**
 * Vòng 13, slice S1 web-base-web — khung giao diện xanh biển.
 * Quy trình sáu bước ghi ở docs/round13-s1-workflow.md. Kiểm tra
 * này khóa: thanh trạng thái cuối trang có đủ dấu tiếng Việt và
 * mục đang xem, danh mục điều hướng điện thoại tự đóng khi đổi
 * đường dẫn, tắt tự nhận diện mã dạng số trên di động, bàn phím
 * ảo thu hẹp khung nhìn, đệm dưới tránh thanh điều hướng nhanh
 * chuyển sang thanh trạng thái, tương phản AA, CSS ngoặc cân
 * bằng và không dấu xung đột.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
const shell = readFileSync(join(root, 'src/components/Shell.tsx'), 'utf8');
const layer = css.slice(css.indexOf('Vòng 13, slice S1 web-base-web'));

function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const channel = (index: number) => {
    const srgb = parseInt(value.slice(index, index + 2), 16) / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

function contrast(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe('vòng 13 S1 thanh trạng thái cuối trang', () => {
  it('chân trang có nhãn, tên cổng, mục đang xem và nhắc nghiệp vụ đủ dấu', () => {
    expect(shell).toContain('aria-label="Thông tin cổng quản trị"');
    expect(shell).toContain('className="his-footer');
    expect(shell).toContain('Quản trị dữ liệu cơ sở toàn viện');
    expect(shell).toContain('Đang xem:');
    expect(shell).toContain('{currentPageLabel}');
    expect(shell).toContain("crumb?.label ?? (isHome ? 'Trang chủ' : 'Trang hiện tại')");
    expect(shell).toContain('Phiên đăng nhập đang hoạt động');
    expect(shell).toContain(
      'Dữ liệu hiển thị lấy từ hệ thống gốc — kiểm tra mã, tên và trạng thái hiệu lực trước khi lưu thay đổi.',
    );
  });

  it('lớp CSS chân trang trắng mẫu 3, đệm dưới điện thoại, in ấn và tương phản cưỡng bức', () => {
    expect(layer).toContain('.his-footer {');
    // Lớp mẫu 3 cuối tệp phủ chân trang trắng phẳng, bỏ vạch chuyển màu.
    expect(layer).toContain('background-color: #ffffff;');
    expect(layer).toContain('border-top: 1px solid #d8dde0;');
    expect(layer).not.toContain('#1283c3');
    expect(layer).not.toContain('#f4f9fc');
    expect(layer).toContain('@media (max-width: 1023px)');
    expect(layer).toContain('padding-bottom: calc(6rem + env(safe-area-inset-bottom))');
    expect(layer).toContain('@media (max-width: 480px)');
    expect(layer).toContain('@media (prefers-reduced-motion: reduce)');
    expect(layer).toContain('@media (forced-colors: active)');
    expect(layer).toContain('background: Highlight');
    expect(layer).toContain('@media print');
    expect(layer).toContain('display: none !important');
  });

  it('chữ chân trang đạt AA trên nền trắng và xám nhạt mẫu 3', () => {
    for (const [fg, bg] of [
      ['#4c6272', '#ffffff'],
      ['#4c6272', '#f0f4f5'],
      ['#003087', '#ffffff'],
      ['#003087', '#f0f4f5'],
    ] as Array<[string, string]>) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('vòng 13 S1 điều hướng điện thoại và bố cục gốc', () => {
  it('mọi danh mục thả xuống mẫu 3 tự đóng khi đường dẫn đổi', () => {
    expect(shell).toContain('const menubarRef = useRef<HTMLDivElement>(null)');
    expect(shell).toContain("querySelectorAll('details[open]')");
    expect(shell).toContain('}, [pathname]);');
    expect(shell).toContain('his-menubar sticky top-0 z-30 w-full bg-white');
    expect(shell).toContain('<details className="his-nav-details px-2 lg:hidden">');
    expect(shell).not.toContain('his-sidebar');
    // Không đổi menu hay logic phiên: vẫn đủ mục và nút đăng xuất.
    expect(shell).toContain('aria-label="Điều hướng chính Base Web"');
    expect(shell).toContain('<LogoutButton />');
  });

  it('tắt tự nhận diện mã dạng số và bàn phím ảo thu hẹp khung nhìn', () => {
    expect(metadata.formatDetection).toEqual({
      telephone: false,
      email: false,
      address: false,
    });
    expect(viewport.interactiveWidget).toBe('resizes-content');
    expect(viewport.viewportFit).toBe('cover');
    expect(viewport.themeColor).toBe('#003087');
    expect(viewport.maximumScale).toBeUndefined();
    expect(viewport.userScalable).toBeUndefined();
  });
});

describe('vòng 13 S1 cú pháp CSS và phạm vi màu', () => {
  it('ngoặc cân bằng, chú thích đóng đúng, không dấu xung đột, PostCSS phân tích được', () => {
    let depth = 0;
    let minDepth = 0;
    let i = 0;
    let unterminated = false;
    while (i < css.length) {
      if (css.startsWith('/*', i)) {
        const end = css.indexOf('*/', i + 2);
        if (end === -1) {
          unterminated = true;
          break;
        }
        i = end + 2;
      } else if (css[i] === "'" || css[i] === '"') {
        const quote = css[i];
        i += 1;
        while (i < css.length && css[i] !== quote) {
          if (css[i] === '\\') i += 1;
          i += 1;
        }
        i += 1;
      } else {
        if (css[i] === '{') depth += 1;
        if (css[i] === '}') depth -= 1;
        minDepth = Math.min(minDepth, depth);
        i += 1;
      }
    }
    expect(unterminated).toBe(false);
    expect(depth).toBe(0);
    expect(minDepth).toBeGreaterThanOrEqual(0);
    expect(() => postcss.parse(css)).not.toThrow();
    expect(css).not.toMatch(/^(<{7}|={7}|>{7})/m);
    expect(shell).not.toMatch(/^(<{7}|={7}|>{7})/m);
  });

  it('lớp CSS từ vòng 13 tới mẫu 3 chỉ dùng màu đã duyệt, không ký tự lạ', () => {
    expect(layer).not.toMatch(/[぀-ヿ㐀-鿿豈-﫿�]/);
    // Bảng màu mẫu 3 #003087/trắng/xám, đỏ lỗi và vàng tiêu điểm;
    // không còn hex ocean cũ trong đoạn CSS này.
    const allowed = new Set([
      '#ffffff', '#000', '#000000', '#003087', '#212b32',
      '#4c6272', '#768692', '#b91c1c', '#d8dde0', '#e8edee',
      '#f0f4f5', '#fef2f2', '#ffdd00',
    ]);
    for (const oldOcean of ['#073b5c', '#0a4d73', '#0a5c8c', '#1283c3']) {
      expect(layer.toLowerCase(), oldOcean).not.toContain(oldOcean);
    }
    const found = new Set(layer.toLowerCase().match(/#[0-9a-f]{3,8}\b/g) ?? []);
    for (const hex of found) expect(allowed, `màu ngoài bảng màu: ${hex}`).toContain(hex);
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3357 (slice 3/6 vòng 3 web-base-web): premium ocean + trắng
 * nghiêm túc cho Shell/trang chủ/đăng nhập. Khóa: token ocean đúng
 * giá trị trong phạm vi, không còn lớp màu cũ/cầu vồng, tương phản
 * AA cho cặp chữ/nền dùng thật, breadcrumb gọn, điều hướng nhanh
 * điện thoại không che nội dung, tiếng Việt có dấu.
 *
 * dot-3376 (base e7c15756a): hai assertion CSS dưới đây đang đỏ
 * vì bug thật, không phải assertion lỗi thời — dot-3357 đã thêm
 * rule .his-bottom-nav/.his-main/.his-login-shell vào
 * globals.css, nhưng merge dot-3358 (2de7eeb51, slice song song
 * cùng sửa globals.css) đã làm mất toàn bộ các rule đó trong khi
 * Shell/login vẫn dùng các class này. Theo phạm vi dot-3376 chỉ
 * sửa test và báo parent, không sửa src, nên giữ nguyên
 * assertion để slice sửa globals.css khôi phục rule; không nới
 * lỏng/xóa guard để che hồi quy điều hướng điện thoại/đăng nhập.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const shell = read('src/components/Shell.tsx');
const home = read('src/app/page.tsx');
const login = read('src/app/login/page.tsx');
const css = read('src/app/globals.css');
// dot-3417: globals.css nay có nhiều khối @media print/forced-colors
// xếp chồng theo vòng; trích mọi khối cân bằng ngoặc thay vì slice từ
// khối cuối (khối cuối là lớp dot-3410, không chứa rule của vòng này).
function mediaBlocks(source: string, query: string): string {
  const blocks: string[] = [];
  let from = 0;
  for (;;) {
    const start = source.indexOf(query, from);
    if (start < 0) break;
    const open = source.indexOf('{', start);
    let depth = 0;
    let end = open;
    for (; end < source.length; end += 1) {
      if (source[end] === '{') depth += 1;
      else if (source[end] === '}') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    blocks.push(source.slice(start, end + 1));
    from = end + 1;
  }
  return blocks.join('\n');
}

const scope = `${shell}\n${home}\n${login}`;

const luminance = (hex: string): number => {
  const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i + 1, i + 3), 16) / 255);
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
};
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('dot-3357 Shell/trang chủ/đăng nhập mẫu 3 (cập nhật vòng 36 S1)', () => {
  it('bảng màu mẫu 3 trong phạm vi, không màu ocean cũ/gradient', () => {
    for (const hex of ['#003087', '#212b32', '#4c6272', '#f0f4f5']) {
      expect(scope.toLowerCase(), hex).toContain(hex);
    }
    expect(scope).not.toMatch(/#(073B5C|0A4D73|0A5C8C|1283C3)/i);
    expect(scope).not.toContain('bg-gradient');
    expect(shell).not.toContain('his-sidebar');
    // Vòng 37 S6 đã chuyển globals.css sang token mẫu 3; bí danh
    // ocean chỉ trỏ về token mẫu 3 (vòng 38 S4 bỏ khóa defect cũ).
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('--his-mau3-bg: #f0f4f5;');
    expect(css).toContain('--his-ocean-deep: var(--his-mau3-blue);');
    expect(css).toContain('--his-ocean-header: var(--his-mau3-blue);');
    expect(css).toContain('--his-ocean-primary: var(--his-mau3-blue);');
    expect(css).toContain('--his-ocean-accent: var(--his-mau3-blue);');
    expect(css).toContain('--his-ocean-bg: var(--his-mau3-bg);');
    expect(css.toLowerCase()).not.toContain('#073b5c');
    expect(css.toLowerCase()).not.toContain('#0a4d73');
  });

  it('không còn lớp màu cũ hay cầu vồng trong phạm vi', () => {
    expect(scope).not.toMatch(/teal|emerald|cyan|rainbow|violet|fuchsia|amber|rose-/i);
    for (const hex of ['#0f766e', '#115e59', '#134e4a', '#0d9488', '#14b8a6']) {
      expect(scope.toLowerCase()).not.toContain(hex);
    }
  });

  it('cặp chữ/nền dùng thật đạt WCAG AA >= 4.5:1', () => {
    const pairs: Array<[string, string]> = [
      ['#ffffff', '#003087'], // chữ trắng trên thanh trên/mục đang chọn
      ['#eaf4fa', '#003087'], // nhãn phụ trên thanh trên
      ['#c2dcec', '#003087'], // phụ đề thương hiệu
      ['#003087', '#ffffff'], // liên kết, tiêu đề
      ['#212b32', '#ffffff'], // chữ chính
      ['#212b32', '#f0f4f5'], // chữ chính trên nền xám nhạt
      ['#4c6272', '#ffffff'], // chữ phụ, điều hướng nhanh
      ['#4c6272', '#f0f4f5'],
    ];
    for (const [fg, bg] of pairs) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('Shell: breadcrumb gọn, thanh trên cùng, bỏ qua điều hướng còn nguyên', () => {
    expect(shell).toContain('aria-label="Đường dẫn phân cấp"');
    expect(shell).toContain('aria-current="page"');
    expect(shell).toContain('his-topbar');
    expect(shell).toContain('Bỏ qua điều hướng — tới nội dung chính');
    expect(shell).toContain('Danh mục điều hướng');
    // Mẫu 3: một nút đăng xuất duy nhất trên thanh trên (mọi cỡ màn hình).
    expect(shell.match(/<LogoutButton \/>/g)).toHaveLength(1);
    expect(shell).toContain('his-menubar sticky top-0 z-30 w-full bg-white');
  });

  it('điện thoại: điều hướng nhanh cố định không che nội dung', () => {
    expect(shell).toContain('aria-label="Điều hướng nhanh"');
    expect(shell).toContain('his-bottom-nav');
    expect(shell).toContain('his-main');
    expect(css).toMatch(/\.his-bottom-nav \{[^}]*position: fixed/);
    expect(css).toMatch(/\.his-bottom-nav \{[^}]*padding-bottom: env\(safe-area-inset-bottom\)/);
    expect(css).toMatch(/\.his-main \{[^}]*padding-bottom: calc\(6rem \+ env\(safe-area-inset-bottom\)\)/);
    expect(css).toMatch(/@media \(min-width: 1024px\) \{\s*\.his-main \{\s*padding-bottom: 2rem/);
    expect(mediaBlocks(css, '@media print')).toContain('.his-bottom-nav');
  });

  it('trang chủ: đầu trang trắng mẫu 3, chỉ số thật, nhóm đồng bộ với Shell', () => {
    expect(home).toContain('Trang chủ — Quản trị dữ liệu cơ sở');
    expect(home).toContain('aria-label="Chỉ số dữ liệu nền"');
    expect(home).toContain('Chưa kết nối'); // lỗi nguồn không hiện số 0 giả
    for (const g of ['Quản trị hệ thống', 'Tổ chức', 'Dữ liệu cơ bản', 'Chức năng bổ sung']) {
      expect(home).toContain(g);
      expect(shell).toContain(g);
    }
    expect(home).toContain('data-testid="connection-status"');
  });

  it('đăng nhập: thanh trên #003087, giữ nguyên biểu mẫu thật', () => {
    expect(login).toContain('his-login-shell');
    expect(login).toContain('Quản trị dữ liệu cơ sở');
    expect(login).toContain('Đang tải trang đăng nhập…');
    expect(login).toContain('<LoginForm />');
    expect(css).toMatch(/\.his-login-shell main \{[^}]*min-height: auto/);
  });
});

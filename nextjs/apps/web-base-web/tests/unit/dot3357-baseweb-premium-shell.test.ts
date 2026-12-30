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

describe('dot-3357 premium ocean Shell/trang chủ/đăng nhập', () => {
  it('token ocean có mặt trong phạm vi, nền trắng/#F4F9FC', () => {
    for (const hex of ['#073B5C', '#0A4D73', '#0A5C8C', '#1283C3', '#F4F9FC']) {
      expect(scope, hex).toContain(hex);
    }
    expect(css).toContain('--his-ocean-deep: #073b5c');
    expect(css).toContain('--his-ocean-header: #0a4d73');
    expect(css).toContain('--his-ocean-primary: #0a5c8c');
    expect(css).toContain('--his-ocean-accent: #1283c3');
    expect(css).toContain('--his-ocean-bg: #f4f9fc');
  });

  it('không còn lớp màu cũ hay cầu vồng trong phạm vi', () => {
    expect(scope).not.toMatch(/teal|emerald|cyan|rainbow|violet|fuchsia|amber|rose-/i);
    for (const hex of ['#0f766e', '#115e59', '#134e4a', '#0d9488', '#14b8a6']) {
      expect(scope.toLowerCase()).not.toContain(hex);
    }
  });

  it('cặp chữ/nền dùng thật đạt WCAG AA >= 4.5:1', () => {
    const pairs: Array<[string, string]> = [
      ['#ffffff', '#073b5c'], // chữ trắng trên thanh bên/hero
      ['#ffffff', '#0a4d73'], // chữ trắng trên gradient hero
      ['#ffffff', '#0a5c8c'], // mục đang chọn, nút tìm kiếm
      ['#eaf4fa', '#073b5c'], // chữ phụ thanh bên/hero
      ['#c2dcec', '#073b5c'], // phụ đề thương hiệu
      ['#9ccfe8', '#073b5c'], // nhãn nhóm điều hướng
      ['#073b5c', '#ffffff'], // tiêu đề, breadcrumb hiện tại
      ['#0a5c8c', '#ffffff'], // liên kết
      ['#0a5c8c', '#f4f9fc'], // liên kết trên thẻ nhóm
      ['#476274', '#ffffff'], // chữ phụ, điều hướng nhanh
      ['#476274', '#f4f9fc'],
      ['#102a3c', '#f4f9fc'], // chữ chính
    ];
    for (const [fg, bg] of pairs) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    // #1283C3 chỉ vạch nhấn trang trí: không đặt chữ thường lên trên.
    expect(contrast('#ffffff', '#1283c3')).toBeLessThan(4.5);
    expect(scope).not.toContain('bg-[#1283C3]');
  });

  it('Shell: breadcrumb gọn, thanh trên cùng, bỏ qua điều hướng còn nguyên', () => {
    expect(shell).toContain('aria-label="Đường dẫn phân cấp"');
    expect(shell).toContain('aria-current="page"');
    expect(shell).toContain('his-topbar');
    expect(shell).toContain('Bỏ qua điều hướng — tới nội dung chính');
    expect(shell).toContain('Danh mục điều hướng');
    // Nút đăng xuất + về SSO (trong LogoutButton) ở máy tính và điện thoại.
    expect(shell.match(/<LogoutButton \/>/g)).toHaveLength(2);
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

  it('trang chủ: hero ocean, chỉ số thật, nhóm đồng bộ với Shell', () => {
    expect(home).toContain('Trang chủ — Quản trị dữ liệu cơ sở');
    expect(home).toContain('aria-label="Chỉ số dữ liệu nền"');
    expect(home).toContain('Chưa kết nối'); // lỗi nguồn không hiện số 0 giả
    for (const g of ['Quản trị hệ thống', 'Tổ chức', 'Dữ liệu cơ bản', 'Chức năng bổ sung']) {
      expect(home).toContain(g);
      expect(shell).toContain(g);
    }
    expect(home).toContain('data-testid="connection-status"');
  });

  it('đăng nhập: khung thương hiệu ocean, giữ nguyên biểu mẫu thật', () => {
    expect(login).toContain('his-login-shell');
    expect(login).toContain('Quản trị dữ liệu cơ sở');
    expect(login).toContain('Đang tải trang đăng nhập…');
    expect(login).toContain('<LoginForm />');
    expect(css).toMatch(/\.his-login-shell main \{[^}]*min-height: auto/);
  });
});

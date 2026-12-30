import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 15 slice S5 web-base-web — premium ocean và tiếng Việt có
 * dấu trong phạm vi khung trang/bố cục/đăng nhập/trang chủ.
 * Quy trình sáu bước ghi ở docs/round15-s5-workflow.md.
 *
 * Khoá: bảng màu xanh biển #073B5C/#0A4D73/#0A5C8C, nhấn #1283C3
 * chỉ làm vạch trang trí; tương phản AA tính trực tiếp từ mã màu;
 * thẻ trang hệ thống cho trang lỗi/không tìm thấy; chữ trạng thái
 * kết nối trên thẻ chỉ số; nhãn biểu mẫu gắn htmlFor; nút phiên
 * xuống dòng được trên điện thoại; không ký tự CJK và không chuỗi
 * hiển thị thiếu dấu trong phạm vi.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const css = read('src/app/globals.css');
const shell = read('src/components/Shell.tsx');
const logout = read('src/components/LogoutButton.tsx');
const layout = read('src/app/layout.tsx');
const loginPage = read('src/app/login/page.tsx');
const loginForm = read('src/components/LoginForm.tsx');
const home = read('src/app/page.tsx');
const errorPage = read('src/app/error.tsx');
const notFound = read('src/app/not-found.tsx');
const workflow = read('docs/round15-s5-workflow.md');

const scope: Record<string, string> = {
  'globals.css': css,
  'Shell.tsx': shell,
  'LogoutButton.tsx': logout,
  'layout.tsx': layout,
  'login/page.tsx': loginPage,
  'LoginForm.tsx': loginForm,
  'page.tsx': home,
  'error.tsx': errorPage,
  'not-found.tsx': notFound,
};

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 15 S5 — bảng màu ocean và tương phản AA', () => {
  it('giữ đúng xanh biển đậm, tiêu đề, chính và nhấn trang trí', () => {
    for (const token of ['#073B5C', '#0A4D73', '#0A5C8C', '#1283C3', '#F4F9FC']) {
      expect(css.toUpperCase()).toContain(token);
    }
    expect(workflow).toContain('#073B5C');
    expect(workflow).toContain('senior tự phê duyệt');
  });

  it('mọi cặp chữ/nền dùng cho chữ nhỏ đạt AA tối thiểu 4,5:1', () => {
    const pairs: [string, string][] = [
      ['#FFFFFF', '#073B5C'],
      ['#FFFFFF', '#0A4D73'],
      ['#FFFFFF', '#0A5C8C'],
      ['#073B5C', '#FFFFFF'],
      ['#476274', '#FFFFFF'],
      ['#476274', '#F4F9FC'],
      ['#9CCFE8', '#073B5C'],
      ['#EAF4FA', '#0A4D73'],
      ['#047857', '#ECFDF5'],
      ['#92400E', '#FFFBEB'],
      ['#0A4D73', '#EDF5FA'],
    ];
    for (const [fg, bg] of pairs) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    // Nhấn sáng không đạt AA cho chữ nhỏ nên chỉ làm vạch trang trí.
    expect(contrast('#FFFFFF', '#1283C3')).toBeLessThan(4.5);
    expect(css).toContain('không bao giờ làm chữ nhỏ');
  });

  it('globals.css cân bằng ngoặc và không đóng chú thích sớm', () => {
    const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(withoutComments).not.toContain('*/');
    const open = (withoutComments.match(/\{/g) ?? []).length;
    const close = (withoutComments.match(/\}/g) ?? []).length;
    expect(open).toBe(close);
    expect(open).toBeGreaterThan(100);
  });
});

describe('vòng 15 S5 — trang hệ thống premium ocean', () => {
  it('trang lỗi và không tìm thấy dùng thẻ hệ thống, bỏ lớp xám/xanh ngọc cũ', () => {
    for (const page of [errorPage, notFound]) {
      expect(page).toContain('his-system-page');
      expect(page).toContain('his-system-card');
      expect(page).toContain('Viet HIS — Base Web');
      expect(page).toContain('Quản trị dữ liệu cơ sở');
      expect(page).toContain('bg-[#0A5C8C]');
      expect(page).toContain('min-h-[48px]');
      expect(page).not.toContain('slate-');
      expect(page).not.toContain('teal-');
    }
    expect(errorPage).toContain('Đã xảy ra lỗi');
    expect(errorPage).toContain('Lỗi hệ thống');
    expect(errorPage).toContain('his-system-code');
    expect(errorPage).toContain('onClick={reset}');
    expect(notFound).toContain('Không tìm thấy trang');
    expect(notFound).toContain('404');
    expect(notFound).toContain('Về trang tổng quan');
  });

  it('lớp hệ thống có điện thoại hẹp, giảm chuyển động, tương phản cưỡng bức, in ấn', () => {
    const layer = css.slice(css.indexOf('Vòng 15 slice S5'));
    for (const selector of [
      '.his-system-page',
      '.his-system-card',
      '.his-system-badge',
      '.his-system-code',
      '.his-system-actions',
      '.his-kpi-status--ok',
      '.his-kpi-status--warn',
      '.his-session-action',
      '@media (max-width: 480px)',
      '@media (prefers-reduced-motion: reduce)',
      '@media (forced-colors: active)',
      '@media print',
      'overflow-wrap: anywhere',
    ]) {
      expect(layer).toContain(selector);
    }
  });
});

describe('vòng 15 S5 — trang chủ, khung trang, đăng nhập', () => {
  it('thẻ chỉ số hiện chữ trạng thái kết nối kèm chấm, không chỉ màu', () => {
    expect(home).toContain("{k.connected ? 'Đang kết nối' : 'Chưa kết nối'}");
    // Mẫu 3: chấm một xanh #003087 khi kết nối, đỏ chỉ khi lỗi.
    expect(home).toContain("k.connected ? 'h-2 w-2 shrink-0 rounded-full bg-[#003087]' : 'h-2 w-2 shrink-0 rounded-full bg-red-700'");
    expect(home).not.toContain('his-kpi-status');
    expect(home).toContain('aria-label="Chỉ số dữ liệu nền"');
  });

  it('khung trang nhắc kiểm tra trước khi lưu và có liên kết về đầu nội dung', () => {
    expect(shell).toContain('kiểm tra mã, tên và trạng thái hiệu lực trước khi lưu thay đổi.');
    expect(shell).toContain('Về đầu nội dung');
    expect(shell).toContain('href="#base-web-main-content"');
    expect(shell).toContain('Phiên đăng nhập đang hoạt động');
  });

  it('nút phiên xuống dòng được trong khung, lỗi chiếm hết bề ngang', () => {
    expect(logout).toContain('his-session-action');
    expect(logout).not.toContain('whitespace-nowrap');
    expect(logout).toContain('Đăng xuất thất bại, vui lòng thử lại');
    expect(logout).toContain('Về trang chủ SSO');
  });

  it('biểu mẫu đăng nhập gắn nhãn htmlFor, có gợi ý và nút hiện mật khẩu ngoài nhãn', () => {
    expect(loginForm).toContain('htmlFor="ten-dang-nhap"');
    expect(loginForm).toContain('htmlFor="mat-khau"');
    expect(loginForm).toContain('id="goi-y-ten-dang-nhap"');
    expect(loginForm).toContain('id="goi-y-mat-khau"');
    expect(loginForm).toContain('Dùng tài khoản được cấp quyền quản trị dữ liệu cơ sở.');
    expect(loginForm).toContain("aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}");
    // Logic đăng nhập và khoá gửi lặp giữ nguyên.
    expect(loginForm).toContain('submittingRef');
    expect(loginForm).toContain("fetch('/api/auth/login'");
    expect(loginPage).toContain('Quản trị dữ liệu cơ sở');
    expect(layout).toContain("themeColor: '#073B5C'");
  });
});

describe('vòng 15 S5 — tiếng Việt có dấu, không CJK trong phạm vi', () => {
  it('không tệp nào trong phạm vi chứa ký tự CJK', () => {
    for (const [name, content] of Object.entries(scope)) {
      expect(content, name).not.toMatch(/[㐀-鿿豈-﫿]/);
    }
  });

  it('chuỗi hiển thị thiếu dấu ở trang chủ đã Việt hoá', () => {
    expect(home).toContain('Danh mục theo vai trò');
    expect(home).toContain('mục danh mục');
    expect(home).not.toContain('Menu theo vai trò');
    expect(home).not.toContain('mục menu');
  });

  it('nhãn hiển thị chính đều có dấu đầy đủ', () => {
    const labels = [
      'Trang chủ',
      'Quản trị dữ liệu cơ sở',
      'Đã đăng nhập',
      'Đăng nhập',
      'Tên đăng nhập',
      'Mật khẩu',
      'Trạng thái kết nối',
      'Đã xảy ra lỗi',
      'Không tìm thấy trang',
    ];
    const joined = Object.values(scope).join('\n');
    for (const label of labels) {
      expect(joined).toContain(label);
    }
  });
});

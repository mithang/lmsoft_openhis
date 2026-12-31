import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3379 (slice 4/6 vòng 6 web-base-web): premium ocean xanh biển
 * + trắng nghiêm túc cho Shell/trang chủ/đăng nhập. Khóa phần bị
 * mất khi merge dot-3357 với dot-3358 (khối .his-shell/.his-sidebar/
 * .his-topbar/.his-main/.his-bottom-nav/.his-login-* trong
 * globals.css) và mốc giao diện mới vòng 6: sóng hero, thẻ chỉ số
 * có vạch nhấn + ghi chú lối vào, chấm trạng thái kèm chữ, vạch
 * phân nhóm điều hướng, nhãn trạng thái thanh trên cùng. Không đổi
 * nghiệp vụ/API/route; không đụng favicon/manifest, bảng CRUD,
 * biểu mẫu (LoginForm giữ nguyên, chỉ bọc trình bày).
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

describe('dot-3379 Shell/trang chủ/đăng nhập mẫu 3 (cập nhật vòng 36 S1)', () => {
  it('khôi phục khối bố cục Shell bị mất khi merge: thanh bên/topbar/bottom-nav/main', () => {
    expect(css).toMatch(/\.his-shell \{[^}]*background-color: var\(--his-ocean-bg\)/);
    expect(css).toMatch(/\.his-sidebar \{[^}]*var\(--his-gradient-sidebar\)/);
    expect(css).toMatch(/\.his-topbar \{[^}]*background-color: rgb\(255 255 255 \/ 0\.94\)/);
    expect(css).toMatch(/\.his-bottom-nav \{[^}]*position: fixed/);
    expect(css).toMatch(/\.his-bottom-nav \{[^}]*padding-bottom: env\(safe-area-inset-bottom\)/);
    expect(css).toMatch(/\.his-main \{[^}]*padding-bottom: calc\(6rem \+ env\(safe-area-inset-bottom\)\)/);
    expect(css).toMatch(/@media \(min-width: 1024px\) \{\s*\.his-main \{\s*padding-bottom: 2rem/);
    expect(mediaBlocks(css, '@media print')).toContain('.his-bottom-nav');
    expect(mediaBlocks(css, '@media print')).toContain('.his-topbar');
  });

  it('khôi phục khung đăng nhập .his-login-* và giữ nguyên biểu mẫu thật', () => {
    expect(css).toMatch(/\.his-login-shell main \{[^}]*min-height: auto/);
    expect(css).toMatch(/\.his-login-shell main > div \{[^}]*box-shadow: var\(--his-shadow-lg\)/);
    expect(css).toMatch(/\.his-login-shell main h1 \{[^}]*color: var\(--his-ocean-deep\)/);
    expect(login).toContain('<LoginForm />');
    // Vòng 37 S5 bỏ class his-login-hero; thanh trên #003087 phẳng.
    expect(login).not.toContain('his-login-hero');
    expect(login).toContain('w-full max-w-none bg-[#003087] px-4 py-3 shadow-none');
    expect(login).toContain('Chỉ tài khoản được cấp quyền mới vào được cổng quản trị dữ liệu cơ sở.');
  });

  it('bảng màu mẫu 3 trong phạm vi, không màu ocean cũ/gradient/cầu vồng', () => {
    for (const hex of ['#003087', '#212b32', '#4c6272', '#f0f4f5']) {
      expect(scope.toLowerCase(), hex).toContain(hex);
    }
    expect(scope).not.toMatch(/#(073B5C|0A4D73|0A5C8C|1283C3)/i);
    expect(scope).not.toContain('bg-gradient');
    expect(shell).not.toContain('his-sidebar');
    expect(scope).not.toMatch(/teal|emerald|cyan|rainbow|violet|fuchsia|amber|rose-/i);
    // Vòng 37 S6: token chuẩn mẫu 3, bí danh ocean trỏ về mẫu 3.
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('--his-ocean-deep: var(--his-mau3-blue);');
    expect(css.toLowerCase()).not.toContain('#073b5c');
    expect(css.toLowerCase()).not.toContain('#0a4d73');
  });

  it('Shell: vạch phân nhóm, thẻ phiên + nhãn trạng thái kèm chữ', () => {
    expect(shell).toContain('his-nav-group');
    expect(css).toMatch(/\.his-nav-group::after \{[^}]*border-top: 1px solid rgb\(156 207 232/);
    expect(shell).toContain('Phiên đăng nhập đang hoạt động');
    expect(shell).toContain('Quản trị dữ liệu cơ sở toàn viện');
    expect(shell.match(/<LogoutButton \/>/g)).toHaveLength(1);
    expect(shell).toContain('aria-label="Đường dẫn phân cấp"');
    expect(shell).toContain('aria-label="Điều hướng nhanh"');
  });

  it('trang chủ: đầu trắng vạch trên #003087, trạng thái kết nối thật, thẻ chỉ số có lối vào', () => {
    expect(home).not.toContain('his-home-hero');
    expect(home).toContain('mb-6 w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-4 shadow-none');
    expect(home).not.toContain('gradient');
    expect(home).toContain('Trạng thái kết nối: tất cả 5 nguồn dữ liệu đang kết nối');
    expect(home).toContain('nguồn dữ liệu chưa kết nối — xem chi tiết bên dưới');
    expect(home).toContain('block h-full min-h-[44px] min-w-0 break-words rounded-sm border border-[#D0D7DE] border-t-2 border-t-[#003087] bg-white p-4 shadow-none');
    for (const note of ['Mở danh sách cơ sở', 'Mở danh mục khoa', 'Mở quản trị người dùng', 'Mở ứng dụng hệ thống']) {
      expect(home).toContain(note);
    }
    // Lỗi nguồn vẫn hiện "Chưa kết nối", không hiện số 0 giả.
    expect(home).toContain('Chưa kết nối');
    expect(home.match(/mt-6 w-full min-w-0 max-w-none (?:scroll-mt-24 )?rounded-sm border border-\[#D0D7DE\] bg-white p-4 shadow-none sm:p-5/g)).toHaveLength(4);
    expect(home).toContain('border-l-4 border-l-[#003087] pl-3 text-lg font-bold');
  });

  it('chấm trạng thái luôn kèm chữ; reduced-motion + forced-colors có mặt', () => {
    expect(css).toMatch(/\.his-status-dot \{[^}]*border-radius: var\(--his-radius-pill\)/);
    expect(css).toContain('.his-status-dot--warn');
    expect(scope.match(/his-status-dot/g)?.length).toBeGreaterThanOrEqual(2);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^}]*\.his-kpi-card/);
    expect(mediaBlocks(css, '@media (forced-colors: active)')).toContain('.his-sidebar');
  });

  it('tiếng Việt có dấu ở mốc giao diện mới', () => {
    for (const text of [
      'Phiên đăng nhập đang hoạt động',
      'Trang chủ — Quản trị dữ liệu cơ sở',
      'Chỉ số dữ liệu nền',
      'Danh mục điều hướng',
      'Bỏ qua phần giới thiệu — tới biểu mẫu đăng nhập',
    ]) {
      expect(scope).toContain(text);
    }
  });
});

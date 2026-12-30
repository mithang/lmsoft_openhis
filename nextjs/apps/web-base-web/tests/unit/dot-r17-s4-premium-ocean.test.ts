import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 17 slice S4 web-base-web — khung trang, trang chủ, đăng nhập,
 * bảng và biểu mẫu dùng chung. Quy trình sáu bước ghi ở
 * docs/round17-s4-workflow.md (tài liệu lịch sử của vòng đó).
 *
 * Vòng 38 S1 cập nhật guard màu theo code hiện tại: mẫu 3 một xanh
 * biển đậm #003087 trên trắng/xám, không còn bảng màu ocean cũ
 * trong globals.css. Khóa: token mẫu 3 và tương phản AA tính trực
 * tiếp từ mã màu; mức độ hộp thoại kèm chữ; thanh hành động biểu mẫu
 * tránh thanh điều hướng nhanh điện thoại; gợi ý vuốt ngang chỉ hiện
 * trên điện thoại hẹp; gợi ý đăng nhập nối aria-describedby; không
 * ký tự CJK và chuỗi hiển thị mới có dấu đầy đủ trong phạm vi.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const css = read('src/app/globals.css');
const dialog = read('src/components/OceanConfirmDialog.tsx');
const crud = read('src/components/BaseCrudClient.tsx');
const browse = read('src/components/ServerPagedBrowse.tsx');
const loginForm = read('src/components/LoginForm.tsx');
const shell = read('src/components/Shell.tsx');
const home = read('src/app/page.tsx');
const workflow = read('docs/round17-s4-workflow.md');

const layer = css.slice(css.indexOf('Vòng 17 slice S4'));

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 17 S4 (cập nhật vòng 38) — bảng màu mẫu 3 và tương phản AA', () => {
  it('giữ đúng một xanh #003087, trắng/xám và chữ mẫu 3, không còn ocean cũ', () => {
    for (const token of [
      '--his-mau3-blue: #003087',
      '--his-mau3-bg: #f0f4f5',
      '--his-mau3-surface: #ffffff',
      '--his-mau3-header-grey: #e8edee',
      '--his-mau3-border: #d8dde0',
      '--his-mau3-text: #212b32',
      '--his-mau3-muted: #4c6272',
      '--his-mau3-control-border: #768692',
      // Bí danh ocean còn lại chỉ trỏ về token mẫu 3, không tự mang
      // giá trị màu riêng.
      '--his-ocean-deep: var(--his-mau3-blue)',
      '--his-ocean-header: var(--his-mau3-blue)',
      '--his-ocean-primary: var(--his-mau3-blue)',
      '--his-ocean-accent: var(--his-mau3-blue)',
      '--his-ocean-bg: var(--his-mau3-bg)',
      '--his-ocean-text: var(--his-mau3-text)',
      '--his-ocean-text-muted: var(--his-mau3-muted)',
    ]) {
      expect(css).toContain(token);
    }
    for (const oldOcean of ['#073B5C', '#0A4D73', '#0A5C8C', '#1283C3', '#F4F9FC']) {
      expect(css.toUpperCase()).not.toContain(oldOcean);
    }
    // Tài liệu workflow vòng 17 là lịch sử; chỉ khoá dấu vết phê
    // duyệt, không khoá bảng màu cũ trong đó nữa.
    expect(workflow).toContain('senior tự phê duyệt');
  });

  it('mọi cặp chữ và nền mẫu 3 đạt AA tối thiểu 4,5:1', () => {
    const pairs: [string, string][] = [
      ['#B91C1C', '#FEF2F2'],
      ['#003087', '#F0F4F5'],
      ['#FFFFFF', '#B91C1C'],
      ['#FFFFFF', '#003087'],
      ['#003087', '#FFFFFF'],
      ['#212B32', '#FFFFFF'],
      ['#212B32', '#F0F4F5'],
      ['#4C6272', '#FFFFFF'],
      ['#4C6272', '#F0F4F5'],
    ];
    for (const [fg, bg] of pairs) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    // Viền điều khiển #768692 trên trắng chỉ 3,75:1 nên chỉ làm
    // viền, không làm chữ nhỏ.
    expect(contrast('#768692', '#FFFFFF')).toBeLessThan(4.5);
    expect(css).toContain('#768692 trên trắng là 3,75:1');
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

describe('vòng 17 S4 — hộp thoại xác nhận dùng chung', () => {
  it('mức độ đọc thành chữ theo cờ phá hủy, vạch trên đỏ/xanh mẫu 3 (vòng 36 S1)', () => {
    expect(dialog).not.toContain('his-dialog-badge');
    expect(dialog).toContain("request.danger ? 'border-t-red-700' : 'border-t-[#003087]'");
    expect(dialog).toContain('Thao tác phá hủy — cần xác nhận');
    expect(dialog).toContain('Cần xác nhận trước khi tiếp tục');
    expect(dialog).toContain('his-dialog-backdrop');
    expect(dialog).toContain('his-dialog-card');
    // Logic hộp thoại giữ nguyên: vai trò, phím Esc, bẫy tiêu điểm.
    expect(dialog).toContain('role="alertdialog"');
    expect(dialog).toContain("e.key === 'Escape'");
    expect(dialog).toContain('trapFocusIndex');
  });

  it('lớp hộp thoại có giảm chuyển động, tương phản cưỡng bức, in ấn', () => {
    for (const selector of [
      '.his-dialog-backdrop',
      '.his-dialog-card',
      '.his-dialog-badge--danger',
      '.his-dialog-badge--info',
      '@keyframes his-dialog-in',
      '@media (prefers-reduced-motion: reduce)',
      '@media (forced-colors: active)',
      '@media print',
      'backdrop-filter: blur(3px)',
    ]) {
      expect(layer).toContain(selector);
    }
  });
});

describe('vòng 17 S4 — bảng và biểu mẫu dùng chung trên điện thoại', () => {
  it('thanh hành động biểu mẫu tránh thanh điều hướng nhanh dưới 1024px', () => {
    expect(crud).toContain('his-form-actions sticky bottom-0');
    // Vòng 41 S2: vòng 40 S3b hợp nhất :root nên định nghĩa token
    // chiều cao thanh điều hướng ở đầu tệp, lớp vòng 17 chỉ còn
    // nơi dùng token trong phép tính tránh thanh điều hướng.
    expect(css).toContain('--his-bottom-nav-height: 56px;');
    expect(css).toContain('--his-shell-bottom-target: 56px;');
    expect(css.indexOf('--his-bottom-nav-height: 56px;')).toBeLessThan(
      css.indexOf('Vòng 17 slice S4'),
    );
    expect(layer).toContain(
      'bottom: calc(var(--his-bottom-nav-height) + env(safe-area-inset-bottom))',
    );
    expect(layer).toContain('@media (max-width: 1023px)');
    // Thanh điều hướng nhanh của khung trang vẫn là mốc 56px.
    expect(shell).toContain('his-bottom-nav');
    expect(shell).toContain('min-h-[56px]');
  });

  it('gợi ý vuốt ngang có ở cả hai bảng dùng chung, chỉ hiện điện thoại hẹp', () => {
    for (const source of [crud, browse]) {
      expect(source).toContain('his-table-hint');
      expect(source).toContain('Bảng có thể vuốt ngang trên điện thoại để xem thêm cột.');
    }
    expect(layer).toContain('.his-table-hint {\n  display: none;\n}');
    expect(layer).toContain('@media (max-width: 639px)');
    expect(layer).toContain('overflow-wrap: anywhere');
  });

  it('nhóm trường, nút chọn tệp, tiêu đề bảng và truy cập nhanh theo mẫu 3', () => {
    for (const selector of [
      ':where(main fieldset)',
      ':where(main legend)',
      "::file-selector-button",
      ':where(main caption:not(.sr-only))',
      "nav[aria-label='Truy cập nhanh']",
    ]) {
      expect(layer).toContain(selector);
    }
    expect(home).toContain('aria-label="Truy cập nhanh"');
  });
});

describe('vòng 17 S4 — đăng nhập và tiếng Việt có dấu', () => {
  it('gợi ý dưới ô nhập nối vào aria-describedby cùng lỗi khi có lỗi', () => {
    // Vòng 28 S4: mô tả lỗi chỉ gắn trường đang invalid, lỗi máy
    // chủ không còn đọc như mô tả của cả hai trường.
    expect(loginForm).toContain(
      "aria-describedby={invalidField === 'username' ? 'goi-y-ten-dang-nhap loi-dang-nhap' : 'goi-y-ten-dang-nhap'}",
    );
    expect(loginForm).toContain(
      "aria-describedby={invalidField === 'password' ? 'goi-y-mat-khau loi-dang-nhap' : 'goi-y-mat-khau'}",
    );
    // Logic đăng nhập và khóa gửi lặp giữ nguyên.
    expect(loginForm).toContain('submittingRef');
    expect(loginForm).toContain("fetch('/api/auth/login'");
  });

  it('không tệp nào trong phạm vi chứa ký tự CJK, chuỗi mới có dấu đầy đủ', () => {
    const scope: Record<string, string> = {
      'globals.css': css,
      'OceanConfirmDialog.tsx': dialog,
      'BaseCrudClient.tsx': crud,
      'ServerPagedBrowse.tsx': browse,
      'LoginForm.tsx': loginForm,
      'round17-s4-workflow.md': workflow,
    };
    for (const [name, content] of Object.entries(scope)) {
      expect(content, name).not.toMatch(/[㐀-鿿豈-﫿]/);
    }
    const joined = Object.values(scope).join('\n');
    for (const label of [
      'Thao tác phá hủy — cần xác nhận',
      'Cần xác nhận trước khi tiếp tục',
      'Bảng có thể vuốt ngang trên điện thoại để xem thêm cột.',
      'Quản trị dữ liệu cơ sở',
    ]) {
      expect(joined).toContain(label);
    }
  });
});

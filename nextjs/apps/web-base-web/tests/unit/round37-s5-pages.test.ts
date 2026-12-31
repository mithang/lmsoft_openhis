import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 37 S5 web-base-web — shell pages theo mẫu 3 (trắng trong
 * nghiêm túc, full màn hình, một xanh #003087 duy nhất): trang chủ,
 * đăng nhập, đổi mật khẩu, giới thiệu, từ điển, lỗi, không tìm thấy.
 * Gỡ hẳn lớp màu trang trí cũ + style nội tuyến đè nền/bóng + class
 * trang trí dùng chung của globals khỏi các trang này; class
 * Tailwind tường minh tại chỗ (trắng/xám, viền xám, bo góc nhỏ,
 * không bóng). Logic/auth/dữ liệu/nhãn truy cập giữ nguyên.
 */
const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const FILES = [
  'src/app/page.tsx',
  'src/app/login/page.tsx',
  'src/app/doi-mat-khau/page.tsx',
  'src/app/doi-mat-khau/ChangePasswordClient.tsx',
  'src/app/gioi-thieu/page.tsx',
  'src/app/tu-dien/page.tsx',
  'src/app/error.tsx',
  'src/app/not-found.tsx',
] as const;
const src = Object.fromEntries(FILES.map((f) => [f, read(f)]));
const all = FILES.map((f) => src[f]);

// Token màu trang trí cũ bị cấm — ghép chuỗi để chính file kiểm tra
// này không chứa token bị cấm.
const BANNED = new RegExp(['grad' + 'ient', 'oce' + 'an'].join('|'), 'i');

describe('vòng 37 S5 mẫu 3 — shell pages web-base-web', () => {
  it('không còn lớp màu trang trí cũ, style nội tuyến hay bóng/bo góc lớn', () => {
    for (const [file, content] of Object.entries(src)) {
      expect(content, file).not.toMatch(BANNED);
      expect(content, file).not.toContain('style={{');
      expect(content, file).not.toContain('var(--his-');
      expect(content, file).not.toMatch(/shadow-(sm|md|lg|xl)\b/);
      expect(content, file).not.toMatch(/rounded-(xl|2xl)\b/);
      expect(content, file).not.toMatch(
        /his-(home-hero|home-section|kpi-card|menu-group|login-hero|system-|status-dot|btn-primary)/,
      );
    }
  });

  it('một xanh #003087 duy nhất trên trắng/xám, đỏ chỉ cho lỗi', () => {
    const allowed = new Set([
      '#003087', '#FFFFFF', '#1F2A33', '#42525E', '#5A6B76',
      '#768692', '#D0D7DE', '#F0F4F5', '#B91C1C',
      // Vòng 86 S2: #00215C chỉ là token hover:bg-[#00215C] của
      // nút chính (hợp đồng hover mẫu 3 ở globals.css vòng 56
      // S5: nền giữ #003087 + gạch chân), không phải màu nền mới.
      '#00215C',
    ]);
    for (const [file, content] of Object.entries(src)) {
      for (const hex of content.match(/#[0-9A-Fa-f]{6}/g) ?? []) {
        expect(allowed.has(hex.toUpperCase()), `${file} ${hex}`).toBe(true);
      }
      expect(content, file).toContain('#003087');
      expect(content, file).toContain('bg-white');
      expect(content, file).toContain('max-w-none');
      expect(content, file).not.toMatch(/max-w-(xl|3xl|md)\b/);
    }
  });

  it('đăng nhập trắng sạch: thanh trên xanh mỏng, giới thiệu nền trắng full màn hình', () => {
    const login = src['src/app/login/page.tsx'];
    expect(login).toContain(
      '<header className="w-full max-w-none bg-[#003087] px-4 py-3 shadow-none sm:px-6 lg:px-8">',
    );
    expect(login).toContain('aria-label="Giới thiệu cổng quản trị"');
    expect(login).toContain('w-full max-w-none bg-white px-4 pt-6');
    expect(login).toContain('href="#bieu-mau-dang-nhap"');
    expect(login).toContain('<LoginForm />');
    expect(login).toContain('Đang tải trang đăng nhập…');
  });

  it('trang chủ/đổi mật khẩu/giới thiệu/từ điển/lỗi/404 phẳng full màn hình', () => {
    expect(src['src/app/page.tsx']).toContain(
      'border-t-4 border-t-[#003087] bg-white p-4 shadow-none',
    );
    expect(src['src/app/doi-mat-khau/page.tsx']).toContain(
      'flex min-h-dvh w-full max-w-none flex-col justify-center bg-white',
    );
    expect(src['src/app/gioi-thieu/page.tsx']).toContain(
      'mb-6 w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white',
    );
    expect(src['src/app/tu-dien/page.tsx']).toContain(
      'mb-6 w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white',
    );
    for (const f of ['src/app/error.tsx', 'src/app/not-found.tsx'] as const) {
      expect(src[f]).toContain(
        'flex min-h-svh w-full max-w-none items-center bg-white',
      );
    }
  });

  it('logic/auth giữ nguyên, chỉ đổi trình bày', () => {
    const home = src['src/app/page.tsx'];
    expect(home).toContain('await requireOperator()');
    expect(home).toContain('const currentPage = Math.min(page, totalPages);');
    expect(home).toContain('data-testid="connection-status"');

    const changePage = src['src/app/doi-mat-khau/page.tsx'];
    expect(changePage).toContain('getSession((await cookies()).get(SESSION_COOKIE)?.value)');
    // Vòng 52 S1: vòng 46 S1 thay redirect('/login') cứng bằng
    // redirectToLoginOrSsoAdopt() (cookie SSO còn sống thì nhận
    // lại phiên); khóa cũ đỏ stale, khóa theo guard hiện hành.
    expect(changePage).toContain('if (!operator) return redirectToLoginOrSsoAdopt();');
    expect(changePage).not.toContain("redirect('/login')");
    expect(changePage).toContain('operatorMustChangePassword(operator)');
    expect(changePage).toContain('<LogoutButton />');

    const client = src['src/app/doi-mat-khau/ChangePasswordClient.tsx'];
    expect(client).toContain('validatePersonalPassword(newpwd, renewpwd)');
    expect(client).toContain("fetch('/api/doi-mat-khau'");
    expect(client).toContain('id="change-password-submit-btn"');
    expect(client).toContain('role="alert"');
    expect(client).toContain('role="status"');

    expect(src['src/app/gioi-thieu/page.tsx']).toContain('await requireOperator()');
    expect(src['src/app/gioi-thieu/page.tsx']).toContain('Giới thiệu nền tảng Newtouch');

    const dict = src['src/app/tu-dien/page.tsx'];
    expect(dict).toContain('await requireOperator()');
    expect(dict).toContain('href={SYS_ITEMS_HREF}');
    expect(dict).toContain("listAction: 'ItemsData_GetGridJson'");
    expect(dict).toContain("submitAction: 'ItemsData_SubmitForm'");

    const error = src['src/app/error.tsx'];
    expect(error).toContain('onClick={reset}');
    expect(error).toContain('error.digest');
    expect(error).toContain('aria-labelledby="trang-loi-tieu-de"');
    expect(src['src/app/not-found.tsx']).toContain(
      'aria-labelledby="khong-tim-thay-tieu-de"',
    );
    expect(all.join('\n')).not.toContain('TODO');
  });
});

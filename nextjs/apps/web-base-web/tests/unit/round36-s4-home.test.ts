import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 36 S4 web-base-web — rà trang chủ + đăng nhập theo mẫu 3
 * (trắng trong nghiêm túc, full màn hình, xanh đậm #003087 chỉ là
 * điểm nhấn, không thẻ KPI nhiều màu/gradient):
 * 1) globals.css cũ vẫn phủ gradient sóng ocean + bóng sâu lên
 *    .his-home-hero/.his-login-hero/.his-kpi-card/.his-login-card
 *    (background-image đè bg-white nên chữ tối nằm trên nền tối ở
 *    trang chủ); trang chủ/đăng nhập tắt bằng style nội tuyến,
 *    không sửa globals.css của slice khác.
 * 2) Khối giới thiệu đăng nhập trước đây nằm trọn trên nền xanh
 *    đậm; nay xanh đậm chỉ còn thanh trên mỏng, giới thiệu nền
 *    trắng chữ tối, nội dung full màn hình.
 * 3) Phân trang cách dùng thuốc ở trang chủ: ?page= vượt tổng số
 *    trang hiện bảng rỗng "Trang 999/N" — kẹp về trang cuối thật.
 * Logic đăng nhập (BFF, khóa gửi lặp, next an toàn, đổi mật khẩu
 * bắt buộc) giữ nguyên, không đổi.
 */
const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const home = read('src/app/page.tsx');
const loginPage = read('src/app/login/page.tsx');
const loginForm = read('src/components/LoginForm.tsx');
const all = [home, loginPage, loginForm];

describe('vòng 36 S4 mẫu 3 — trang chủ + đăng nhập web-base-web', () => {
  it('tắt gradient/bóng ocean cũ bằng style nội tuyến tại chỗ', () => {
    expect(home).toContain(
      "<header style={{ backgroundImage: 'none', boxShadow: 'none' }} className=\"his-home-hero",
    );
    expect(home).toContain("borderTop: '1px solid #D0D7DE'");
    expect(home.match(/borderLeft: '1px solid #D0D7DE'/g)).toHaveLength(4);
    expect(loginPage).toContain(
      "<header style={{ backgroundImage: 'none', boxShadow: 'none' }} className=\"his-login-hero w-full bg-[#003087]",
    );
    expect(loginForm).toContain(
      "style={{ backgroundImage: 'none', boxShadow: 'none', borderRadius: '2px' }}",
    );
    for (const src of all) {
      expect(src).not.toMatch(/bg-gradient|shadow-(sm|md|lg|xl)\b/);
    }
  });

  it('một xanh #003087 trên trắng/xám, đỏ chỉ cho trạng thái lỗi', () => {
    const allowed = new Set([
      '#003087', '#00215C', '#FFFFFF', '#1F2A33', '#42525E',
      '#5A6B76', '#768692', '#D0D7DE', '#F0F4F5', '#B91C1C',
    ]);
    for (const src of all) {
      for (const hex of src.match(/#[0-9A-Fa-f]{6}/g) ?? []) {
        expect(allowed.has(hex.toUpperCase()), hex).toBe(true);
      }
    }
    expect(home).toContain('his-kpi-card block h-full');
    expect(home).toContain('bg-white p-4 shadow-none');
    expect(home).not.toMatch(/rounded-(2xl|xl)/);
  });

  it('đăng nhập: thanh trên xanh mỏng, giới thiệu nền trắng full màn hình', () => {
    expect(loginPage).toContain('bg-[#003087] px-4 py-3');
    expect(loginPage).toContain('aria-label="Giới thiệu cổng quản trị"');
    expect(loginPage).toContain('w-full max-w-none bg-white px-4 pt-6');
    expect(loginPage).toContain('text-[#1F2A33] sm:text-3xl">Quản trị dữ liệu cơ sở');
    expect(loginPage).not.toContain('pb-10 pt-8');
    expect(loginForm).not.toContain('min-h-screen');
    expect(loginForm).toContain("style={{ color: '#1F2A33' }}");
  });

  it('trang chủ phân trang kẹp về trang cuối thật khi ?page= vượt tổng', () => {
    expect(home).toContain('const currentPage = Math.min(page, totalPages);');
    expect(home).toContain('filtered.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage)');
    expect(home).toContain('Trang {formatNumber(currentPage)}/{formatNumber(totalPages)}');
    expect(home).not.toContain('formatNumber(page)}/{formatNumber(totalPages)}');
  });

  it('logic đăng nhập giữ nguyên, chỉ đổi trình bày', () => {
    expect(loginForm).toContain("fetch('/api/auth/login'");
    expect(loginForm).toContain('submittingRef');
    expect(loginForm).toContain("resolveSafeNextPath(searchParams.get('next'))");
    expect(loginForm).toContain("router.push('/doi-mat-khau')");
    expect(loginForm).toContain('Vui lòng nhập tên đăng nhập');
    expect(loginForm).toContain('Vui lòng nhập mật khẩu');
    expect(loginPage).toContain('href="#bieu-mau-dang-nhap"');
    expect(loginPage).toContain('id="bieu-mau-dang-nhap"');
  });
});

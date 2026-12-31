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
  it('đầu trang mẫu 3 phẳng, không còn class/style tắt gradient ocean cũ', () => {
    expect(home).not.toContain('his-home-hero');
    expect(home).not.toContain('backgroundImage');
    expect(home).toContain(
      '<header className="mb-6 w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-4 shadow-none sm:p-6">',
    );
    // Vòng 73 S2: hàng trạng thái kết nối thêm một vạch trái mẫu 3 (4 → 5).
    expect(home.match(/border-l-4 border-l-\[#003087\]/g)).toHaveLength(5);
    expect(loginPage).not.toContain('his-login-hero');
    expect(loginPage).not.toContain('backgroundImage');
    expect(loginPage).toContain(
      '<header className="w-full max-w-none bg-[#003087] px-4 py-3 shadow-none sm:px-6 lg:px-8">',
    );
    expect(loginForm).toContain(
      "style={{ backgroundImage: 'none', boxShadow: 'none', borderRadius: '2px' }}",
    );
    for (const src of all) {
      expect(src).not.toMatch(/bg-gradient|shadow-(sm|md|lg|xl)\b/);
    }
  });

  it('một xanh #003087 trên trắng/xám, đỏ chỉ cho trạng thái lỗi', () => {
    // Vòng 54 S1: thêm cặp xám khóa nút vòng 53 S4 (#425466
    // trên #E5E9EC, 6,39:1 đạt AA); vẫn một xanh, đỏ chỉ lỗi.
    const allowed = new Set([
      '#003087', '#00215C', '#FFFFFF', '#1F2A33', '#42525E',
      '#425466', '#5A6B76', '#768692', '#D0D7DE', '#E5E9EC',
      '#F0F4F5', '#B91C1C',
    ]);
    for (const src of all) {
      for (const hex of src.match(/#[0-9A-Fa-f]{6}/g) ?? []) {
        expect(allowed.has(hex.toUpperCase()), hex).toBe(true);
      }
    }
    expect(home).not.toContain('his-kpi-card');
    expect(home).toContain('block h-full min-h-[44px] min-w-0 break-words rounded-sm border border-[#D0D7DE] border-t-2 border-t-[#003087]');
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

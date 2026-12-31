import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 19 slice S3b web-base-web — premium ocean shell/trang chủ/
 * đăng nhập/cơ sở (S3 gốc bị chặn execution-risk, giữ nguyên).
 * Quy trình: Planning → Review → Development → Testing → Review →
 * Publishing. Senior tự phê duyệt: xanh nước biển #073B5C/#0A4D73/
 * #0A5C8C/#1283C3 + trắng sạch, nghiêm túc HIS; trạng thái luôn đọc
 * được thành chữ (huy hiệu “Đang xem”, viên trạng thái kết nối, chỉ
 * báo mở/đóng hướng dẫn), biểu tượng nét trang trí trong ô đăng nhập
 * theo mẫu cổng quản trị HIS/EMR. Chỉ trình bày — không đổi logic
 * đăng nhập/phiên, route, API, dữ liệu thật hay data-testid.
 */
const read = (p: string) => readFileSync(p, 'utf8');
const shell = read('src/components/Shell.tsx');
const home = read('src/app/page.tsx');
const loginForm = read('src/components/LoginForm.tsx');
const loginPage = read('src/app/login/page.tsx');
const coSo = read('src/app/co-so/page.tsx');
const scope = [shell, home, loginForm, loginPage, coSo].join('\n');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 19 S3b shell: huy hiệu Đang xem bằng chữ', () => {
  it('mục đang chọn nền #003087 chữ trắng + chữ Đang xem, aria-current giữ nguyên (mẫu 3)', () => {
    expect(shell).toContain('Đang xem');
    expect(shell).toContain("'bg-[#003087] font-semibold text-white'");
    expect(shell).toContain('shrink-0 text-xs font-bold uppercase tracking-wide');
    expect(shell).toContain("aria-current={active ? 'page' : undefined}");
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(7);
  });
});

describe('vòng 19 S3b trang chủ: viên trạng thái kết nối', () => {
  it('trạng thái từng nguồn chấm + chữ một xanh/đỏ lỗi mẫu 3, đạt AA', () => {
    expect(home).toContain("r.status === 'Kết nối được' ? 'text-[#003087]' : 'text-[#B91C1C]'"); // vòng 77 S2: hết chip hộp trong ô bảng
        expect(home).toContain("'Kết nối được'");
    expect(home).toContain('Chưa kết nối được — xem lỗi chi tiết');
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('B91C1C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
  it('không số 0 giả: nguồn lỗi vẫn ghi Chưa kết nối', () => {
    expect(home).toContain('Chưa kết nối');
    expect(home).toContain('data-testid="connection-status"');
  });
});

describe('vòng 19 S3b đăng nhập: biểu tượng ô nhập + huy hiệu cổng', () => {
  it('hai ô nhập có biểu tượng nét trang trí, đệm trái tránh chữ đè biểu tượng', () => {
    expect(loginForm.match(/pointer-events-none absolute left-3/g)).toHaveLength(2);
    expect(loginForm.match(/pl-11/g)).toHaveLength(2);
    expect(loginForm).toContain('Cổng quản trị nội bộ');
    expect(loginForm).toContain('pr-20');
    expect(loginForm).not.toMatch(/focus-visible:\s+focus-visible:/);
  });
  it('logic đăng nhập giữ nguyên: khóa gửi lặp, safe-next, hiện/ẩn mật khẩu', () => {
    expect(loginForm).toContain('submittingRef');
    expect(loginForm).toContain('resolveSafeNextPath');
    expect(loginForm).toContain("fetch('/api/auth/login'");
    expect(loginForm).toContain('aria-pressed={showPassword}');
  });
  it('trang đăng nhập: thẻ ghi chú có vạch nhấn ocean', () => {
    expect(loginPage).toContain('border-l-4');
    expect(loginPage).toContain('border-l-[#003087]');
  });
});

describe('vòng 19 S3b cơ sở: điều hướng nhanh + chỉ báo hướng dẫn', () => {
  it('hero có lối tới chi tiết/ứng dụng của cơ sở, vùng bấm 44px', () => {
    expect(coSo).toContain('aria-label="Trang cơ sở liên quan"');
    expect(coSo).toContain('href="/co-so/chi-tiet"');
    expect(coSo).toContain('href="/co-so/ung-dung"');
    expect(coSo).toContain('Chi tiết cơ sở');
    expect(coSo).toContain('Ứng dụng của cơ sở');
  });
  it('hướng dẫn tải lỗi có chỉ báo Mở/Đóng bằng chữ + mũi tên xoay', () => {
    expect(coSo).toContain('Mở hướng dẫn');
    expect(coSo).toContain('Đóng hướng dẫn');
    expect(coSo).toContain('group-open:rotate-180');
    expect(coSo).toContain('data-testid="co-so-load-guidance"');
  });
  it('logic dữ liệu cơ sở giữ nguyên', () => {
    expect(coSo).toContain("listAction: 'Organize_GetTreeGridJson'");
    expect(coSo).toContain("submitAction: 'Organize_SubmitForm'");
    expect(coSo).toContain('<TopOrgsClient />');
  });
});

describe('vòng 19 S3b palette + tiếng Việt có dấu', () => {
  it('0 teal/amber/slate/emerald trong phạm vi, 0 chữ Hán', () => {
    expect(scope).not.toMatch(/\b(teal|cyan|emerald|amber|slate|indigo|violet)-[0-9]/);
    expect(scope).not.toMatch(/[一-鿿]/);
  });
});

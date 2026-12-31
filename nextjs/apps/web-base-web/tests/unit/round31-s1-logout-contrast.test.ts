import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 31 slice S1 web-base-web — tương phản nút Đăng xuất ở
 * thanh bên máy tính (quan sát vòng 30: chữ rất nhạt trên nền
 * trắng). Quy trình sáu bước:
 * (1) Planning: truy nguyên nhân — nút dùng AppButton secondary
 * (bg-white + text-slate-800 của gói ui-web) nhưng nằm trong
 * aside, nên quy tắc nhuộm thanh bên trong globals.css
 * `aside .text-slate-800 { color: var(--his-sidebar-text) }`
 * (#eaf4fa, chữ sáng cho nền xanh biển đậm) thắng utility và
 * nhuộm chữ sáng lên nền nút trắng, tương phản chỉ khoảng
 * 1,1:1, dưới xa AA 4,5:1 của WCAG 1.4.3. Nút kề bên trong cùng
 * khung phiên (Đổi mật khẩu, Về trang chủ SSO) đều nền trắng
 * chữ xanh biển đậm/tiêu đề, semibold — mẫu senior tự duyệt để
 * nút Đăng xuất khớp hai nút đó, không sửa Shell.tsx.
 * (2) Review kế hoạch: chỉ globals.css (ngoại lệ hẹp cho nút
 * phiên nền trắng trong aside) + LogoutButton.tsx (chữ xanh
 * biển đậm, semibold tường minh) + test này + tài liệu vòng;
 * không đụng Shell.tsx, gói ui-web, logic đăng xuất.
 * (3) Development: ngoại lệ `aside .his-session-action
 * .text-slate-800` đặt sau quy tắc nhuộm chung, specificity cao
 * hơn nên thắng mà không nhuộm lại chữ điều hướng thanh bên.
 * (4) Testing: test này đỏ trước khi sửa, xanh sau; kèm khóa cũ
 * dot-r15-s5 + round28-s4 và tsc phạm vi app; không
 * build/login/POST.
 * (5) Review kết quả: đối chiếu tương phản tính theo công thức
 * WCAG từ token thật, chữ điều hướng thanh bên vẫn sáng.
 * (6) Publishing: parent merge/push, worker chỉ commit trên
 * nhánh dot-r31-baseweb-s1-logout-contrast.
 * Residual trung thực: chưa chụp màn hình live trong slice này;
 * web-checker live của vòng cần xác nhận nút Đăng xuất ở thanh
 * bên máy tính đọc rõ như nút Đổi mật khẩu kề bên.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const css = read('src/app/globals.css');
const logout = read('src/components/LogoutButton.tsx');

function tokenHex(name: string, seen = new Set<string>()): string {
  if (seen.has(name)) throw new Error(`Token vòng lặp ${name}`);
  seen.add(name);
  const matches = [
    ...css.matchAll(
      new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6}|var\\((--[\\w-]+)\\))`, 'g'),
    ),
  ];
  const match = matches.at(-1);
  if (!match) throw new Error(`Thiếu token ${name}`);
  return match[2] ? tokenHex(match[2], seen) : match[1].toLowerCase();
}

/** Tương phản WCAG 2.x giữa hai màu hex #rrggbb. */
function contrastRatio(fg: string, bg: string): number {
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map((i) => {
      const value = parseInt(hex.slice(i, i + 2), 16) / 255;
      return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const [light, dark] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

describe('vòng 31 S1 — tương phản nút Đăng xuất mẫu 3 (cập nhật vòng 38 S4)', () => {
  it('gốc lỗi còn được ghi nhận: chữ thanh bên trắng trên nút trắng dưới AA', () => {
    // Token chữ thanh bên nay trỏ về bề mặt trắng mẫu 3; nếu quy tắc
    // nhuộm aside chạm nút nền trắng thì chữ sẽ mất tương phản.
    expect(tokenHex('--his-sidebar-text')).toBe('#ffffff');
    expect(contrastRatio(tokenHex('--his-sidebar-text'), '#ffffff')).toBeLessThan(1.5);
    expect(css).toContain('aside .text-slate-800 {');
  });

  it('ngoại lệ hẹp trả chữ #003087 cho nút phiên nền trắng trong aside', () => {
    const exception = css.match(
      /aside \.his-session-action\.text-slate-800\s*\{\s*color:\s*#003087;?\s*\}/,
    );
    expect(exception).not.toBeNull();
    // Lớp mẫu 3 cuối tệp đặt sau quy tắc nhuộm chung để thứ tự nguồn
    // cũng ủng hộ, ngoài specificity cao hơn (thêm một class).
    expect(css.lastIndexOf('aside .his-session-action.text-slate-800')).toBeGreaterThan(
      css.indexOf('aside .text-slate-800 {'),
    );
  });

  it('chữ #003087 đạt AA trên nền nút trắng và nền hover xám nhạt', () => {
    const deep = tokenHex('--his-ocean-deep');
    expect(deep).toBe('#003087');
    expect(tokenHex('--his-ocean-tint')).toBe('#f0f4f5');
    expect(contrastRatio(deep, '#ffffff')).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(deep, tokenHex('--his-ocean-tint'))).toBeGreaterThanOrEqual(7);
  });

  it('nút Đăng xuất khai chữ đậm tường minh, khớp nút phiên kề bên', () => {
    expect(logout).toContain(
      // Vòng 54 S1: nút nay khai cả min-h-[44px] tường minh.
      'his-session-action min-h-[44px] min-w-[44px] font-semibold text-[#003087]',
    );
    expect(contrastRatio('#003087', '#ffffff')).toBeGreaterThanOrEqual(7);
    expect(logout).toContain("'Đăng xuất'");
    // Khóa cũ giữ nguyên: aria-disabled khi bận, lỗi có dấu,
    // không quay lại disabled gốc làm rơi tiêu điểm.
    expect(logout).toContain('aria-disabled={busy}');
    expect(logout).toContain('Đăng xuất thất bại, vui lòng thử lại');
    expect(logout).toContain("fetch('/api/auth/logout', { method: 'POST' })");
  });
});

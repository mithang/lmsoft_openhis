import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 79 slice S3 web-base-web — đóng residual vòng 77/78:
 * dòng chữ SSO trong LoginForm là vạch trái xanh cuối cùng
 * của src/components còn thiếu Highlight ở forced-colors vì
 * guard chuỗi lớp chính xác round74-s2/round76-s2 (và đếm
 * round77-s3) ghim nguyên className. Vòng này thêm lớp và
 * cập nhật đúng ba guard đó, không nới lỏng nội dung guard.
 *
 * Quy trình 6 bước: Planning (rà residual vòng 78, quét mọi
 * dòng border-l/focus-visible trong src/components — chỉ còn
 * dòng SSO LoginForm, Mau3Alert đã có Highlight ở dòng trên
 * của template) → Review (đối chiếu mẫu vòng 70–78, liệt kê
 * guard ghim chuỗi/đếm quanh LoginForm) → Development (test
 * đỏ trước, thêm lớp forced-colors cuối className, cập nhật
 * guard) → Testing (targeted vitest + guard liên quan + tsc)
 * → Review (quét lại border-l toàn components, diff chỉ
 * LoginForm + test, không chạm Shell/globals/src/app) →
 * Publishing (1 commit trên branch slice, không merge/push —
 * parent quyết).
 *
 * Lỗi thật: ở forced-colors (Windows High Contrast), vạch
 * trái #003087 của dòng "Hoặc đăng nhập ở cổng đăng nhập
 * chung" bị cưỡng bức về cùng màu viền thường nên mất dấu
 * phân cách khu vực SSO, trong khi eyebrow phía trên và
 * liên kết SSO ngay dưới đã có Highlight. Liên kết SSO cũng
 * mất nền/viền tác giả ở forced-colors và không có gạch chân
 * (preflight bỏ underline) nên chỉ còn chữ màu liên kết hệ
 * thống trong khung viền thường; thêm gạch chân riêng ở
 * forced-colors như tab vòng 58 để nhận diện liên kết không
 * chỉ dựa vào màu. Giao diện thường giữ nguyên tuyệt đối.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const login = read('src/components/LoginForm.tsx');

describe('vòng 79 S3 — dòng chữ SSO LoginForm có Highlight (đóng residual r77/78)', () => {
  it('cả 3 vạch trái xanh đều kèm Highlight, không còn miễn trừ', () => {
    expect(count(login, 'border-l-[#003087]')).toBe(3);
    expect(count(login, 'forced-colors:border-l-[Highlight]')).toBe(3);
    expect(login).toContain(
      '<p className="flex min-h-[44px] w-full min-w-0 max-w-none items-center border-l-4 border-l-[#003087] bg-white pl-3 text-left text-sm font-medium text-[#5A6B76] forced-colors:border-l-[Highlight]">',
    );
    expect(login).toContain('Hoặc đăng nhập ở cổng đăng nhập chung');
    for (const line of login.split('\n')) {
      if (line.includes('border-l-[#003087]')) {
        expect(line).toContain('forced-colors:border-l-[Highlight]');
      }
    }
  });

  it('liên kết SSO gạch chân ở forced-colors, tiêu điểm Highlight giữ nguyên', () => {
    expect(login).toContain('Mở trang đăng nhập chung');
    // Sàn đích chạm 44px cả hai chiều (guard round74-s3 từng đỏ
    // trên nền vì liên kết chỉ min-w-0): min-w-[44px] tường minh.
    expect(login).toContain('flex min-h-[48px] min-w-[44px] w-full');
    expect(login).toContain(
      'focus-visible:forced-colors:outline-[Highlight] focus-visible:ring-2 focus-visible:ring-[#003087] forced-colors:border-l-[Highlight] forced-colors:underline forced-colors:underline-offset-4',
    );
    expect(login).toContain('<span className="sr-only"> (mở trong thẻ mới)</span>');
    expect(login).toContain('target="_blank"');
    expect(login).toContain('rel="noreferrer"');
  });

  it('tiêu điểm/forced-colors còn lại của biểu mẫu không hồi quy', () => {
    // 6 điểm focus-visible (hộp lỗi, 2 ô nhập, Hiện/Ẩn, gửi, SSO).
    expect(count(login, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(6);
    // Vòng 90 S3 cập nhật pin: +2 chuỗi viền ô tài khoản/mật khẩu.
    expect(count(login, 'focus:forced-colors:!outline-[Highlight]')).toBe(3);
    expect(count(login, 'forced-colors:placeholder:text-[GrayText]')).toBe(2);
    expect(count(login, 'aria-disabled:forced-colors:text-[GrayText]')).toBe(1);
    expect(count(login, 'forced-colors:border-t-[Highlight]')).toBe(1);
    // Logic/semantics đăng nhập giữ nguyên.
    expect(count(login, 'aria-invalid={invalidField ===')).toBe(2);
    expect(login).toContain('aria-pressed={showPassword}');
  });
});

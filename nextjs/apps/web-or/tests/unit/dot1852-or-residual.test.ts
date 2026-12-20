import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveSafeNextPath } from '@/lib/safe-next';
import { resolveAdoptTarget } from '@/lib/sso-adopt';

/**
 * dot-1852 OR residual (stacked dot-1845 48c3a7d8d, base V2.2
 * 544f734ca; dot-1845 chưa có verify-report khi mở vòng, không
 * fix-forward bắt buộc được ghi nhận).
 * FE/BFF tĩnh, không backend:
 * - LoginForm push thẳng `?next=` nguyên văn sau đăng nhập — open-
 *   redirect `https://evil`/`//evil`/`/\evil`, bản sao sót luật
 *   resolveAdoptTarget phía sso-adopt (client không import được vì
 *   sso-adopt kéo ioredis). Luật chuyển sang lib/safe-next thuần,
 *   hai phía dùng chung; đích chứa ký tự điều khiển/khoảng trắng
 *   (`/\t/evil` trình duyệt bỏ tab thành `//evil`) cũng về `/`.
 * - LoginForm validate username đã trim (dot-321) nhưng gửi nguyên
 *   văn — tài khoản dán kèm khoảng trắng hỏng oan; trim tên đăng
 *   nhập, mật khẩu nguyên văn.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1852 — resolveSafeNextPath dùng chung LoginForm + sso-adopt', () => {
  it('path cùng origin giữ nguyên, đích ngoài/backslash/rỗng về /', () => {
    expect(resolveSafeNextPath('/')).toBe('/');
    expect(resolveSafeNextPath('/lich-mo')).toBe('/lich-mo');
    expect(resolveSafeNextPath('/phong-mo?x=1')).toBe('/phong-mo?x=1');
    expect(resolveSafeNextPath('https://evil.example/')).toBe('/');
    expect(resolveSafeNextPath('//evil.example/')).toBe('/');
    expect(resolveSafeNextPath('/\\evil.example')).toBe('/');
    expect(resolveSafeNextPath('')).toBe('/');
    expect(resolveSafeNextPath(null)).toBe('/');
    expect(resolveSafeNextPath(undefined)).toBe('/');
  });

  it('ký tự điều khiển/khoảng trắng trong đích về / (tab/LF bị trình duyệt bỏ)', () => {
    expect(resolveSafeNextPath('/\t/evil.example')).toBe('/');
    expect(resolveSafeNextPath('/\n/evil.example')).toBe('/');
    expect(resolveSafeNextPath('/\r/evil.example')).toBe('/');
    expect(resolveSafeNextPath(' /lich-mo')).toBe('/');
    expect(resolveSafeNextPath('/lich mo')).toBe('/');
  });

  it('resolveAdoptTarget là chính helper dùng chung', () => {
    expect(resolveAdoptTarget).toBe(resolveSafeNextPath);
  });

  it('LoginForm dùng helper + trim username, không push next nguyên văn', () => {
    const form = read('src/components/LoginForm.tsx');
    // dot-1923: initialNext (header nội bộ x-login-next đã giải ở
    // trang /login) thắng query client; vẫn qua resolveSafeNextPath.
    expect(form).toContain(
      "router.push(resolveSafeNextPath(initialNext ?? searchParams.get('next')))",
    );
    expect(form).not.toContain("router.push(searchParams.get('next')");
    expect(form).toContain('username: username.trim(), password');
    expect(form).not.toContain('password.trim()');
  });
});

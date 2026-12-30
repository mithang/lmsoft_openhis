import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 29 S1 web-base-web: Shell có lối vào tự nguyện trang đổi
 * mật khẩu vòng 28 (/doi-mat-khau) cho phiên thường đã đăng nhập.
 * Khóa: đúng href, hiện ở thẻ phiên máy tính + thanh trên cùng
 * điện thoại, chỉ khi có danh tính phiên và không ở chính trang
 * đổi mật khẩu, không thêm vào menu tĩnh/điều hướng nhanh, vùng
 * bấm 44px, vòng focus ocean, tiếng Việt có dấu.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const shell = read('src/components/Shell.tsx');
const changePage = read('src/app/doi-mat-khau/page.tsx');
const requireOperator = read('src/lib/require-operator.ts');

describe('vòng 29 S1 — liên kết đổi mật khẩu trong Shell', () => {
  it('trỏ đúng trang đổi mật khẩu vòng 28, nhãn tiếng Việt có dấu', () => {
    expect(shell).toContain("SHELL_CHANGE_PASSWORD_HREF = '/doi-mat-khau'");
    expect(shell).toContain('href={SHELL_CHANGE_PASSWORD_HREF}');
    expect(shell).toContain('Đổi mật khẩu của tài khoản đang đăng nhập');
    expect(shell).toContain('<span>Đổi mật khẩu</span>');
    expect(shell).not.toContain('Doi mat khau');
  });

  it('chỉ hiện khi phiên có danh tính và không ở chính trang đổi mật khẩu', () => {
    expect(shell).toContain(
      "return userCode.trim() !== '' && pathname !== SHELL_CHANGE_PASSWORD_HREF;",
    );
    expect(shell).toContain(
      'const showChangePassword = shellChangePasswordLinkVisible(userCode, pathname);',
    );
    expect(shell.match(/showChangePassword \?/g)).toHaveLength(1);
  });

  it('phiên hạn chế MustChangePassword không thấy Shell nên không trùng lối vào', () => {
    // Guard chuyển phiên hạn chế thẳng về trang đổi mật khẩu và
    // trang đó cô lập không dùng Shell — liên kết Shell chỉ phục
    // vụ phiên thường đổi mật khẩu tự nguyện.
    expect(requireOperator).toContain('redirect(MUST_CHANGE_PASSWORD_PATH)');
    expect(changePage).not.toContain("from '@/components/Shell'");
  });

  it('hiện một lần trên thanh trên mẫu 3, không còn biến thể sidebar', () => {
    expect(shell).toContain('{showChangePassword ? <ChangePasswordLink /> : null}');
    expect(shell).not.toContain('variant="sidebar"');
    expect(shell).not.toContain('his-sidebar');
  });

  it('không thêm vào menu tĩnh hay điều hướng nhanh dưới cùng', () => {
    const navBlock = shell.slice(shell.indexOf('const NAV'), shell.indexOf('const BOTTOM_NAV'));
    const bottomBlock = shell.slice(
      shell.indexOf('const BOTTOM_NAV'),
      shell.indexOf('export function Shell'),
    );
    expect(navBlock).not.toContain('/doi-mat-khau');
    expect(bottomBlock).not.toContain('/doi-mat-khau');
  });

  it('mẫu 3: vùng bấm 44px, focus nhìn rõ, biểu tượng trang trí', () => {
    const linkBlock = shell.slice(
      shell.indexOf('function ChangePasswordLink'),
      shell.indexOf('const NAV'),
    );
    expect(linkBlock.match(/min-h-\[44px\]/g)).toHaveLength(1);
    expect(linkBlock).toContain('focus-visible:ring-[#ffdd00]');
    expect(linkBlock).toContain('focus-visible:ring-offset-[#003087]');
    expect(linkBlock).toContain('bg-white');
    expect(linkBlock).toContain('text-[#003087]');
    expect(linkBlock).toContain('aria-hidden="true"');
    expect(linkBlock).toContain('prefetch={false}');
  });
});

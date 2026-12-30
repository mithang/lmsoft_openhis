import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  shellAccountPageCrumb,
  SHELL_CHANGE_PASSWORD_HREF,
} from '@/components/Shell';

/**
 * Vòng 43 S2 web-base-web: rà soát khung mẫu 3 (thanh trên xanh
 * biển đậm phẳng #003087, menu ngang trắng không thanh bên, nội
 * dung full màn hình, trắng nghiêm túc, điện thoại không tràn
 * ngang, nhãn tiếng Việt có dấu, trạng thái đang xem/tiêu điểm
 * rõ) và khóa defect đã sửa: trang đổi mật khẩu dùng Shell nhưng
 * không nằm trong menu tĩnh nên đường dẫn phân cấp thiếu mục
 * hiện tại, chân trang ghi sai "Đang xem: Trang chủ", và danh
 * mục điện thoại đóng không cho biết mục đang xem.
 */
const shellRaw = readFileSync(
  join(process.cwd(), 'src/components/Shell.tsx'),
  'utf8',
);
// Bỏ chú thích để chữ trong chú thích không bị tính là lớp thật.
const shell = shellRaw
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\/\/.*$/gm, '');

describe('vòng 43 S2 — khung Shell mẫu 3', () => {
  it('trang đổi mật khẩu có nhóm/mục đường dẫn riêng, route khác thì không', () => {
    expect(SHELL_CHANGE_PASSWORD_HREF).toBe('/doi-mat-khau');
    expect(shellAccountPageCrumb('/doi-mat-khau')).toEqual({
      group: 'Tài khoản',
      label: 'Đổi mật khẩu',
    });
    // Route trong menu tĩnh dùng chính mục menu, không qua lối này.
    expect(shellAccountPageCrumb('/')).toBeNull();
    expect(shellAccountPageCrumb('/tu-dien')).toBeNull();
    expect(shellAccountPageCrumb('/doi-mat-khau/')).toBeNull();
  });

  it('đường dẫn phân cấp và chân trang dùng mục hiện tại đã gộp, không gán route lạ thành Trang chủ', () => {
    expect(shell).toContain(
      'const crumb = current ?? shellAccountPageCrumb(pathname);',
    );
    expect(shell).toContain(
      "crumb?.label ?? (isHome ? 'Trang chủ' : 'Trang hiện tại')",
    );
    expect(shell).toContain('{!isHome && crumb ? (');
    expect(shell).toContain('aria-current="page" title={crumb.label}');
    expect(shell).toContain('{currentPageLabel}</strong>');
    expect(shell).toContain('{crumb ? <span> ({crumb.group})</span> : null}');
    // Cách ghi cũ khiến mọi route ngoài menu đều thành Trang chủ.
    expect(shell).not.toContain("current?.label ?? 'Trang chủ'");
  });

  it('danh mục điện thoại đóng vẫn hiện rõ mục đang xem, không tràn ngang', () => {
    expect(shell).toContain('Danh mục điều hướng');
    expect(shell).toContain('Đang xem: {currentPageLabel}');
    // Nhãn dài xuống dòng trong khung co giãn, phần đếm mục giữ
    // nguyên bên phải nên bề rộng điện thoại hẹp không tràn.
    expect(shell).toContain('<span className="min-w-0 flex-1">');
    expect(shell).toContain(
      'mt-0.5 block break-words text-xs font-semibold text-[#003087]',
    );
    expect(shell).toContain('his-nav-details px-2 lg:hidden');
    expect(shell).toContain('max-h-[70vh] overflow-y-auto overscroll-contain');
  });

  it('giữ nguyên mẫu 3: thanh trên xanh biển đậm phẳng, menu ngang, không thanh bên, nội dung full màn hình', () => {
    expect(shell).toContain('his-topbar w-full bg-[#003087] text-white');
    expect(shell).toContain('his-menubar sticky top-0 z-30 w-full bg-white');
    expect(shell).toContain(
      'his-main w-full min-w-0 flex-1 overflow-x-clip px-4 py-4 sm:px-6 sm:py-6',
    );
    expect(shell).not.toContain('<aside');
    expect(shell).not.toContain('his-sidebar');
    expect(shell).not.toContain('bg-gradient');
    expect(shell).not.toContain('mx-auto');
    expect(shell).toContain('<LogoutButton />');
  });

  it('trạng thái đang xem và vòng tiêu điểm vẫn rõ, nhãn tiếng Việt có dấu', () => {
    expect(shell).toContain("aria-current={active ? 'page' : undefined}");
    expect(shell).toContain('shadow-[inset_0_-4px_0_#003087]');
    expect(shell).toContain('focus-visible:ring-[#003087]');
    expect(shellRaw).toContain('Tài khoản');
    expect(shellRaw).toContain('Trang hiện tại');
    expect(shellRaw).toContain('Danh mục điều hướng');
    expect(shellRaw).not.toContain('Tai khoan');
    expect(shellRaw).not.toContain('Trang hien tai');
    expect(shellRaw).not.toContain('Danh muc dieu huong');
  });
});

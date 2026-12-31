import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 72 S2 web-base-web — giao diện mẫu 3 trong các trang
 * app (thanh trên xanh đậm #003087, menu ngang, không thanh
 * bên, trắng nghiêm túc, một xanh, nội dung hết chiều ngang,
 * không gradient/nhiều màu/bóng nặng/bo lớn, đỏ chỉ lỗi thật,
 * tiếng Việt đủ dấu). Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review: chỉ sửa UI trong src/app/** (không
 * components/globals.css/lib/docs). Lệch còn sót trên nền
 * 7a4b2caeb: (1) UserDetailClient còn 4 hộp trạng thái viền
 * đứt xám #768692 (vai trò lỗi/tải/rỗng + phiên) và ghi chú
 * nguồn dạng chip inline-flex co cụm; (2) hộp rỗng
 * DutyDoctors căn giữa justify-center/text-center, đệm py-6;
 * (3) ghi chú cuối trang đăng nhập căn giữa text-center;
 * (4) hộp cảnh báo/lỗi/thành công đổi mật khẩu, hộp rỗng liên
 * hệ dạng bào chế và hộp đếm người dùng chưa khai hết ngang/
 * căn trái tường minh — nơi dùng căn giữa sẽ kéo theo.
 *
 * Senior tự duyệt: mọi hộp trạng thái về trắng hết ngang, căn
 * trái, viền liền mỏng + vạch trái một xanh #003087, đỏ
 * #B91C1C chỉ hộp lỗi thật (chưa tải được vai trò, lỗi đổi
 * mật khẩu); bỏ viền đứt/căn giữa/chip co cụm. Giữ nguyên vai
 * trò, câu chữ, testid, đích chạm 44px, logic — chỉ trình
 * bày. Test cũ khóa style của đúng các tệp này đã cập nhật vì
 * chính thay đổi làm stale: dot-r29 (viền đứt vai trò/phiên),
 * dot-r25 + round60 (hộp rỗng DutyDoctors căn giữa). Residual:
 * chưa kiểm trực tiếp trên trình duyệt trong slice này,
 * web-checker xác nhận sau hợp nhất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const detail = strip(
  read('src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx'),
);
const duty = strip(read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx'));
const login = strip(read('src/app/login/page.tsx'));
const changePw = strip(read('src/app/doi-mat-khau/ChangePasswordClient.tsx'));
const formulation = strip(
  read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx'),
);
const users = strip(read('src/app/quan-tri/nguoi-dung/UsersClient.tsx'));

describe('vòng 72 S2 — hộp trạng thái trang app mẫu 3', () => {
  it('UserDetailClient hết viền đứt, trắng hết ngang căn trái, đỏ chỉ lỗi vai trò', () => {
    expect(detail).not.toContain('border-dashed');
    expect(detail).toContain(
      '<span role="alert" className="flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#B91C1C] bg-white px-4 py-3 text-left font-semibold text-[#B91C1C] shadow-none">Chưa tải được vai trò: {rolesError}</span>',
    );
    expect(
      detail.match(
        /role="status" className="flex min-h-\[44px\] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-\[#D0D7DE\] border-l-4 border-l-\[#003087\] bg-white px-4 py-3 text-left font-semibold text-\[#1F2A33\] shadow-none"/g,
      ),
    ).toHaveLength(2);
    expect(detail).toContain('Đang tải vai trò…');
    expect(detail).toContain(
      'Người dùng này chưa được gán vai trò nào trong tổ chức hiện tại.',
    );
    expect(detail).toContain(
      'className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-semibold leading-6 text-[#1F2A33] shadow-none" data-testid="nguoi-dung-sessions"',
    );
    // Ghi chú nguồn hết chip co cụm, hết ngang căn trái.
    expect(detail).toContain(
      '<p className="flex min-h-[44px] w-full min-w-0 max-w-none flex-wrap items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-semibold text-[#003087] shadow-none">',
    );
    expect(detail).toContain('Nguồn: hồ sơ người dùng từ hệ thống gốc.');
  });

  it('DutyDoctors hộp rỗng hết căn giữa, trắng hết ngang căn trái', () => {
    expect(duty).toContain(
      '<p role="status" className="mt-4 flex min-h-[44px] w-full min-w-0 max-w-none items-center justify-start rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none">',
    );
    expect(duty).toContain(
      '<span className="w-full min-w-0 max-w-none break-words text-left text-[#1f2a33] [overflow-wrap:anywhere]">Chưa có bác sĩ ngoại trú nào',
    );
    expect(duty).toContain(
      'className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words text-left text-sm font-medium text-[#425466]"',
    );
    expect(duty).not.toContain('justify-center rounded-sm border');
    expect(duty).not.toContain('py-6 text-center');
  });

  it('ghi chú đăng nhập căn trái hết ngang, vạch một xanh', () => {
    expect(login).toContain(
      '<p className="mt-4 w-full min-w-0 max-w-none break-words rounded-sm border border-l-4 border-[#D0D7DE] border-l-[#003087] bg-white px-4 py-3 text-left text-sm leading-relaxed text-[#5A6B76] shadow-none">',
    );
    expect(login).toContain(
      'Chỉ tài khoản được cấp quyền mới vào được cổng quản trị dữ liệu cơ sở.',
    );
    expect(login).not.toContain('text-center');
  });

  it('đổi mật khẩu: cảnh báo/lỗi/thành công hết ngang căn trái, đỏ chỉ lỗi thật', () => {
    expect(changePw).toContain(
      'className="mt-3 w-full min-w-0 max-w-none break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-2.5 text-left text-sm font-medium text-[#003087] shadow-none"',
    );
    expect(changePw).toContain(
      'className="w-full min-w-0 max-w-none break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#B91C1C] bg-white px-3 py-2 text-left text-sm font-medium text-[#B91C1C] shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]" role="alert"',
    );
    expect(changePw).toContain(
      'className="w-full min-w-0 max-w-none break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-left text-sm font-medium text-[#003087] shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]" role="status"',
    );
  });

  it('liên hệ dạng bào chế + đếm người dùng hết ngang căn trái', () => {
    expect(
      formulation.match(
        /data-testid="lien-he-empty" role="status" ref=\{emptyRef\} tabIndex=\{-1\} className="w-full min-w-0 max-w-none break-words rounded-sm border border-\[#d0d7de\] border-l-4 border-l-\[#003087\] bg-white px-3 py-3 text-left text-sm font-medium text-\[#003087\] shadow-none/g,
      ),
    ).toHaveLength(2);
    expect(users).toContain(
      'className="w-full min-w-0 max-w-none break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-medium tabular-nums text-[#003087] shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]" data-testid="nguoi-dung-count"',
    );
  });

  it('cả cụm không gradient/đa sắc/nền xám hộp/viền đứt/bóng nặng/bo lớn', () => {
    for (const code of [detail, duty, login, changePw, formulation, users]) {
      expect(code).not.toMatch(/gradient/i);
      expect(code).not.toMatch(
        /(bg|text|border)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime)-\d/,
      );
      expect(code).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(code).not.toContain('mx-auto');
      expect(code).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(code).not.toMatch(/rounded-(md|lg|xl|2xl|3xl)\b/);
    }
    expect(detail).not.toContain('text-center');
    expect(duty).not.toContain('text-center');
    expect(changePw).not.toContain('text-center');
    expect(formulation).not.toContain('border-dashed');
    expect(users).not.toContain('border-dashed');
  });
});

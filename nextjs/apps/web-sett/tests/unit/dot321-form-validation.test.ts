import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const ALL = [
  'web-sso', 'web-sett', 'web-cis', 'web-pds', 'web-herp', 'web-emr',
  'web-mrms', 'web-or', 'web-mrqc', 'web-base-hosp', 'web-base-web',
];
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

describe('dot-321 kiểm tra biểu mẫu', () => {
  it('đăng nhập 11/11 cổng: noValidate + chặn trống tiếng Việt trước khi gửi', () => {
    for (const app of ALL) {
      const s = read(`${app}/src/components/LoginForm.tsx`);
      expect(s, app).toContain('<form noValidate onSubmit={onSubmit}');
      expect(s, app).toContain("setError('Vui lòng nhập tên đăng nhập')");
      expect(s, app).toContain("setError('Vui lòng nhập mật khẩu')");
      expect(s.indexOf('Vui lòng nhập tên đăng nhập'), app).toBeLessThan(s.indexOf("fetch('/api/auth/login'"));
    }
  });

  it('biểu mẫu riêng lẻ SSO/MRQC/cấu hình: noValidate + chặn trống/âm tiếng Việt, không đổi payload', () => {
    const cases: Array<[string, string[]]> = [
      ['web-sso/src/app/quan-tri/menu/MenuWriteClient.tsx', ['<form noValidate', 'Vui lòng nhập Tên menu', 'Vui lòng chọn Mục tiêu', 'Trường Thứ tự phải là số không âm', "ssoAdmin('SubmitMenuForm'"]],
      // dot-1988: ô Tổ chức readOnly/disabled — backend ghi đè OrganizeId
      // theo phiên (dot-1459), không chặn "Vui lòng nhập Tổ chức" (chặn =
      // tái tạo bug cũ). Khóa đúng hành vi: placeholder phiên + readOnly.
      ['web-sso/src/app/quan-tri/vai-tro/RoleClient.tsx', ['<form noValidate', 'Vui lòng nhập Tên vai trò', 'disabled readOnly value={form.organizeId}', 'placeholder="Tổ chức của phiên đăng nhập"', 'Trường Thứ tự phải là số không âm', "ssoAdmin<string>('SubmitRoleForm'"]],
      ['web-sso/src/app/quan-tri/ung-dung/AppsClient.tsx', ['<form noValidate', 'Vui lòng nhập Mã ứng dụng', 'Vui lòng nhập Tên ứng dụng', "ssoAdmin('AddApplication'"]],
      ['web-sso/src/app/workspace/WorkspaceClient.tsx', ['<form noValidate', 'Vui lòng nhập Tên menu ghim', 'Vui lòng nhập Đường dẫn', "ssoAdmin('SaveShortcutMenu'"]],
      ['web-mrqc/src/components/ChamDiemClient.tsx', ['phải là số nguyên từ 0 đến 20', "fetch('/api/qc/cham-diem'"]],
      ['web-mrqc/src/components/TinNhanClient.tsx', ['<form noValidate onSubmit={send}', 'Vui lòng chọn Người nhận', 'Vui lòng nhập Nội dung phản hồi', "fetch('/api/qc/tin-nhan/gui'"]],
      ['web-mrqc/src/components/SysConfigClient.tsx', ['noValidate', 'Vui lòng nhập Mã cấu hình', 'Vui lòng nhập Giá trị mới']],
      ['web-emr/src/components/SysConfigClient.tsx', ['noValidate', 'Vui lòng nhập Mã cấu hình', 'Vui lòng nhập Giá trị mới']],
      ['web-herp/src/components/HerpSystemViews.tsx', ['noValidate', 'Vui lòng nhập Mã cấu hình']],
    ];
    for (const [p, needles] of cases) {
      const s = read(p);
      for (const n of needles) expect(s, `${p} :: ${n}`).toContain(n);
    }
    // Chấm điểm: chặn phải nằm trước POST lưu điểm.
    const cham = read('web-mrqc/src/components/ChamDiemClient.tsx');
    expect(cham.indexOf('phải là số nguyên từ 0 đến 20')).toBeLessThan(cham.indexOf("method: 'POST'"));
  });
});

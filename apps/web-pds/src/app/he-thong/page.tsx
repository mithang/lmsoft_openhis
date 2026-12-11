import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /he-thong — Quản trị hệ thống.
 * Gốc .NET: Base ModuleController (9) / RoleController (5) / RoleAuthorizeController (1) / UserController (4 — RevisePassword ở UserController.cs:169, không có form đổi mật khẩu riêng) / StaffController (2) / OrganizeController (2) / SystemManagerController.Index (không có view tương ứng)

 */
export default async function SystemPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản trị hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Quản trị hệ thống: người dùng, vai trò, phân quyền, nhân viên và tổ chức. Không có form đổi mật khẩu riêng — đổi mật khẩu qua RevisePassword của quản trị.
      </p>

      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Chưa tải được dữ liệu"
        endpoint="POST api/sysuser/GetSysUserPage (cần JWT) + DB Base nội bộ — Module/Role/User (chỉ PDS Web 5237 đọc được)"
        unlock="Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016)."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Tên đăng nhập / họ tên' },
          { name: 'userCode', label: 'Mã người dùng (userCode)', placeholder: 'Mã tài khoản' },
        ]}
        submitLabel='Tìm người dùng'
        kind="BLOCKED-JWT"
        endpoint="POST api/sysuser/GetSysUserPage (cần JWT) + DB Base nội bộ — Module/Role/User (chỉ PDS Web 5237 đọc được)"
        unlock="Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016)."
      />

    </Shell>
  );
}

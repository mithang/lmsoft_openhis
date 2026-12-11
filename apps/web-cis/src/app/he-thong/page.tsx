import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /he-thong — Quản trị hệ thống.
 * Gốc .NET: SysUserController (6 action) + SysRoleController (6 action)
 */
export default async function HeThongPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản trị hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">Người dùng (SysUser) và vai trò (SysRole) của CIS. CIS không có form đổi mật khẩu (RevisePassword = 0 kết quả trong cây CIS) — không port form đổi mật khẩu.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Base nội bộ — SysUser / SysRole (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "yh", "label": "Tài khoản (yh)", "type": "text"}]}
        submitLabel="Tra cứu người dùng"
        kind="BLOCKED-NO-API"
        endpoint="DB Base nội bộ — SysUser / SysRole (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}

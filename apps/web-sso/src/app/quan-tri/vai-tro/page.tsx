import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/vai-tro — Vai trò hệ thống (SysManage/SysRole/Index + Form).
 * Danh sách + form vai trò, cây quyền (GetPermissionTree), gán người dùng vào
 * vai trò (submitRoleUser), xóa vai trò — tất cả qua domain service
 * ISysRoleDmnService / IUserRoleAuthDmnService của SSO Web .NET 5208, không
 * có endpoint API cho BFF nên BLOCKED-NO-API.
 */
export default async function SysRolePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vai trò hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách vai trò theo cơ sở, cây quyền (menu + nút) của từng vai trò, gán người dùng vào
        vai trò. Dữ liệu qua domain service của SSO Web .NET, chưa có đường API cho portal này.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được danh sách vai trò"
        endpoint="SysManage/SysRole/GetGridJson + GetRoleList (domain service SSO Web 5208)"
        unlock="Cần thêm endpoint cho vai trò (BaseAPI hoặc API riêng), hoặc giữ quản trị vai trò ở bản .NET."
      />
      <BlockedActionForm
        fields={[
          { name: 'roleName', label: 'Tên vai trò', placeholder: 'Tên vai trò' },
          { name: 'permissionIds', label: 'Quyền (permissionIds — danh sách Id menu/nút, cách nhau bằng dấu phẩy)', placeholder: 'id1,id2,...' },
        ]}
        submitLabel="Lưu vai trò"
        kind="BLOCKED-NO-API"
        endpoint="SysManage/SysRole/SubmitForm (domain service SSO Web 5208)"
        unlock="Cần thêm endpoint cho vai trò, hoặc giữ ở bản .NET."
        hint="Form vai trò gốc (SysRole/Form) có đúng các trường trên; nút lưu ở portal mới chỉ hiện trạng thái chặn, không ghi giả."
      />
    </Shell>
  );
}

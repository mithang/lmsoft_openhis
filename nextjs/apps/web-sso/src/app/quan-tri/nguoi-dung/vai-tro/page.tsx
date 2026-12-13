import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/nguoi-dung/vai-tro — Vai trò người dùng (SysManage/User/UserRoles).
 * Gán / đổi vai trò cho 1 người dùng (UpdateUserRole) qua domain service
 * IUserRoleAuthDmnService của SSO Web .NET 5208 → BLOCKED-NO-API.
 * (Lưu ý đối chiếu: bản SysUserBaseController trong Framework.Web cũng có
 * UpdateUserRole với cùng signature nhưng không có controller con nào dùng nó;
 * SSO UserController đã tự triển khai lại action này — xem ROUTE-INVENTORY.md.)
 */
export default async function UserRolesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vai trò người dùng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Gán vai trò cho người dùng theo cơ sở. Danh sách vai trò để chọn lấy qua SysRole
        (cũng đang chặn — xem trang Vai trò hệ thống).
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa cập nhật được vai trò người dùng"
        endpoint="SysManage/User/UpdateUserRole (domain service SSO Web 5208)"
        unlock="Cần thêm endpoint cập nhật vai trò người dùng, hoặc giữ ở bản .NET."
      />
      <BlockedActionForm
        fields={[
          { name: 'keyValue', label: 'Id người dùng (keyValue)', placeholder: 'Id người dùng' },
          { name: 'organizeId', label: 'Id cơ sở (organizeId)', placeholder: 'Id cơ sở' },
          { name: 'roleList', label: 'Danh sách vai trò (roleList — các Id vai trò, cách nhau bằng dấu phẩy)', placeholder: 'id1,id2,...' },
        ]}
        submitLabel="Cập nhật vai trò"
        kind="BLOCKED-NO-API"
        endpoint="SysManage/User/UpdateUserRole (domain service SSO Web 5208)"
        unlock="Cần thêm endpoint cập nhật vai trò người dùng, hoặc giữ ở bản .NET."
      />
    </Shell>
  );
}

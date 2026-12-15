import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { UserRolesClient } from './UserRolesClient';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/nguoi-dung/vai-tro — Vai trò người dùng (SysManage/User/UserRoles),
 * dot-142 đóng giống gốc: lưới GetPagintionGridJson, cây vai trò GetRoleList,
 * lưu UpdateUserRole qua BaseAPI api/ssoadmin.
 */
export default async function UserRolesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vai trò người dùng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Gán vai trò cho người dùng theo cơ sở — dữ liệu thật qua domain service gốc của SSO.
        Thay đổi hiệu lực khi người dùng đăng nhập lại.
      </p>
      <UserRolesClient />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { RoleClient } from './RoleClient';

export const dynamic = 'force-dynamic';

/**
 * Vai trò (Role) — dot-2414 (review16, P0): form wizard 2 bước như
 * Views/Role/Form.cshtml gốc (thông tin vai trò -> cây quyền chức
 * năng), submit luôn kèm permissionIds. Trước đây generic
 * BaseCrudClient không có cây quyền/không gửi permissionIds nên sửa
 * vai trò xóa toàn bộ SysRoleAuthorize, tạo mới không gán quyền.
 * Dữ liệu thật qua BFF /api/base ← BaseController HOSP.API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vai trò</h1>
      <RoleClient />
    </Shell>
  );
}

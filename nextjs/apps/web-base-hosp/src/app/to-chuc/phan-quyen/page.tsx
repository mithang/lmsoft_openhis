import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân quyền vai trò (RoleAuthorize) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân quyền vai trò</h1>
      <BaseCrudClient config={{ title: "Phân quyền vai trò", description: "Cây quyền hệ thống (menu + nút) theo vai trò (SysRoleAuthorize): menu hiệu lực + danh sách quyền đã gán của vai trò. Dữ liệu thật qua BaseController (RoleAuthorize) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'RoleAuthorize_GetPermissionTree', idField: 'Id', fields: [{ name: 'Name', label: 'Quyền' }, { name: 'Code', label: 'Mã quyền' }], hideKeyword: true, searchFields: [{ name: 'roleId', label: 'Id vai trò' }] }} />
    </Shell>
  );
}

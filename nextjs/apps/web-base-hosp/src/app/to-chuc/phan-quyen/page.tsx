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
      <BaseCrudClient config={{ title: "Phân quyền vai trò", description: "Cây quyền hệ thống (menu + nút) theo vai trò: menu hiệu lực + danh sách quyền đã gán của vai trò. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RoleAuthorize_GetPermissionTree', idField: 'id', fields: [{ name: 'text', label: 'Quyền' }, { name: 'value', label: 'Mã quyền' }, { name: 'checkstate', label: 'Trạng thái gán' }, { name: 'parentId', label: 'Mã cấp trên' }], hideKeyword: true, searchFields: [{ name: 'roleId', label: 'Mã vai trò' }] }} />
    </Shell>
  );
}

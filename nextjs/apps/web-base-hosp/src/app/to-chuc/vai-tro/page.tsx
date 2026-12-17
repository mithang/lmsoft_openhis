import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Vai trò (Role) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vai trò</h1>
      <BaseCrudClient config={{ title: "Vai trò", description: "Vai trò hệ thống (SysRole): vai trò + cây quyền (permissionTree) gán trong form; phân quyền chi tiết ở trang Phân quyền vai trò. Dữ liệu thật qua BaseController (Role) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'Role_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên vai trò' , required: true}, { name: 'Code', label: 'Mã vai trò' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'Description', label: 'Mô tả', type: 'textarea' }], formAction: 'Role_GetFormJson', submitAction: 'Role_SubmitForm', deleteAction: 'Role_DeleteForm', rowActions: [{ label: 'Gán người dùng', action: 'Role_SubmitRoleUser', params: { keyValue: 'Id' }, promptField: { name: 'userIds', label: 'Id người dùng (phân tách dấu phẩy)' } }] }} />
    </Shell>
  );
}

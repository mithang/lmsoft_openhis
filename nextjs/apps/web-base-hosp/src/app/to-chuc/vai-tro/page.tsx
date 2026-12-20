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
      <BaseCrudClient config={{ title: "Vai trò", keywordPlaceholder: 'Tên/Mã', description: "Vai trò hệ thống: vai trò + cây quyền gán trong biểu mẫu; phân quyền chi tiết ở trang Phân quyền vai trò. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'Role_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên vai trò' , required: true}, { name: 'Code', label: 'Mã vai trò' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'Description', label: 'Mô tả', type: 'textarea' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Role_GetFormJson', submitAction: 'Role_SubmitForm', deleteAction: 'Role_DeleteForm', rowActions: [{ label: 'Gán người dùng', action: 'Role_SubmitRoleUser', params: { roleId: 'Id' }, promptField: { name: 'userIds', label: 'Mã người dùng (phân tách dấu phẩy)' } }] }} />
    </Shell>
  );
}

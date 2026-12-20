import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Nút chức năng (ModuleButton) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nút chức năng</h1>
      <BaseCrudClient config={{ title: "Nút chức năng", hideKeyword: true, description: "Nút chức năng trong menu: nút gắn với từng menu, có nhân bản nút. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ModuleButton_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên nút' , required: true}, { name: 'Code', label: 'Mã nút' , required: true}, { name: 'UrlAddress', label: 'Địa chỉ URL' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'Description', label: 'Mô tả', type: 'textarea' }, { name: 'IsOpenToOrg', label: 'Mở cho cơ sở', hideInForm: true }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ModuleButton_GetFormJson', submitAction: 'ModuleButton_SubmitForm', deleteAction: 'ModuleButton_DeleteForm', toolbarActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'ModuleButton_AuthAllOrganize', promptField: { name: 'keyValue', label: 'Mã nút chức năng', required: true } }, { label: 'Thu quyền mọi cơ sở', action: 'ModuleButton_AuthCancelAllOrganize', promptField: { name: 'keyValue', label: 'Mã nút chức năng', required: true } }] }} />
    </Shell>
  );
}

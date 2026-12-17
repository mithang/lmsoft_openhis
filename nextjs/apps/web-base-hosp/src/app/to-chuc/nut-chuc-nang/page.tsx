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
      <BaseCrudClient config={{ title: "Nút chức năng", description: "Nút chức năng trong menu (SysModuleButton): nút gắn với từng menu, có nhân bản nút (CloneButton). Dữ liệu thật qua BaseController (ModuleButton) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'ModuleButton_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên nút' , required: true}, { name: 'Code', label: 'Mã nút' , required: true}, { name: 'UrlAddress', label: 'Địa chỉ URL' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'Description', label: 'Mô tả', type: 'textarea' }], formAction: 'ModuleButton_GetFormJson', submitAction: 'ModuleButton_SubmitForm', deleteAction: 'ModuleButton_DeleteForm', toolbarActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'ModuleButton_AuthAllOrganize', promptField: { name: 'keyValue', label: 'Id nút chức năng' } }, { label: 'Thu quyền mọi cơ sở', action: 'ModuleButton_AuthCancelAllOrganize', promptField: { name: 'keyValue', label: 'Id nút chức năng' } }] }} />
    </Shell>
  );
}

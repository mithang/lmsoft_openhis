import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** Chi tiết cơ sở (Organize) — dot-147 Base parity: trang thật qua BFF /api/base, thay stub cũ. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết cơ sở</h1>
      <BaseCrudClient config={{ title: "Chi tiết cơ sở", description: "Chi tiết cơ sở (Organize): dữ liệu thật qua BaseController trên HOSP.API — đọc/ghi đúng action gốc, gồm cấp/thu quyền cơ sở cho ứng dụng.", listAction: 'Organize_GetTreeGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên cơ sở' }, { name: 'ShortName', label: 'Tên ngắn' }, { name: 'Code', label: 'Mã cơ sở' }, { name: 'ParentId', label: 'Cơ sở cha (Id)' }, { name: 'CategoryCode', label: 'Loại cơ sở' }, { name: 'TelePhone', label: 'Điện thoại' }, { name: 'Email', label: 'Email' }, { name: 'Address', label: 'Địa chỉ' }, { name: 'px', label: 'Thứ tự' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'Organize_GetFormJson', submitAction: 'Organize_SubmitForm', deleteAction: 'Organize_DeleteForm' }} />
    </Shell>
  );
}

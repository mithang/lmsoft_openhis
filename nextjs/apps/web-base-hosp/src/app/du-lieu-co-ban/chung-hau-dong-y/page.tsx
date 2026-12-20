import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Chứng hậu Đông y (SysTCMSyndrome) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chứng hậu Đông y</h1>
      <BaseCrudClient config={{ title: "Chứng hậu Đông y", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Chứng hậu Đông y: danh mục chứng hậu dùng trong khám Đông y. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysTCMSyndrome_GetGridJson', idField: 'zhId', fields: [{ name: 'zhmc', label: 'Tên chứng hậu' , required: true}, { name: 'zhCode', label: 'Mã chứng hậu' , required: true}, { name: 'py', label: 'Mã đầu chữ' , required: true}, { name: 'wb', label: 'Mã ngũ bút' }, { name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysTCMSyndrome_GetFormJson', submitAction: 'SysTCMSyndrome_SubmitForm', editGateAllowEdit: true }} />
    </Shell>
  );
}

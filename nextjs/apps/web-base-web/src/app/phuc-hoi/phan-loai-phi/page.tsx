import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại phí phục hồi (RehabChargeClassification) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân loại phí phục hồi</h1>
      <BaseCrudClient config={{ title: "Phân loại phí phục hồi", description: "Phân loại phí phục hồi chức năng: mã + tên + mã vần. Dùng để nhóm các khoản thu phục hồi. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeClassification_GetRehabChargeClassificationList', idField: 'sfflId', keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', fields: [{ name: 'Code', label: 'Mã phân loại' , required: true}, { name: 'Name', label: 'Tên phân loại' , required: true}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'Name' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'RehabChargeClassification_GetFormJson', submitAction: 'RehabChargeClassification_SubmitForm', deleteAction: 'RehabChargeClassification_DeleteForm' }} />
    </Shell>
  );
}

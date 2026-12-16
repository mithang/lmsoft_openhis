import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Đối chiếu hạng mục (RehabChargeItemComparison) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đối chiếu hạng mục</h1>
      <BaseCrudClient config={{ title: "Đối chiếu hạng mục", description: "Đối chiếu hạng mục phục hồi (SysRehabChargeItemComparison): liên hệ hạng mục phục hồi với hạng mục hệ thống. Dữ liệu thật qua BaseController (RehabChargeItemComparison) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'RehabChargeItemComparison_GetRehabChargeItemComparisonList', idField: 'Id', fields: [{ name: 'kfsfxmName', label: 'Tên hạng mục phục hồi' , required: true}, { name: 'xtsfxmName', label: 'Tên hạng mục hệ thống' , required: true}, { name: 'kfsfxmCode', label: 'Mã phục hồi' , required: true}, { name: 'xtsfxmCode', label: 'Mã hệ thống' , required: true}, { name: 'zt', label: 'Trạng thái' }], formAction: 'RehabChargeItemComparison_GetFormJson', submitAction: 'RehabChargeItemComparison_SubmitForm', deleteAction: 'RehabChargeItemComparison_DeleteForm' }} />
    </Shell>
  );
}

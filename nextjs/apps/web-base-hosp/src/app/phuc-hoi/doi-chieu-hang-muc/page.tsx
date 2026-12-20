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
      <BaseCrudClient config={{ title: "Đối chiếu hạng mục", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Đối chiếu hạng mục phục hồi: liên hệ hạng mục phục hồi với hạng mục hệ thống. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeItemComparison_GetRehabChargeItemComparisonList', idField: 'sfxmdzId', fields: [{ name: 'kfsfxmName', label: 'Tên hạng mục phục hồi', hideInForm: true }, { name: 'xtsfxmName', label: 'Tên hạng mục hệ thống', hideInForm: true }, { name: 'kfsfxmCode', label: 'Mã phục hồi' , required: true}, { name: 'xtsfxmCode', label: 'Mã hệ thống' , required: true}, { name: 'xtsfxm_duration', label: 'Thời lượng', type: 'number', hideInForm: true }, { name: 'dj', label: 'Đơn giá', type: 'number', step: 'any', hideInForm: true }], formAction: 'RehabChargeItemComparison_GetFormJson', submitAction: 'RehabChargeItemComparison_SubmitForm', deleteAction: 'RehabChargeItemComparison_DeleteForm' }} />
    </Shell>
  );
}

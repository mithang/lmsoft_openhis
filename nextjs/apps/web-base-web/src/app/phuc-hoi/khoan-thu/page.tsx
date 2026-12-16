import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Khoản thu phục hồi (RehabChargeItem) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Khoản thu phục hồi</h1>
      <BaseCrudClient config={{ title: "Khoản thu phục hồi", description: "Khoản thu phục hồi chức năng (RehabChargeItem): mã + tên + mã vần + phân loại phí gắn kèm (sfflCode). Dữ liệu thật qua BaseController (RehabChargeItem) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'RehabChargeItem_GetRehabChargeItemList', idField: 'Id', fields: [{ name: 'Code', label: 'Mã khoản thu' , required: true}, { name: 'Name', label: 'Tên khoản thu' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'sfflCode', label: 'Mã phân loại phí' , required: true}, { name: 'zt', label: 'Trạng thái' }], formAction: 'RehabChargeItem_GetFormJson', submitAction: 'RehabChargeItem_SubmitForm', deleteAction: 'RehabChargeItem_DeleteForm' }} />
    </Shell>
  );
}

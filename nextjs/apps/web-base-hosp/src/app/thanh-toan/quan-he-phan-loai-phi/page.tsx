import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quan hệ loại phí (SysChargeCategoryTypeRelation) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quan hệ loại phí</h1>
      <BaseCrudClient config={{ title: "Quan hệ loại phí", description: "Quan hệ loại phí (SysChargeCategoryTypeRelation): liên hệ loại phí với phân loại. Dữ liệu thật qua BaseController (SysChargeCategoryTypeRelation) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysChargeCategoryTypeRelation_GetGridJson', idField: 'Id', fields: [{ name: 'Type', label: 'Loại' , required: true}, { name: 'dlCode', label: 'Mã phân loại' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysChargeCategoryTypeRelation_GetFormJson', submitAction: 'SysChargeCategoryTypeRelation_SubmitForm' }} />
    </Shell>
  );
}

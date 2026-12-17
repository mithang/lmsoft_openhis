import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại thuốc (SysMedicineClassification) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân loại thuốc</h1>
      <BaseCrudClient config={{ title: "Phân loại thuốc", description: "Phân loại thuốc (SysMedicineClassification): nhóm thuốc theo tác dụng/nhóm điều trị. Dữ liệu thật qua BaseController (SysMedicineClassification) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysMedicineClassification_GetGridJson', idField: 'Id', fields: [{ name: 'ypflCode', label: 'Mã phân loại' , required: true}, { name: 'ypflmc', label: 'Tên phân loại' , required: true}, { name: 'bz', label: 'Ghi chú' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'py', label: 'Mã vần' , required: true}, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicineClassification_GetFormJson', submitAction: 'SysMedicineClassification_SubmitForm' }} />
    </Shell>
  );
}

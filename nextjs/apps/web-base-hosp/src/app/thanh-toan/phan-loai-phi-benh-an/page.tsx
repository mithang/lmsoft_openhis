import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại phí bệnh án (SysMedicalRecordChargeCategory) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân loại phí bệnh án</h1>
      <BaseCrudClient config={{ title: "Phân loại phí bệnh án", description: "Phân loại phí bệnh án (SysMedicalRecordChargeCategory): danh mục phân loại phí dùng cho bệnh án. Dữ liệu thật qua BaseController (SysMedicalRecordChargeCategory) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysMedicalRecordChargeCategory_GetGridJson', idField: 'Id', fields: [{ name: 'dlmc', label: 'Tên phân loại' , required: true}, { name: 'dlCode', label: 'Mã phân loại' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicalRecordChargeCategory_GetFormJson', submitAction: 'SysMedicalRecordChargeCategory_SubmitForm' }} />
    </Shell>
  );
}

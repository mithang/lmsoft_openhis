import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại BH nông nghiệp (SysAgriInsuranceChargeCategory) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân loại BH nông nghiệp</h1>
      <BaseCrudClient config={{ title: "Phân loại BH nông nghiệp", description: "Phân loại phí bảo hiểm nông nghiệp (SysAgriInsuranceChargeCategory): danh mục phân loại phí BH nông thôn. Dữ liệu thật qua BaseController (SysAgriInsuranceChargeCategory) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysAgriInsuranceChargeCategory_GetGridJson', idField: 'Id', fields: [{ name: 'dlmc', label: 'Tên phân loại' , required: true}, { name: 'dlCode', label: 'Mã phân loại' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysAgriInsuranceChargeCategory_GetFormJson', submitAction: 'SysAgriInsuranceChargeCategory_SubmitForm' }} />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Khoa dược (PharmacyDepartment) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Khoa dược</h1>
      <BaseCrudClient config={{ title: "Khoa dược", description: "Khoa dược (SysPharmacyDepartment): danh mục khoa dược + thuốc được mở cho khoa (OpenMedicine). Dữ liệu thật qua BaseController (PharmacyDepartment) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'PharmacyDepartment_GetGridJson', idField: 'Id', fields: [{ name: 'yfbmmc', label: 'Tên khoa dược' , required: true}, { name: 'yfbmCode', label: 'Mã khoa dược' , required: true}, { name: 'ksCode', label: 'Mã khoa' , required: true}, { name: 'ynwbz', label: 'Cờ nội trú/ngoại trú' }, { name: 'yjbmjb', label: 'Cấp bậc' , required: true}, { name: 'fybz', label: 'Cờ phát thuốc' }, { name: 'mzzybz', label: 'Cờ BHYT' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'zt', label: 'Trạng thái' }], formAction: 'PharmacyDepartment_GetFormJson', submitAction: 'PharmacyDepartment_SubmitForm' }} />
    </Shell>
  );
}

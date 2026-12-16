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
      <BaseCrudClient config={{ title: "Khoa dược", description: "Khoa dược (SysPharmacyDepartment): danh mục khoa dược + thuốc được mở cho khoa (OpenMedicine). Dữ liệu thật qua BaseController (PharmacyDepartment) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'PharmacyDepartment_GetGridJson', idField: 'Id', fields: [{ name: 'yfbmmc', label: 'Tên khoa dược' , required: true}, { name: 'yfbmCode', label: 'Mã khoa dược' , required: true}, { name: 'ksCode', label: 'Mã khoa' , required: true}, { name: 'ynwbz', label: 'Cờ trong/ngoài viện', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Trong viện' }, { value: '0', label: 'Ngoài viện' }] }, { name: 'yjbmjb', label: 'Cấp khoa dược', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Khoa dược cấp 1' }, { value: '2', label: 'Khoa dược cấp 2' }] }, { name: 'fybz', label: 'Cờ phát thuốc', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Cho phép phát thuốc' }, { value: '0', label: 'Không cho phép phát thuốc' }] }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Không phát thuốc' }, { value: '1', label: 'Thuốc ngoại trú' }, { value: '2', label: 'Thuốc nội trú' }, { value: '3', label: 'Dùng chung ngoại trú/nội trú' }] }, { name: 'py', label: 'Mã vần' , required: true}, { name: 'zt', label: 'Trạng thái' }], formAction: 'PharmacyDepartment_GetFormJson', submitAction: 'PharmacyDepartment_SubmitForm' }} />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phương thức nhập/xuất thuốc (SysMedicineStorageIOMode) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phương thức nhập/xuất thuốc</h1>
      <BaseCrudClient config={{ title: "Phương thức nhập/xuất thuốc", description: "Phương thức nhập/xuất thuốc (SysMedicineStorageIOMode): danh mục phương thức nhập/xuất kho dược. Dữ liệu thật qua BaseController (SysMedicineStorageIOMode) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysMedicineStorageIOMode_GetGridJson', idField: 'Id', fields: [{ name: 'crkfsmc', label: 'Tên phương thức' , required: true}, { name: 'crkfsCode', label: 'Mã phương thức' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }] }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicineStorageIOMode_GetFormJson', submitAction: 'SysMedicineStorageIOMode_SubmitForm', deleteAction: 'SysMedicineStorageIOMode_DeleteForm' }} />
    </Shell>
  );
}

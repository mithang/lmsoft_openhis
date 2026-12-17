import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Đơn vị thuốc (SysMedicineUnit) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn vị thuốc</h1>
      <BaseCrudClient config={{ title: "Đơn vị thuốc", description: "Đơn vị tính của thuốc (SysMedicineUnit): viên, gói, lọ... Mã + tên + thứ tự. Dữ liệu thật qua BaseController (SysMedicineUnit) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysMedicineUnit_GetGridJson', idField: 'Id', fields: [{ name: 'ypdwCode', label: 'Mã đơn vị' , required: true}, { name: 'ypdwmc', label: 'Tên đơn vị' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicineUnit_GetFormJson', submitAction: 'SysMedicineUnit_SubmitForm' }} />
    </Shell>
  );
}

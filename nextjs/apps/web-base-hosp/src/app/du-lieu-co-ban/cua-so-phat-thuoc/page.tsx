import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Cửa sổ phát thuốc (PharmacyWindow) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cửa sổ phát thuốc</h1>
      <BaseCrudClient config={{ title: "Cửa sổ phát thuốc", description: "Cửa sổ phát thuốc (SysPharmacyWindow): danh mục cửa sổ phát thuốc theo khoa dược. Dữ liệu thật qua BaseController (PharmacyWindow) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'PharmacyWindow_GetWindowsInformation', idField: 'Id', fields: [{ name: 'yfckmc', label: 'Tên cửa sổ' , required: true}, { name: 'yfckCode', label: 'Mã cửa sổ' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'PharmacyWindow_GetFormJson', submitAction: 'PharmacyWindow_SubmitForm' }} />
    </Shell>
  );
}

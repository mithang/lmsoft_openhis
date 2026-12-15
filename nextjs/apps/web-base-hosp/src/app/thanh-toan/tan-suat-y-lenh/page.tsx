import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Tần suất y lệnh (SysMedicalOrderFrequency) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tần suất y lệnh</h1>
      <BaseCrudClient config={{ title: "Tần suất y lệnh", description: "Tần suất y lệnh (SysMedicalOrderFrequency): danh mục tần suất thực hiện y lệnh (số lần, chu kỳ, thời gian). Dữ liệu thật qua BaseController (SysMedicalOrderFrequency) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysMedicalOrderFrequency_GetGridJson', idField: 'Id', fields: [{ name: 'yzpcmc', label: 'Tên tần suất' }, { name: 'yzpcmcsm', label: 'Mô tả' }, { name: 'yzpcCode', label: 'Mã tần suất' }, { name: 'zxcs', label: 'Số lần thực hiện' }, { name: 'zxzq', label: 'Chu kỳ' }, { name: 'zxzqdw', label: 'Đơn vị chu kỳ' }, { name: 'zbz', label: 'Ghi chú' }, { name: 'zxsj', label: 'Thời gian thực hiện' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicalOrderFrequency_GetFormJson', submitAction: 'SysMedicalOrderFrequency_SubmitForm', deleteAction: 'SysMedicalOrderFrequency_DeleteForm' }} />
    </Shell>
  );
}

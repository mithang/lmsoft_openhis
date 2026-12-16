import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Đơn vị sản phẩm (ProductUnit) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn vị sản phẩm</h1>
      <BaseCrudClient config={{ title: "Đơn vị sản phẩm", description: "Đơn vị sản phẩm (SysProductUnit): danh mục đơn vị tính của sản phẩm. Dữ liệu thật qua BaseController (ProductUnit) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'ProductUnit_GetUnitGridJson', idField: 'Id', fields: [{ name: 'name', label: 'Tên đơn vị' , required: true}, { name: 'remark', label: 'Ghi chú' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'ProductUnit_GetFormJson', submitAction: 'ProductUnit_SubmitForm', deleteAction: 'ProductUnit_DeleteForm' }} />
    </Shell>
  );
}

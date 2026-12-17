import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Danh mục phân loại phí (SysChargeClassification) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục phân loại phí</h1>
      <BaseCrudClient config={{ title: "Danh mục phân loại phí", description: "Danh mục phân loại phí (SysChargeClassification): bảng phân loại phí theo cơ sở. Dữ liệu thật qua BaseController (SysChargeClassification) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysChargeClassification_GetTreeGridJson', idField: 'Id', fields: [{ name: 'flCode', label: 'Mã phân loại' , required: true}, { name: 'flmc', label: 'Tên phân loại' , required: true}, { name: 'ParentId', label: 'Phân loại cha' }, { name: 'py', label: 'Mã vần' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysChargeClassification_GetFormJson', submitAction: 'SysChargeClassification_SubmitForm' }} />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Hạng mục phí phục hồi (RehabChargeItem) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hạng mục phí phục hồi</h1>
      <BaseCrudClient config={{ title: "Hạng mục phí phục hồi", description: "Hạng mục phí phục hồi (SysRehabChargeItem): danh mục hạng mục thu phí phục hồi + liên hệ phân loại phí hệ thống (sfflCode). Deferred K10-06: bảng xt_sffl thiếu (vendor DDL) — GetsfflBindSelect không có dữ liệu nguồn, không tự tạo bảng. Dữ liệu thật qua BaseController (RehabChargeItem) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'RehabChargeItem_GetRehabChargeItemList', idField: 'Id', fields: [{ name: 'Name', label: 'Tên hạng mục' , required: true}, { name: 'Code', label: 'Mã hạng mục' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'sfflCode', label: 'Mã phân loại phí' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'RehabChargeItem_GetFormJson', submitAction: 'RehabChargeItem_SubmitForm', deleteAction: 'RehabChargeItem_DeleteForm' }} />
    </Shell>
  );
}

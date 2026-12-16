import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại phí (cây) (ChargeCategory) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân loại phí (cây)</h1>
      <BaseCrudClient config={{ title: "Phân loại phí (cây)", description: "Phân loại phí dạng cây (SysChargeCategory): cây phân loại phí + mã in ấn/báo cáo/BHYT. Dữ liệu thật qua BaseController (ChargeCategory) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'ChargeCategory_GetTreeGridJson', idField: 'Id', fields: [{ name: 'dlmc', label: 'Tên phân loại' , required: true}, { name: 'dlCode', label: 'Mã phân loại' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'ParentId', label: 'Phân loại cha' }, { name: 'mzprintreportcode', label: 'Mã in ngoại trú' }, { name: 'mzprintbillcode', label: 'Mã hóa đơn' }, { name: 'reportdlcode', label: 'Mã báo cáo' }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'zt', label: 'Trạng thái' }], formAction: 'ChargeCategory_GetFormJson', submitAction: 'ChargeCategory_SubmitForm', rowActions: [{ label: 'Đổi trạng thái', action: 'ChargeCategory_UpdateZt', params: { keyValue: 'Id' }, promptField: { name: 'zt', label: 'Trạng thái mới (1/0)' } }] }} />
    </Shell>
  );
}

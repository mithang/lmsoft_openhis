import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại thuốc (SysMedicineClassification) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân loại thuốc</h1>
      <BaseCrudClient config={{ title: "Phân loại thuốc", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Phân loại thuốc: danh mục phân loại dược. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineClassification_GetGridJson', idField: 'ypflId', fields: [{ name: 'ypflmc', label: 'Tên phân loại' , required: true}, { name: 'ypflCode', label: 'Mã phân loại' , required: true}, { name: 'py', label: 'Mã đầu chữ' , required: true}, { name: 'bz', label: 'Ghi chú' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineClassification_GetFormJson', submitAction: 'SysMedicineClassification_SubmitForm' }} />
    </Shell>
  );
}

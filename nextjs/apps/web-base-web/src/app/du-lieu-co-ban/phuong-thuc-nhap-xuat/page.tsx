import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogHero } from '../PremiumCatalogHero';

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
      <PremiumCatalogHero eyebrow="Viet HIS — Dữ liệu cơ bản" title="Phương thức nhập/xuất thuốc" />
      <BaseCrudClient config={{ title: "Phương thức nhập/xuất thuốc", description: "Phương thức nhập/xuất kho thuốc: mã + tên + cờ nhập/xuất. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineStorageIOMode_GetGridJson', idField: 'crkfsId', fields: [{ name: 'crkfsCode', label: 'Mã phương thức' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'crkfsmc', label: 'Tên phương thức' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }], valueLabels: { '0': 'Nhập kho', '1': 'Xuất kho', '': 'Xuất kho' } }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineStorageIOMode_GetFormJson', submitAction: 'SysMedicineStorageIOMode_SubmitForm', deleteAction: 'SysMedicineStorageIOMode_DeleteForm' }} />
    </Shell>
  );
}

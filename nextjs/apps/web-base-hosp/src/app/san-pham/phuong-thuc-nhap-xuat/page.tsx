import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phương thức nhập/xuất (ProductCrkfs) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phương thức nhập/xuất</h1>
      <BaseCrudClient config={{ title: "Phương thức nhập/xuất", description: "Phương thức nhập/xuất sản phẩm (SysProductCrkfs): danh mục phương thức nhập/xuất kho sản phẩm. Dữ liệu thật qua BaseController (ProductCrkfs) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'ProductCrkfs_GetCrkfsGridJson', idField: 'Id', fields: [{ name: 'crkbz', label: 'Cờ nhập/xuất kho', type: 'select', defaultValue: '0', options: [{ value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }] }, { name: 'crkfsmc', label: 'Tên phương thức' , required: true}, { name: 'zt', label: 'Trạng thái' }], formAction: 'ProductCrkfs_GetFormJson', submitAction: 'ProductCrkfs_SubmitForm', deleteAction: 'ProductCrkfs_DeleteForm' }} />
    </Shell>
  );
}

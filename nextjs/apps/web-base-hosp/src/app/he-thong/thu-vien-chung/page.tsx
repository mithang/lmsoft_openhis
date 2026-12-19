import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Thư viện dùng chung (CommonLibrary) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thư viện dùng chung</h1>
      <BaseCrudClient config={{ title: "Thư viện dùng chung", description: "Thư viện dùng chung: thuốc/vật tư/hạng mục/tần suất dùng chung + đồng bộ dữ liệu. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'CommonLibrary_GetGridJson', idField: 'ypId', fields: [{ name: 'ypmc', label: 'Tên thuốc' }, { name: 'ypCode', label: 'Mã thuốc' }, { name: 'py', label: 'Mã vần' }, { name: 'ypgg', label: 'Quy cách' }, { name: 'ycmc', label: 'Nhà sản xuất' }, { name: 'sfdlMc', label: 'Nhóm phí' }, { name: 'ypflMc', label: 'Phân loại' }, { name: 'lsj', label: 'Giá bán' }, { name: 'zt', label: 'Trạng thái' }], note: "Đồng bộ từ thư viện chung là ghi hàng loạt; gọi BHYT ngoài nên không mở. Nút đồng bộ dưới đây gọi đúng thao tác gốc.", toolbarActions: [{ label: 'Đồng bộ thư viện chung', action: 'CommonLibrary_Sync', confirm: 'Đồng bộ dữ liệu thư viện chung vào hệ thống? Đây là ghi hàng loạt.' }] }} />
    </Shell>
  );
}

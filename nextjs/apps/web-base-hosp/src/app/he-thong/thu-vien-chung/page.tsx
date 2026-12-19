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
      <BaseCrudClient config={{ title: "Thư viện dùng chung", description: "Thuốc trong thư viện dùng chung + đồng bộ các thuốc đã chọn vào cơ sở hiện tại. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'CommonLibrary_GetGridJson', idField: 'ypId', fields: [{ name: 'ypmc', label: 'Tên thuốc' }, { name: 'ypCode', label: 'Mã thuốc' }, { name: 'py', label: 'Mã vần' }, { name: 'ypgg', label: 'Quy cách' }, { name: 'ycmc', label: 'Nhà sản xuất' }, { name: 'sfdlMc', label: 'Nhóm lớn' }, { name: 'ypflMc', label: 'Phân loại' }, { name: 'lsj', label: 'Giá bán' }, { name: 'zt', label: 'Trạng thái' }], note: "Tích chọn nhiều thuốc rồi bấm Đồng bộ: hệ thống gửi Type=yp kèm danh sách mã thuốc đã chọn (idList) vào cơ sở hiện tại, đúng nút Đồng bộ của tab Thuốc cơ bản gốc; thuốc đã đồng bộ sẽ bị từ chối. Đồng bộ toàn bộ danh mục BHYT (SyncYbyp) không mở — máy chủ chặn, cần quyết định riêng.", toolbarActions: [{ label: 'Đồng bộ thuốc đã chọn', action: 'CommonLibrary_Sync', params: { Type: '=yp' }, selectedIdsParam: 'idList', confirm: 'Đồng bộ các thuốc đã chọn từ thư viện chung vào cơ sở hiện tại?' }] }} />
    </Shell>
  );
}

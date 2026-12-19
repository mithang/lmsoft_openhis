import { Shell } from '@/components/Shell';
import { CommonLibraryTabs } from '@/components/CommonLibraryTabs';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Thư viện dùng chung (CommonLibrary) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-1477: đủ 5 tab gốc (Thuốc/Nhóm thu phí lớn/Vật tư/Hạng mục thu
 * phí/Tần suất y lệnh) qua CommonLibraryTabs; config tab Thuốc (yp)
 * giữ inline tại trang này, 4 tab còn lại trong component.
 * dot-1480: Thêm/Sửa bản ghi thư viện chung đúng form SysCommon*
 * orgId="*" gốc ở cả 5 tab (libraryScope + formAction/submitAction,
 * BFF cấp orgScope="*", backend ghi bảng Base/xt_yzpc "*"); Đồng bộ
 * vẫn ghi vào tổ chức session. Chi tiết ở CommonLibraryTabs.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thư viện dùng chung</h1>
      <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Năm tab dưới đây đọc thư viện chung và đồng bộ mục đã chọn vào cơ sở hiện tại, đúng trang gốc.
        Thêm mới/Sửa tại đây ghi thẳng vào thư viện chung dùng cho mọi cơ sở — cân nhắc trước khi lưu;
        quản trị danh mục riêng của cơ sở hiện tại dùng các trang danh mục tương ứng.
      </p>
      <CommonLibraryTabs medicineConfig={{ title: "Thư viện dùng chung", description: "Thuốc trong thư viện dùng chung + đồng bộ các thuốc đã chọn vào cơ sở hiện tại. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'CommonLibrary_GetGridJson', libraryScope: true, formAction: 'CommonLibrary_GetFormJson', submitAction: 'SysMedicine_SubmitForm', idField: 'ypId', fields: [{ name: 'ypmc', label: 'Tên thuốc', required: true }, { name: 'ypCode', label: 'Mã thuốc', required: true }, { name: 'py', label: 'Mã vần', required: true }, { name: 'ypgg', label: 'Quy cách', required: true }, { name: 'ycmc', label: 'Nhà sản xuất' }, { name: 'sfdlMc', label: 'Nhóm lớn' }, { name: 'ypflMc', label: 'Phân loại' }, { name: 'lsj', label: 'Giá bán', type: 'number', step: 'any', required: true }, { name: 'jzlx', label: 'Loại ghi sổ khu bệnh', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Làm tròn theo ngày' }, { value: '2', label: 'Làm tròn theo lần' }] }, { name: 'jybz', label: 'Cờ thuốc cơ bản', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc cơ bản quốc gia' }, { value: '2', label: 'Thuốc cơ bản bổ sung Quý An' }, { value: '3', label: 'Thuốc không cơ bản' }, { value: '4', label: 'Không thuộc các loại trên' }] }, { name: 'zt', label: 'Trạng thái' }, { name: 'dlCode', label: 'Nhóm lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', required: true, hideInTable: true }, { name: 'bzdw', label: 'Đơn vị đóng gói', required: true, hideInTable: true }, { name: 'jldw', label: 'Đơn vị liều', required: true, hideInTable: true }, { name: 'jl', label: 'Hệ số chuyển đổi liều', type: 'number', required: true, hideInTable: true }, { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }, { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }] }, { name: 'zycldw', label: 'Đơn vị nội trú', required: true, hideInTable: true }, { name: 'mzcldw', label: 'Đơn vị ngoại trú', required: true, hideInTable: true }, { name: 'jx', label: 'Mã dạng bào chế', hideInTable: true }, { name: 'zbbz', label: 'Hình thức đấu thầu', type: 'select', hideInTable: true, dictCode: 'MedicineTenderMethod' }, { name: 'yptssx', label: 'Thuộc tính thuốc', type: 'select', hideInTable: true, dictCode: 'XT_YP_TSSX' }, { name: 'tsypbz', label: 'Cờ thuốc đặc biệt', type: 'select', hideInTable: true, dictCode: 'tsypbz' }], note: "Tích chọn nhiều thuốc rồi bấm Đồng bộ: hệ thống gửi Type=yp kèm danh sách mã thuốc đã chọn (idList) vào cơ sở hiện tại, đúng nút Đồng bộ của tab Thuốc cơ bản gốc; thuốc đã đồng bộ sẽ bị từ chối. Thêm mới/Sửa ghi thẳng vào thư viện chung như form gốc. Đồng bộ toàn bộ danh mục BHYT (SyncYbyp) không mở — máy chủ chặn, cần quyết định riêng.", toolbarActions: [{ label: 'Đồng bộ thuốc đã chọn', action: 'CommonLibrary_Sync', params: { Type: '=yp' }, selectedIdsParam: 'idList', confirm: 'Đồng bộ các thuốc đã chọn từ thư viện chung vào cơ sở hiện tại?' }] }} />
    </Shell>
  );
}

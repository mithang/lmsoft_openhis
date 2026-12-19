import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /danh-muc-he-thong — dot-150 parity SysMedicineController. dot-1661: filter gốc SysMedicine/Index (zt Tất cả/0 Không hiệu lực/1 Hiệu lực mặc định Tất cả + phân loại thuốc ypflCode chọn từ GetListSelectJson, rỗng bỏ lọc) trước đây thiếu hẳn nên không lọc được thuốc đã tắt/theo phân loại dù API GridRequest + SQL GetPaginationList đọc cả hai (zt/ypflCode rỗng bỏ lọc); placeholder theo gốc/SQL keyword LIKE ypCode/ypmc/gjybdm/ybdm/py. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục thuốc hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">Mục thuốc hệ thống — dữ liệu thật từ API gốc, sửa thuốc đúng validation gốc. mục tra cứu nhanh vẫn ở trang mục thuốc.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/SysMedicine/GetGridJson', paged: true,
        columns: [
          { key: 'ypCode', header: 'Mã thuốc' },
          { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'ypgg', header: 'Quy cách' },
          { key: 'zxdw', header: 'Đơn vị nhỏ' },
          { key: 'lsj', header: 'Giá bán lẻ', align: 'right' },
          { key: 'zt', header: 'Trạng thái', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
        ],
        rowKey: 'ypId',
        formFields: [
          { name: 'ypCode', label: 'Mã thuốc', required: true },
          { name: 'ypmc', label: 'Tên thuốc', required: true },
          { name: 'py', label: 'Chữ đầu mã vần', required: true },
          { name: 'dlCode', label: 'Nhóm lớn', required: true },
          { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, options: [
            { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' },
            { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' },
          ] },
          { name: 'djdw', label: 'Đơn vị định giá', required: true },
          { name: 'bzdw', label: 'Đơn vị đóng gói', required: true },
          { name: 'zxdw', label: 'Đơn vị nhỏ nhất', required: true },
          { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, options: [
            { value: '1', label: 'Có' }, { value: '0', label: 'Không' },
          ] },
          { name: 'ypgg', label: 'Quy cách', required: true },
          { name: 'ycmc', label: 'Nhà sản xuất', required: true },
          { name: 'jxmc', label: 'Dạng bào chế', required: true },
          { name: 'jldw', label: 'Đơn vị liều', required: true },
          { name: 'jl', label: 'Liều lượng', type: 'number', required: true },
          { name: 'lsj', label: 'Giá bán lẻ', type: 'number', required: true },
          { name: 'zycldw', label: 'Đơn vị tháo lẻ nội trú', required: true },
          { name: 'mzcldw', label: 'Đơn vị tháo lẻ ngoại trú', required: true },
          { name: 'jzlx', label: 'Loại ghi sổ khu bệnh', type: 'select', required: true, options: [
            { value: '1', label: 'Làm tròn theo ngày' }, { value: '2', label: 'Làm tròn theo lần' },
          ] },
          { name: 'jybz', label: 'Cờ thuốc cơ bản', type: 'select', required: true, options: [
            { value: '1', label: 'Thuốc cơ bản quốc gia' }, { value: '2', label: 'Thuốc cơ bản bổ sung Quý An' },
            { value: '3', label: 'Thuốc không cơ bản' }, { value: '4', label: 'Không thuộc các loại trên' },
          ] },
          { name: 'zt', label: 'Trạng thái', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] },
        ],
        submitEndpoint: '/api/SysMedicine/submitForm', entityParam: 'model',
        formEndpoint: '/api/SysMedicine/GetFormJson', formKeyParam: 'keyValue',
        keyParam: 'keyValue', keyField: 'ypId',
        filters: [
          { name: 'zt', label: 'Trạng thái hiệu lực', options: [
            { value: '', label: 'Tất cả' }, { value: '0', label: 'Không hiệu lực' },
            { value: '1', label: 'Hiệu lực' },
          ] },
          { name: 'ypflCode', label: 'Phân loại thuốc',
            optionsEndpoint: '/api/SysMedicine/GetListSelectJson',
            idField: 'ypflCode', textField: 'ypflmc',
            emptyOptionLabel: 'Tất cả phân loại', emptyOptionsLabel: 'Chưa có phân loại thuốc' },
        ],
        searchPlaceholder: 'Tên/Mã/Chữ đầu pinyin',
        note: 'Sửa thuốc giữ nguyên ủy quyền kho hiện có trừ khi chọn lại kho ở bản gốc; biểu mẫu này không đổi ủy quyền kho.',
      }} />
    </Shell>
  );
}

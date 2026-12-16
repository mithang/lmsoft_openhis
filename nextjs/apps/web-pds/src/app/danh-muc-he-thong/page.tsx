import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /danh-muc-he-thong — dot-150 parity SysMedicineController. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục thuốc hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục thuốc hệ thống (xt_yp) — dữ liệu thật từ PDS.API (bọc SysMedicineController gốc), sửa thuốc đúng validation gốc. Danh mục tra cứu nhanh vẫn ở trang Danh mục thuốc.</p>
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
          { name: 'py', label: 'Chữ đầu pinyin', required: true },
          { name: 'dlCode', label: 'Nhóm lớn (dlCode)', required: true },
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
          { name: 'jxmc', label: 'Dạng bào chế (jxmc)', required: true },
          { name: 'jldw', label: 'Đơn vị liều (jldw)', required: true },
          { name: 'jl', label: 'Liều lượng (jl)', type: 'number', required: true },
          { name: 'lsj', label: 'Giá bán lẻ (lsj)', type: 'number', required: true },
          { name: 'zycldw', label: 'Đơn vị tháo lẻ nội trú (zycldw)', required: true },
          { name: 'mzcldw', label: 'Đơn vị tháo lẻ ngoại trú (mzcldw)', required: true },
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
        searchPlaceholder: 'Mã/tên thuốc',
        note: 'Sửa thuốc giữ nguyên ủy quyền kho hiện có trừ khi chọn lại kho ở bản gốc; form này không đổi ủy quyền kho.',
      }} />
    </Shell>
  );
}

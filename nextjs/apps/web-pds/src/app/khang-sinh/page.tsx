import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /khang-sinh — dot-150 parity AntibioticTypeController (7 action). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân loại kháng sinh</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục nhóm kháng sinh phục vụ quản lý sử dụng kháng sinh — dữ liệu thật từ PDS.API (bọc AntibioticTypeController gốc), thêm/sửa/xóa mềm đúng logic gốc.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/AntibioticType/SelectGridList',
        columns: [
          { key: 'typeName', header: 'Tên loại kháng sinh' },
          { key: 'typelevel', header: 'Cấp loại', align: 'center' },
          { key: 'qxjbmc', header: 'Cấp quyền' },
          { key: 'parentId', header: 'Mã cấp trên' },
          { key: 'zt', header: 'Trạng thái', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
        ],
        rowKey: 'Id',
        formFields: [
          { name: 'typeName', label: 'Tên loại kháng sinh', required: true },
          { name: 'typelevel', label: 'Cấp phân loại', type: 'select', required: true, options: [
            { value: '1', label: 'Phân loại cấp 1' }, { value: '2', label: 'Phân loại cấp 2' },
          ] },
          { name: 'qxjb', label: 'Cấp quyền', type: 'select', required: true, defaultValue: '0', options: [
            { value: '0', label: 'Thuốc dùng không hạn chế' },
            { value: '1', label: 'Thuốc dùng hạn chế' },
            { value: '2', label: 'Thuốc sử dụng đặc biệt' },
          ] },
          { name: 'qxjbmc', label: 'Tên cấp quyền' },
          { name: 'parentId', label: 'Mã cấp trên' },
        ],
        submitEndpoint: '/api/AntibioticType/submitForm',
        keyParam: 'Id', keyField: 'Id',
        deleteEndpoint: '/api/AntibioticType/DeleteData',
        deleteLabel: 'Xóa mềm loại kháng sinh này (zt=0)?',
        filters: [{ name: 'typelevel', label: 'Cấp loại', defaultValue: '1', options: [
          { value: '1', label: 'Cấp 1' }, { value: '2', label: 'Cấp 2' }, { value: '3', label: 'Cấp 3' },
        ] }],
        searchPlaceholder: 'Tên nhóm kháng sinh',
      }} />
    </Shell>
  );
}

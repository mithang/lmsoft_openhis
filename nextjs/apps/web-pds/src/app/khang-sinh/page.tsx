import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /khang-sinh — dot-150 parity AntibioticTypeController (7 action). dot-1680: bỏ option lọc 'Cấp 3' bịa — gốc AntibioticTypeQuery chỉ có 2 lưới typelevel=1/2, formatter/form chỉ cấp 1/2 (khác trả 'error'), SQL typelevel=@Level nên cấp 3 luôn rỗng gây hiểu nhầm có dữ liệu cấp 3. dot-1694: lưới cấp 2 gốc lọc theo parentId dòng cấp 1 đã chọn (onSelectRow -> SelectGridList?typelevel=2 + parentId=rowdata.Id), FE trước chỉ gửi typelevel nên SQL GetValidListByOrg parentId rỗng -> chỉ dòng cấp 2 không cha (gần như rỗng) — nay filter 'Cấp trên' options thật từ chính SelectGridList typelevel=1 (Id/typeName, API ListRequest đã có parentId), rỗng = cấp 1 gốc (SQL parentId IS NULL/''); form parentId cũng dropdown cấp 1 thay nhập mã tay (gốc hidden parentId truyền từ dòng cấp 1 đã chọn). dot-1711: header typeName 'Tên phân loại' đúng gốc AntibioticTypeQuery (trước 'Tên loại kháng sinh'). dot-1864: typelevel bỏ align 'center' (mặc định left) đúng colModel AntibioticTypeQuery align 'left' cả 2 lưới cấp 1/2; typeName/qxjbmc gốc left vốn không align giữ nguyên. dot-1927: label form typeName + filter typelevel + searchPlaceholder đúng gốc AntibioticTypeSettingForm/Query — 'Tên phân loại'/'Cấp phân loại' (trước form 'Tên loại kháng sinh', filter 'Cấp loại', placeholder 'Tên nhóm kháng sinh'; zt giữ nguyên chờ parent). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân loại kháng sinh</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục nhóm kháng sinh phục vụ quản lý sử dụng kháng sinh — dữ liệu thật từ API gốc, thêm/sửa/xóa mềm đúng quy tắc xử lý gốc.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/AntibioticType/SelectGridList',
        columns: [
          { key: 'typeName', header: 'Tên phân loại' },
          { key: 'typelevel', header: 'Cấp phân loại', labels: { '1': 'Phân loại cấp 1', '2': 'Phân loại cấp 2' } },
          { key: 'qxjbmc', header: 'Cấp quyền' },
          { key: 'zt', header: 'Trạng thái', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
        ],
        rowKey: 'Id',
        formFields: [
          { name: 'typeName', label: 'Tên phân loại', required: true },
          { name: 'typelevel', label: 'Cấp phân loại', type: 'select', required: true, options: [
            { value: '1', label: 'Phân loại cấp 1' }, { value: '2', label: 'Phân loại cấp 2' },
          ] },
          { name: 'qxjb', label: 'Cấp quyền', type: 'select', required: true, defaultValue: '0', options: [
            { value: '0', label: 'Thuốc dùng không hạn chế' },
            { value: '1', label: 'Thuốc dùng hạn chế' },
            { value: '2', label: 'Thuốc sử dụng đặc biệt' },
          ] },
          { name: 'qxjbmc', label: 'Tên cấp quyền' },
          { name: 'parentId', label: 'Cấp trên (cho cấp 2)', type: 'select', optionsEndpoint: '/api/AntibioticType/SelectGridList', optionsParams: { typelevel: '1' }, idField: 'Id', textField: 'typeName' },
        ],
        submitEndpoint: '/api/AntibioticType/submitForm',
        keyParam: 'Id', keyField: 'Id',
        deleteEndpoint: '/api/AntibioticType/DeleteData',
        deleteLabel: 'Xóa mềm loại kháng sinh này?',
        filters: [
          { name: 'typelevel', label: 'Cấp phân loại', defaultValue: '1', options: [
            { value: '1', label: 'Cấp 1' }, { value: '2', label: 'Cấp 2' },
          ] },
          { name: 'parentId', label: 'Cấp trên (cho cấp 2)', optionsEndpoint: '/api/AntibioticType/SelectGridList', optionsParams: { typelevel: '1' }, idField: 'Id', textField: 'typeName', emptyOptionLabel: 'Không chọn cấp trên', emptyOptionsLabel: 'Chưa có phân loại cấp 1' },
        ],
        note: 'Xem cấp 2: chọn Cấp 2 và cấp trên tương ứng như lưới phải bản gốc; xem cấp 1 để trống cấp trên.',
        searchPlaceholder: 'Tên phân loại',
      }} />
    </Shell>
  );
}

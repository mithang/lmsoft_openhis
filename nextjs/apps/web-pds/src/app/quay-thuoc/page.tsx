import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /quay-thuoc — dot-150 parity PharmacyWindowController (4 action). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quầy thuốc / Cửa sổ phát</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục cửa sổ phát thuốc — dữ liệu thật từ PDS.API (bọc PharmacyWindowController gốc), thêm/sửa đúng logic gốc.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyWindow/GetWindowsInformation', paged: true,
        columns: [
          { key: 'yfckCode', header: 'Mã cửa sổ' },
          { key: 'yfckmc', header: 'Tên cửa sổ' },
          { key: 'px', header: 'Thứ tự', align: 'right' },
          { key: 'zt', header: 'Trạng thái', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
        ],
        rowKey: 'yfckId',
        formFields: [
          { name: 'yfckCode', label: 'Mã cửa sổ', required: true },
          { name: 'yfckmc', label: 'Tên cửa sổ', required: true },
          { name: 'px', label: 'Thứ tự', type: 'number' },
          { name: 'zt', label: 'Trạng thái', type: 'select', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] },
        ],
        submitEndpoint: '/api/PharmacyWindow/submitForm',
        keyParam: 'keyValue', keyField: 'yfckId',
        searchPlaceholder: 'Mã/tên cửa sổ',
        note: 'Tạo mới cần tổ chức cơ sở y tế — backend kiểm tra như bản gốc; nếu bị từ chối, thông điệp gốc sẽ hiện ở trên.',
      }} />
    </Shell>
  );
}

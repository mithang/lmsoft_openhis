import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /phuong-thuc-xuat-nhap — dot-150 parity MedicineStorageIOModeController. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phương thức xuất / nhập</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục phương thức xuất nhập kho thuốc — dữ liệu thật từ PDS.API (bọc MedicineStorageIOModeController gốc; bản Web thiếu inject nên action gốc lỗi, bản API chạy thật).</p>
      <ParityPanel config={{
        listEndpoint: '/api/MedicineStorageIOMode/MedicineStorageIOModeList',
        columns: [
          { key: 'id', header: 'Mã phương thức' },
          { key: 'text', header: 'Tên phương thức' },
        ],
        rowKey: 'id',
        filters: [{ name: 'crkbz', label: 'Loại', options: [
          { value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' },
        ] }],
        searchPlaceholder: 'Mã/tên phương thức',
      }} />
    </Shell>
  );
}

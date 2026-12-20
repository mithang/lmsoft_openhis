import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /phuong-thuc-xuat-nhap — dot-150 parity MedicineStorageIOModeController. dot-1949: filter crkbz 'Cờ xuất/nhập kho' đúng label colModel SysMedicineStorageIOMode/Index:56 (formatter 0 Nhập kho/1 Xuất kho khớp options; trước 'Loại' cụt). dot-1955: searchPlaceholder 'Tên/Mã' đúng placeholder txt_keyword SysMedicineStorageIOMode/Index:28 + SQL keyword LIKE crkfsmc/crkfsCode (trước 'Mã/tên phương thức' ngược thứ tự Tên/Mã như quay-thuoc dot-1858). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phương thức xuất / nhập</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục phương thức xuất nhập kho thuốc — dữ liệu thật từ API gốc.</p>
      <ParityPanel config={{
        listEndpoint: '/api/MedicineStorageIOMode/MedicineStorageIOModeList',
        columns: [
          { key: 'id', header: 'Mã phương thức' },
          { key: 'text', header: 'Tên phương thức' },
        ],
        rowKey: 'id',
        filters: [{ name: 'crkbz', label: 'Cờ xuất/nhập kho', options: [
          { value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' },
        ] }],
        searchPlaceholder: 'Tên/Mã',
      }} />
    </Shell>
  );
}

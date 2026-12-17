import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /thuoc-qua-han — dot-150 parity DrugStockSearch.ExpiredDrugsQuery. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thuốc quá hạn / sắp hết hạn theo lô</h1>
      <p className="mt-1 text-sm text-slate-600">Tồn kho theo lô và hạn dùng thật từ API gốc. Chọn kho để xem thuốc quá hạn/sắp hết hạn.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStockSearch/ExpiredDrugsQuery', paged: true,
        listParams: { gpyf: 0 },
        columns: [
          { key: 'ypdm', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gg', header: 'Quy cách' }, { key: 'ph', header: 'Số lô' },
          { key: 'yxq', header: 'Hạn dùng' }, { key: 'kcslStr', header: 'Tồn', align: 'right' },
          { key: 'sccj', header: 'Nhà sản xuất' },
        ],
        rowKey: 'kcId', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000019', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        searchPlaceholder: 'Mã/tên thuốc',
        note: 'Sách gồm lô đã quá hạn và sắp hết hạn theo quy tắc xử lý gốc; sửa hạn dùng qua API đã bọc, chưa gắn biểu mẫu vòng này.',
      }} />
    </Shell>
  );
}

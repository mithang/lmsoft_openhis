import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /chung-tu-nhap-xuat — dot-150 parity DrugStockSearch + Bill. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chứng từ nhập / xuất</h1>
      <p className="mt-1 text-sm text-slate-600">Tồn kho theo lô phục vụ tra chứng từ và chi tiết chứng từ nhập/xuất thật từ PDS.API (bọc DrugStockSearch + OutOrInStorageBill gốc).</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStockSearch/DrugAndStockSearchByPage', paged: true,
        columns: [
          { key: 'ypdm', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gg', header: 'Quy cách' }, { key: 'ph', header: 'Số lô' },
          { key: 'yxq', header: 'Hạn dùng' }, { key: 'kcslStr', header: 'Tồn', align: 'right' },
          { key: 'djslStr', header: 'Đóng băng', align: 'right' },
        ],
        rowKey: 'ypdm', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000019', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        searchPlaceholder: 'Mã/tên thuốc',
        note: 'Duyệt chứng từ ở form dưới (dot-151, SubmitReceiptApproval gốc).',
      }} />

      <StockActionPanel config={{ title: 'Duyệt chứng từ nhập/xuất (SubmitReceiptApproval)', endpoint: '/api/PharmacyDrugStorage/SubmitReceiptApproval',
        confirmText: 'Duyệt chứng từ này và ghi tồn kho?',
        fields: [
          { name: 'crkId', label: 'Mã chứng từ (crkId)', required: true },
          { name: 'djlx', label: 'Loại chứng từ (djlx)', type: 'number', required: true },
          { name: 'shzt', label: 'Kết quả duyệt', type: 'select', required: true, options: [
            { value: '1', label: 'Đã đạt' }, { value: '2', label: 'Không đạt' }, { value: '3', label: 'Đã hủy' },
          ] },
        ] }} />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /don-hang — dot-150 parity ApplyBillController. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn hàng / Phiếu lĩnh</h1>
      <p className="mt-1 text-sm text-slate-600">Phiếu lĩnh thuốc thật từ PDS.API (bọc ApplyBillController gốc). Chọn kho xuất để xem phiếu lĩnh chờ xử lý.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/Bill/ApplyMainInfoSearch', paged: true,
        listParams: { ffzt: -1, startTime: '2020-01-01', endTime: '2030-01-01' },
        columns: [
          { key: 'Sldh', header: 'Số phiếu lĩnh' }, { key: 'slbmmc', header: 'Bộ phận lĩnh' },
          { key: 'ckbmmc', header: 'Bộ phận xuất' },
          { key: 'ffzt', header: 'Trạng thái phát', align: 'center', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát', '3': 'Đã trả' } },
          { key: 'CreateTime', header: 'Ngày tạo' }, { key: 'CreatorCode', header: 'Người tạo' },
        ],
        rowKey: 'sldId', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000019', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        emptyTitle: 'Chưa có phiếu lĩnh',
        note: 'Chi tiết phiếu qua endpoint ApplyDetailSearch và xuất kho qua ApplyOutStockDetailSearch đã bọc; nút xuất kho thật chưa gắn vòng này.',
      }} />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /chuyen-kho — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chuyển kho / điều chuyển thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Yêu cầu điều chuyển và tồn kho đích thật từ OutOrInStored gốc. Lưu ý: TransferController gốc đang bị loại khỏi bản dựng Web (D-TRANSFER, chờ vendor cấp enum/method) nên SubmitApply điều chuyển chưa bọc được — ghi rõ, không bịa.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/OutOrInStored/RequestInfo', paged: true,
        listParams: { startDate: '2020-01-01', endDate: '2030-01-01' },
        columns: [
          { key: 'sldh', header: 'Số đơn lĩnh/chuyển' }, { key: 'slbmmc', header: 'Bộ phận lĩnh' },
          { key: 'ckbmmc', header: 'Bộ phận xuất' }, { key: 'ffzt', header: 'Trạng thái', align: 'center' },
          { key: 'CreateTime', header: 'Ngày tạo' },
        ],
        rowKey: 'sldId', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000020', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        emptyTitle: 'Chưa có yêu cầu điều chuyển/lĩnh',
      }} />
      <StockActionPanel config={{ title: 'Tra tồn kho đích (DrugStockSearch)', endpoint: '/api/OutOrInStored/DrugStockSearch',
        fields: [
          { name: 'keyword', label: 'Từ khóa thuốc', required: true },
          { name: 'yfbmCode', label: 'Kho đích (yfbmCode)', required: true, defaultValue: '00000019' },
          { name: 'curYfbmCode', label: 'Kho hiện tại (curYfbmCode)', defaultValue: '00000020' },
        ] }} />
      <StockActionPanel config={{ title: 'Danh sách kho đích (GetYfbmList)', endpoint: '/api/OutOrInStored/GetYfbmList',
        fields: [ { name: 'keyword', label: 'Từ khóa kho' }, { name: 'yfbmCode', label: 'Kho hiện tại (loại trừ)', defaultValue: '00000020' } ] }} />
    </Shell>
  );
}

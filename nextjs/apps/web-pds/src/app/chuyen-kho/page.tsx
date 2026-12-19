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
      <p className="mt-1 text-sm text-slate-600">Yêu cầu điều chuyển và tồn kho đích thật từ dữ liệu gốc. Lưu ý: bản gốc đang bị loại khỏi bản dựng Web (D-TRANSFER, chờ vendor cấp enum/method) nên điều chuyển chưa bọc được — ghi rõ, không bịa.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/OutOrInStored/RequestInfo', paged: true,
        listParams: { startDate: '2020-01-01', endDate: '2030-01-01' },
        columns: [
          { key: 'Sldh', header: 'Số đơn lĩnh/chuyển' }, { key: 'yfbmmc', header: 'Bộ phận lĩnh' },
          { key: 'Ckbm', header: 'Mã bộ phận xuất' }, { key: 'ffzt', header: 'Trạng thái phát', align: 'center', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát hết', '3': 'Đã kết thúc' } },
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
      <StockActionPanel config={{ title: 'Tra tồn kho đích', endpoint: '/api/OutOrInStored/DrugStockSearch',
        fields: [
          { name: 'keyword', label: 'Từ khóa thuốc', required: true },
          { name: 'yfbmCode', label: 'Kho đích', required: true, defaultValue: '00000019' },
          { name: 'curYfbmCode', label: 'Hiện tại', defaultValue: '00000020' },
        ],
        resultColumns: [
          { key: 'ypdm', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gg', header: 'Quy cách' }, { key: 'dlmc', header: 'Đại loại' },
          { key: 'kykc', header: 'Khả dụng', align: 'right' }, { key: 'slStr', header: 'Tồn quy đổi' },
          { key: 'dw', header: 'Đơn vị' }, { key: 'sccj', header: 'Nhà sản xuất' },
          { key: 'pfj', header: 'Giá bán buôn', align: 'right' }, { key: 'lsj', header: 'Giá bán lẻ', align: 'right' },
        ],
        resultEmptyText: 'Không có thuốc khớp từ khóa ở kho đã chọn.' }} />
      <StockActionPanel config={{ title: 'Danh sách kho đích', endpoint: '/api/OutOrInStored/GetYfbmList',
        fields: [ { name: 'keyword', label: 'Từ khóa kho' }, { name: 'yfbmCode', label: 'Kho hiện tại (loại trừ)', defaultValue: '00000020' } ],
        resultColumns: [
          { key: 'yfbmCode', header: 'Mã kho / nhà thuốc' }, { key: 'yfbmmc', header: 'Tên kho / nhà thuốc' },
        ],
        resultEmptyText: 'Không có kho đích khớp từ khóa.' }} />
    </Shell>
  );
}

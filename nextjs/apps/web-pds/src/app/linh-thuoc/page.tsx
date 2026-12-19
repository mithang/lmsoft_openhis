import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /linh-thuoc — dot-150 parity PharmacyController. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Yêu cầu lĩnh thuốc nội bộ</h1>
      <p className="mt-1 text-sm text-slate-600">Đơn lĩnh nội bộ thật từ API gốc. Chọn bộ phận lĩnh để xem đơn đã gửi.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/Pharmacy/RequisitionGridJson', paged: true,
        listParams: { from: 'query' },
        columns: [
          { key: 'Sldh', header: 'Số đơn lĩnh' }, { key: 'slbmmc', header: 'Bộ phận lĩnh' },
          { key: 'ckbmmc', header: 'Bộ phận xuất' }, { key: 'ffzt', header: 'Trạng thái phát', align: 'center', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát hết', '3': 'Đã kết thúc' } },
          { key: 'CreateTime', header: 'Ngày tạo' },
        ],
        rowKey: 'sldId', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000019', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        emptyTitle: 'Chưa có đơn lĩnh',
        note: 'Tạo đơn lĩnh ở biểu mẫu dưới. Lưu ý gốc không có hủy đơn lĩnh.',
      }} />

      <StockActionPanel config={{ title: 'Tạo đơn lĩnh thuốc nội bộ', endpoint: '/api/Pharmacy/SubmitRequisition',
        confirmText: 'Gửi đơn lĩnh thuốc nội bộ này?',
        fields: [
          { name: 'sldh', label: 'Số đơn lĩnh', required: true },
          { name: 'fybmCode', label: 'Bộ phận xuất', required: true, defaultValue: '00000020' },
          { name: 'slbmCode', label: 'Bộ phận lĩnh', required: true, defaultValue: '00000019' },
          { name: 'slmxList', label: 'Chi tiết thuốc lĩnh', type: 'json', required: true, placeholder: '[{"ypCode":"...","slsl":1,"bbmzhyz":1}]' },
        ] }} />
    </Shell>
  );
}

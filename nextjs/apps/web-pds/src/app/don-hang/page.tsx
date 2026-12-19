import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /don-hang — dot-150 parity ApplyBillController. dot-1443: nút Kết thúc (Bill/Abandonzt, gốc ApplyOutStock ẩn nút khi ffzt Đã phát hết/Đã kết thúc, gửi sldId khóa chính của dòng). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn hàng / Phiếu lĩnh</h1>
      <p className="mt-1 text-sm text-slate-600">Phiếu lĩnh thuốc thật từ API gốc. Chọn kho xuất để xem phiếu lĩnh chờ xử lý.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/Bill/ApplyMainInfoSearch', paged: true,
        listParams: { ffzt: -1, djh: '', startTime: '2020-01-01', endTime: '2030-01-01' },
        columns: [
          { key: 'Sldh', header: 'Số phiếu lĩnh' }, { key: 'slbmmc', header: 'Bộ phận lĩnh' },
          { key: 'ckbmmc', header: 'Bộ phận xuất' },
          { key: 'ffzt', header: 'Trạng thái phát', align: 'center', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát hết', '3': 'Đã kết thúc' } },
          { key: 'CreateTime', header: 'Ngày tạo' }, { key: 'CreatorCode', header: 'Người tạo' },
        ],
        rowKey: 'sldId',
        deleteEndpoint: '/api/Bill/Abandonzt', keyParam: 'sldId', keyField: 'sldId',
        deleteButtonLabel: 'Kết thúc', deleteNotice: 'Đã kết thúc phiếu lĩnh.',
        deleteLabel: 'Bạn có chắc muốn chấm dứt không? Sau khi chấm dứt sẽ không thể tiếp tục phát thuốc!',
        deleteWhen: { field: 'ffzt', values: ['0', '1'] },
        filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000019', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        emptyTitle: 'Chưa có phiếu lĩnh',
        note: 'Tiết phiếu qua API và xuất kho qua bản gốc đã bọc; nút xuất kho thật chưa gắn vòng này.',
      }} />
    </Shell>
  );
}

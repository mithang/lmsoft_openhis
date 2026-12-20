import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { addMonthsClamped, formatLocalDate } from '@/lib/local-date';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /don-hang — dot-150 parity ApplyBillController. dot-1443: nút Kết thúc (Bill/Abandonzt, gốc ApplyOutStock ẩn nút khi ffzt Đã phát hết/Đã kết thúc, gửi sldId khóa chính của dòng). dot-1641: filter gốc ApplyOutStock (startTime = hôm nay-1 tháng, endTime = hôm nay+1 giờ, ffzt dropdown Tất cả/0..3 không chọn sẵn -> JS gửi -1) trước đây bị hardcode listParams ffzt=-1 + ngày 2020-2030, không lọc được trạng thái/kỳ — nay filter thật (API ApplyMainInfoSearch ffzt int, SQL CreateTime BETWEEN + ffzt=-1 bỏ lọc; endTime gửi cuối ngày thay +1 giờ để không cắt phiếu tạo hôm nay; ngày không clearable vì API DateTime không nullable, xóa trắng giữ mặc định như mua-thuoc dot-1622). dot-1702: header ffzt 'Trạng thái phát thuốc' đúng label gốc ApplyOutStock (trước 'Trạng thái phát'). dot-1694: header Sldh/slbmmc/CreateTime 'Số đơn lĩnh'/'Khoa lĩnh'/'Thời gian lĩnh' đúng label gốc ApplyOutStock, ckbmmc 'Khoa phát thuốc' như ApplyBill/Query (trước 'Số phiếu lĩnh'/'Bộ phận lĩnh'/'Bộ phận xuất'/'Ngày tạo'). dot-1869: ffzt bỏ align 'center' (mặc định left) đúng colModel ApplyOutStock align 'left'. */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1641: gốc ApplyOutStock startTime = DateTime.Now.AddMonths(-1)
  // 00:00, endTime = DateTime.Now.AddHours(1) (lịch local).
  // dot-1757: trừ 1 tháng kẹp cuối tháng như AddMonths(-1) gốc, không
  // dựng new Date(y, m - 1, d) kẻo tràn tháng (31/03 -> 03/03 thay
  // vì 28/02) cắt mất phiếu lĩnh cuối kỳ trước.
  const now = new Date();
  const startTime = formatLocalDate(addMonthsClamped(now, -1));
  const endTime = formatLocalDate(now);
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn hàng / Phiếu lĩnh</h1>
      <p className="mt-1 text-sm text-slate-600">Phiếu lĩnh thuốc thật từ API gốc. Chọn kho xuất để xem phiếu lĩnh chờ xử lý.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/Bill/ApplyMainInfoSearch', paged: true,
        columns: [
          { key: 'Sldh', header: 'Số đơn lĩnh' }, { key: 'slbmmc', header: 'Khoa lĩnh' },
          { key: 'ckbmmc', header: 'Khoa phát thuốc' },
          { key: 'ffzt', header: 'Trạng thái phát thuốc', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát hết', '3': 'Đã kết thúc' } },
          { key: 'CreateTime', header: 'Thời gian lĩnh' }, { key: 'CreatorCode', header: 'Người tạo' },
        ],
        rowKey: 'sldId',
        deleteEndpoint: '/api/Bill/Abandonzt', keyParam: 'sldId', keyField: 'sldId',
        deleteButtonLabel: 'Kết thúc', deleteNotice: 'Đã kết thúc phiếu lĩnh.',
        deleteLabel: 'Bạn có chắc muốn chấm dứt không? Sau khi chấm dứt sẽ không thể tiếp tục phát thuốc!',
        deleteWhen: { field: 'ffzt', values: ['0', '1'] },
        filters: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'startTime', label: 'Từ ngày', type: 'date', defaultValue: startTime },
          { name: 'endTime', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: endTime },
          { name: 'ffzt', label: 'Trạng thái phát thuốc', numeric: true, defaultValue: '-1', options: [
            { value: '-1', label: 'Tất cả' }, { value: '0', label: 'Chưa phát' },
            { value: '1', label: 'Đã phát một phần' }, { value: '2', label: 'Đã phát hết' },
            { value: '3', label: 'Đã kết thúc' },
          ] },
        ],
        searchPlaceholder: 'Số đơn lĩnh', searchParam: 'djh',
        emptyTitle: 'Chưa có phiếu lĩnh',
        note: 'Chi tiết phiếu qua API và xuất kho qua bản gốc đã bọc; nút xuất kho thật chưa gắn vòng này.',
      }} />
    </Shell>
  );
}

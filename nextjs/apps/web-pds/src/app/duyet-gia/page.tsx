import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { formatLocalDate } from '@/lib/local-date';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /duyet-gia — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-230/1558: gốc PriceAdjustmentRequest mặc định zxsj =
  // DateTime.Now.AddDays(1) (lịch local, minDate ngày mai). Không lấy
  // thời điểm +24h rồi format theo UTC: ở Asia/Saigon lúc
  // 00:00-06:59 ngày UTC của "ngày mai" vẫn là hôm nay local, zxsj
  // mặc định lùi thành hôm nay (đã qua 00:00) trái minDate gốc.
  const now = new Date();
  const tomorrow = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Điều chỉnh và duyệt giá thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Yêu cầu điều chỉnh giá, duyệt và lịch sử thật từ dữ liệu gốc.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStorage/SelectMedicineAdjustPriceApprovalInfoList', paged: true,
        columns: [
          { key: 'ypCode', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'pfj', header: 'Giá buôn mới', align: 'right' }, { key: 'lsj', header: 'Giá lẻ mới', align: 'right' },
          { key: 'shzt', header: 'Trạng thái duyệt', align: 'center' },
        ],
        rowKey: 'ypCode', searchPlaceholder: 'Mã/tên thuốc', searchParam: 'inputCode',
        emptyTitle: 'Chưa có yêu cầu điều chỉnh giá',
        note: 'Sách chờ duyệt giá (gốc).',
      }} />
      <StockActionPanel config={{ title: 'Gửi yêu cầu điều chỉnh giá', endpoint: '/api/DrugStorage/SubmitRequuest',
        confirmText: 'Gửi yêu cầu điều chỉnh giá thuốc này?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'ypCode', label: 'Mã thuốc', required: true },
          { name: 'pfj', label: 'Giá buôn mới', type: 'number', step: 'any', required: true }, { name: 'lsj', label: 'Giá lẻ mới', type: 'number', step: 'any', required: true },
          { name: 'ypfj', label: 'Giá buôn cũ', type: 'number', step: 'any', required: true }, { name: 'ylsj', label: 'Giá lẻ cũ', type: 'number', step: 'any', required: true },
          { name: 'tzwj', label: 'Văn bản điều chỉnh' }, { name: 'zxsj', label: 'Thời gian hiệu lực', type: 'date', required: true, defaultValue: tomorrow },
        ] }} />
      <StockActionPanel config={{ title: 'Duyệt điều chỉnh giá', endpoint: '/api/DrugStorage/MedicineAdjustPriceApproval',
        confirmText: 'Thực hiện duyệt/từ chối điều chỉnh giá?',
        note: 'Giữ loại thao tác 4 để thực thi duyệt như quy trình gốc.',
        fields: [
          { name: 'ypCodeStr', label: 'Mã thuốc', required: true },
          { name: 'operationType', label: 'Loại thao tác', type: 'number', required: true, defaultValue: '4' },
        ] }} />
      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStorage/SelectMedicineAdjustPriceHistoryInfoList', paged: true,
        listParams: { startTime: '2020-01-01', endTime: '2030-01-01' },
        columns: [
          { key: 'ypcode', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'pfj', header: 'Giá buôn', align: 'right' }, { key: 'lsj', header: 'Giá lẻ', align: 'right' },
          { key: 'tzsj', header: 'Ngày điều chỉnh' },
        ],
        rowKey: 'ypcode', searchPlaceholder: 'Mã/tên thuốc', searchParam: 'inputCode', emptyTitle: 'Chưa có lịch sử điều chỉnh giá',
      }} />
    </Shell>
  );
}

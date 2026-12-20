import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { formatLocalDate, hospitalDateOffset } from '@/lib/local-date';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /duyet-gia — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). dot-1641: panel lịch sử txtStartTime/txtEndTime gốc PriceAdjustmentHistory (mặc định hôm nay-31 00:00 .. hôm nay) trước đây bị hardcode listParams 2020-2030 — nay filter date thật (API startTime/endTime string, SQL zxsj>@startTime AND zxsj<@endTime, trống bỏ lọc nên clearable; endTime gửi cuối ngày để không cắt lịch sử hiệu lực hôm nay). dot-1711: header pfj 'Giá bán buôn mới' cả duyệt (PriceAdjustmentApproval) lẫn lịch sử, lịch sử lsj 'Giá lẻ mới' + tzsj 'Thời gian điều chỉnh' đúng gốc PriceAdjustmentHistory (trước 'Giá buôn (mới)'/'Giá lẻ'/'Ngày điều chỉnh' — pfj/lsj là giá MỚI, giá gốc là ypfj/ylsj). dot-1903: pfj/lsj cả duyệt+lịch sử bỏ align 'right' (mặc định left) đúng colModel PriceAdjustmentApproval/History align 'left'. dot-1882: shzt bỏ align 'center' (mặc định left) đúng colModel PriceAdjustmentApproval align 'left'; searchPlaceholder cả 2 panel 'Mã thuốc/Phiên âm/Tên' đúng placeholder gốc txtINPUTCODE 'Mã thuốc Pinyin Tên' + SQL inputCode LIKE ypCode/ypmc/spm/py (trước 'Mã/tên thuốc' thiếu Pinyin). dot-1927: label form gửi yêu cầu đúng formTitle PriceAdjustmentRequest (SubmitRequuest txtPFJ/txtLSJ/txtYPFJ/txtYLSJ/txtZXWJ/txtZXSJ) — pfj 'Giá bán buôn', lsj 'Giá bán lẻ', ypfj 'Giá bán buôn gốc', ylsj 'Giá lẻ gốc', tzwj 'Tệp thực hiện', zxsj 'Thời gian thực hiện' (trước diễn giải 'Giá buôn/lẻ mới/cũ'/'Văn bản điều chỉnh'/'Thời gian hiệu lực'; header lưới duyệt/lịch sử '…mới' giữ nguyên theo colModel). dot-1942: tzwj required đúng formTitle * PriceAdjustmentRequest:53 + CheckData txtZXWJ trống chặn :218-219 (trước FE optional dù gốc bắt buộc; ypfj/ylsj giữ required vì FE nhập tay + backend TryParseDecimal chặn trống, khác gốc readonly tự điền từ dòng chọn). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-230/1558: gốc PriceAdjustmentRequest mặc định zxsj =
  // DateTime.Now.AddDays(1) (lịch local, minDate ngày mai). Không lấy
  // thời điểm +24h rồi format theo UTC: ở Asia/Saigon lúc
  // 00:00-06:59 ngày UTC của "ngày mai" vẫn là hôm nay local, zxsj
  // mặc định lùi thành hôm nay (đã qua 00:00) trái minDate gốc.
  const now = new Date();
  const tomorrow = hospitalDateOffset(now, 1); // dot-2044: ngày mai lịch bệnh viện ICT (minDate gốc), getter local server UTC lùi thành hôm nay
  // dot-1641: gốc PriceAdjustmentHistory txtStartTime =
  // DateTime.Now.AddDays(-31) 00:00, txtEndTime = DateTime.Now.
  const historyStart = hospitalDateOffset(now, -31);
  const historyEnd = formatLocalDate(now);
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Điều chỉnh và duyệt giá thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Yêu cầu điều chỉnh giá, duyệt và lịch sử thật từ dữ liệu gốc.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStorage/SelectMedicineAdjustPriceApprovalInfoList', paged: true,
        columns: [
          { key: 'ypCode', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'pfj', header: 'Giá bán buôn mới' }, { key: 'lsj', header: 'Giá lẻ mới' },
          { key: 'shzt', header: 'Trạng thái duyệt' },
        ],
        rowKey: 'ypCode', searchPlaceholder: 'Mã thuốc/Phiên âm/Tên', searchParam: 'inputCode',
        emptyTitle: 'Chưa có yêu cầu điều chỉnh giá',
        note: 'Danh sách chờ duyệt giá (gốc).',
      }} />
      <StockActionPanel config={{ title: 'Gửi yêu cầu điều chỉnh giá', endpoint: '/api/DrugStorage/SubmitRequuest',
        confirmText: 'Gửi yêu cầu điều chỉnh giá thuốc này?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'ypCode', label: 'Mã thuốc', required: true },
          { name: 'pfj', label: 'Giá bán buôn', type: 'number', step: 'any', required: true }, { name: 'lsj', label: 'Giá bán lẻ', type: 'number', step: 'any', required: true },
          { name: 'ypfj', label: 'Giá bán buôn gốc', type: 'number', step: 'any', required: true }, { name: 'ylsj', label: 'Giá lẻ gốc', type: 'number', step: 'any', required: true },
          { name: 'tzwj', label: 'Tệp thực hiện', required: true }, { name: 'zxsj', label: 'Thời gian thực hiện', type: 'date', required: true, defaultValue: tomorrow },
        ] }} />
      <StockActionPanel config={{ title: 'Duyệt điều chỉnh giá', endpoint: '/api/DrugStorage/MedicineAdjustPriceApproval',
        confirmText: 'Thực hiện duyệt/từ chối điều chỉnh giá?',
        note: 'Giữ loại thao tác 4 để thực thi duyệt như quy trình gốc.',
        fields: [
          { name: 'ypCodeStr', label: 'Mã thuốc', required: true },
          { name: 'operationType', label: 'Loại thao tác', type: 'number', step: '1', required: true, defaultValue: '4' },
        ] }} />
      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStorage/SelectMedicineAdjustPriceHistoryInfoList', paged: true,
        filters: [
          { name: 'startTime', label: 'Từ ngày', type: 'date', defaultValue: historyStart, clearable: true },
          { name: 'endTime', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: historyEnd, clearable: true },
        ],
        columns: [
          { key: 'ypcode', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'pfj', header: 'Giá bán buôn mới' }, { key: 'lsj', header: 'Giá lẻ mới' },
          { key: 'tzsj', header: 'Thời gian điều chỉnh' },
        ],
        rowKey: 'ypcode', searchPlaceholder: 'Mã thuốc/Phiên âm/Tên', searchParam: 'inputCode', emptyTitle: 'Chưa có lịch sử điều chỉnh giá',
      }} />
    </Shell>
  );
}

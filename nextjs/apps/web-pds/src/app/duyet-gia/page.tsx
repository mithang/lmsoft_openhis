import { formatDateISO } from '@his-next/i18n';
import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /duyet-gia — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). */
export default async function Page() {
  const operator = await requireOperator();
  const tomorrow = formatDateISO(new Date(Date.now() + 86400000)); // dot-230: gốc mặc định ngày mai; dot-1242: ngày ICT, không phải UTC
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
        rowKey: 'ypCode', searchPlaceholder: 'Mã/tên thuốc',
        emptyTitle: 'Chưa có yêu cầu điều chỉnh giá',
        note: 'Sách chờ duyệt giá (gốc).',
      }} />
      <StockActionPanel config={{ title: 'Gửi yêu cầu điều chỉnh giá', endpoint: '/api/DrugStorage/SubmitRequuest',
        confirmText: 'Gửi yêu cầu điều chỉnh giá thuốc này?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'ypCode', label: 'Mã thuốc', required: true },
          { name: 'pfj', label: 'Giá buôn mới', type: 'number', step: 'any', required: true }, { name: 'lsj', label: 'Giá lẻ mới', type: 'number', step: 'any', required: true },
          { name: 'ypfj', label: 'Giá buôn cũ', type: 'number', step: 'any', required: true }, { name: 'ylsj', label: 'Giá lẻ cũ', type: 'number', step: 'any', required: true },
          { name: 'tzwj', label: 'Văn bản điều chỉnh' }, { name: 'zxsj', label: 'Thời gian hiệu lực', type: 'date', required: true, defaultValue: tomorrow },
        ] }} />
      <StockActionPanel config={{ title: 'Duyệt điều chỉnh giá', endpoint: '/api/DrugStorage/MedicineAdjustPriceApproval',
        confirmText: 'Thực hiện duyệt/từ chối điều chỉnh giá?',
        note: 'operationType theo bản gốc (4 = thực thi duyệt).',
        fields: [
          { name: 'ypCodeStr', label: 'Mã thuốc', required: true },
          { name: 'operationType', label: 'Loại thao tác', type: 'number', required: true, defaultValue: '4' },
        ] }} />
      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStorage/SelectMedicineAdjustPriceHistoryInfoList', paged: true,
        listParams: { startTime: '2020-01-01', endTime: '2030-01-01' },
        columns: [
          { key: 'ypCode', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'pfj', header: 'Giá buôn', align: 'right' }, { key: 'lsj', header: 'Giá lẻ', align: 'right' },
          { key: 'CreateTime', header: 'Ngày điều chỉnh' },
        ],
        rowKey: 'ypCode', emptyTitle: 'Chưa có lịch sử điều chỉnh giá',
      }} />
    </Shell>
  );
}

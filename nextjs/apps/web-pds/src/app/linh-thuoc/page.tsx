import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { formatLocalDate } from '@/lib/local-date';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /linh-thuoc — dot-150 parity PharmacyController. dot-1680: filter gốc RequisitionSearchIndex (txtStartDate = hôm nay 00:00, txtEndDate = hôm nay, ddlFfzt Tất cả/0..3 EnumSLDDeliveryStatus không chọn sẵn nên mặc định Tất cả) trước đây thiếu hẳn, chỉ có yfbmCode nên không lọc được ngày/trạng thái phát và hiện mọi kỳ — nay filter thật (API GridRequest startDate/endDate DateTime?/ffzt int?, SQL CreateTime >= @qsrj AND <= @jsrj + ffzt = @ffzt khi có giá trị; ffzt numeric rỗng gửi null bỏ lọc, '' vỡ bind int?; endDate endOfDay vì SQL <= cắt đơn lĩnh tạo hôm nay; dot-1687 ngày clearable emptyValue null như gốc WdatePicker xóa trắng bỏ lọc — API DateTime? nhận null, SQL HasValue mới lọc, '' vỡ bind nên panel gửi null). Nhãn cột ffzt=2 theo formatter lưới gốc 'Đã phát toàn bộ'; dropdown lọc theo Description enum 'Đã phát hết' như ToDescSelectList gốc. dot-1702: header ffzt 'Trạng thái phát thuốc' đúng label gốc RequisitionSearchIndex (trước 'Trạng thái phát'). dot-1694: header ckbmmc 'Khoa phát thuốc' + CreateTime 'Thời gian lĩnh' đúng label gốc RequisitionSearchIndex (trước 'Bộ phận xuất'/'Ngày tạo'). dot-1740: header slbmmc + form slbmCode 'Khoa lĩnh', form fybmCode 'Khoa phát thuốc' đúng gốc hiển thị (ApplyOutStock/Query slbmmc 'Khoa lĩnh', RequisitionForm formTitle 'Khoa phát thuốc:' cho txtfybm; 'Bộ phận lĩnh' gốc chỉ ở cột comment RequisitionSearchIndex, 'Bộ phận xuất' không có ở view gốc). dot-1869: ffzt bỏ align 'center' (mặc định left) đúng colModel RequisitionSearchIndex align 'left'. */
export default async function Page() {
  const operator = await requireOperator();
  const today = formatLocalDate(new Date());
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Yêu cầu lĩnh thuốc nội bộ</h1>
      <p className="mt-1 text-sm text-slate-600">Đơn lĩnh nội bộ thật từ API gốc. Chọn bộ phận lĩnh để xem đơn đã gửi.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/Pharmacy/RequisitionGridJson', paged: true,
        listParams: { from: 'query' },
        columns: [
          { key: 'Sldh', header: 'Số đơn lĩnh' }, { key: 'slbmmc', header: 'Khoa lĩnh' },
          { key: 'ckbmmc', header: 'Khoa phát thuốc' }, { key: 'ffzt', header: 'Trạng thái phát thuốc', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát toàn bộ', '3': 'Đã kết thúc' } },
          { key: 'CreateTime', header: 'Thời gian lĩnh' },
        ],
        rowKey: 'sldId', filters: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'startDate', label: 'Từ ngày', type: 'date', defaultValue: today, clearable: true, emptyValue: null },
          { name: 'endDate', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: today, clearable: true, emptyValue: null },
          { name: 'ffzt', label: 'Trạng thái cấp phát', numeric: true, defaultValue: '', options: [
            { value: '', label: 'Tất cả' }, { value: '0', label: 'Chưa phát' },
            { value: '1', label: 'Đã phát một phần' }, { value: '2', label: 'Đã phát hết' },
            { value: '3', label: 'Đã kết thúc' },
          ] },
        ],
        searchPlaceholder: 'Số đơn lĩnh', searchParam: 'sldh',
        emptyTitle: 'Chưa có đơn lĩnh',
        note: 'Tạo đơn lĩnh ở biểu mẫu dưới. Lưu ý gốc không có hủy đơn lĩnh.',
      }} />

      <StockActionPanel config={{ title: 'Tạo đơn lĩnh thuốc nội bộ', endpoint: '/api/Pharmacy/SubmitRequisition',
        confirmText: 'Gửi đơn lĩnh thuốc nội bộ này?',
        fields: [
          { name: 'sldh', label: 'Số đơn lĩnh', required: true },
          { name: 'fybmCode', label: 'Khoa phát thuốc', type: 'select', required: true, ...YFBM_OPTIONS },
          { name: 'slbmCode', label: 'Khoa lĩnh', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'slmxList', label: 'Chi tiết thuốc lĩnh', type: 'json', required: true, placeholder: '[{"ypCode":"...","slsl":1,"bbmzhyz":1}]' },
        ] }} />
    </Shell>
  );
}

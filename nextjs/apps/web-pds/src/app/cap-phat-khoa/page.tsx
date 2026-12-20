import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { formatLocalDate, hospitalDateOffset } from '@/lib/local-date';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /cap-phat-khoa — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). dot-1443: nút Kết thúc (DrugStorage/Abandonzt, gốc ApplyDelivery gửi id=sldId khóa chính, chỉ khi ffzt Chưa phát/Đã phát một phần; gốc không hỏi xác nhận, bản này hỏi trước khi ghi). dot-1622: filter gốc ApplyDelivery (sldh + slbm text + txtStartDate/txtEndDate + ffzt dropdown Tất cả/0..3) trước đây bị hardcode listParams 2020-2030/ffzt=-1, không đổi được — nay filter thật gửi đúng param RequestInfo (API GetMedicineRequestInfo LIKE sldh/slbm, ffzt=-1 bỏ lọc, ngày trống bỏ lọc; txtEndDate gửi cuối ngày vì SQL <= @endTime). Nhãn cột ffzt=2 theo formatter lưới ApplyDelivery 'Đã phát toàn bộ'; dropdown lọc theo Description enum 'Đã phát hết' như ToDescSelectList gốc. dot-1702: header lưới đúng label gốc ApplyDelivery (Slbm 'Khoa lĩnh' mã + yfbmmc 'Tên khoa dược' tên join theo Slbm trong GetMedicineRequestInfo, ffzt 'Trạng thái phát thuốc', CreateTime 'Thời gian lĩnh'; trước gán yfbmmc='Khoa lĩnh' thiếu cột Slbm, ffzt/CreateTime 'Trạng thái phát'/'Ngày tạo'). dot-1630: mặc định đúng gốc ApplyDelivery — txtStartDate = hôm nay-31, txtEndDate = hôm nay (xóa trắng bỏ lọc ngày), ffzt mặc định '0' Chưa phát (ToDescSelectList(selectedValue=None=0), optionLabel 'Tất cả' không được chọn sẵn) thay vì trống/-1. dot-1740: label field slbm panel xuất kho 'Khoa lĩnh' đúng formTitle/header gốc ApplyDelivery (trước 'Bộ phận lĩnh'; placeholder 'Vui lòng nhập bộ phận lĩnh thuốc' giữ nguyên vì gốc ApplyDelivery/ApplyOutStock đúng vậy). dot-1869: ffzt bỏ align 'center' (mặc định left) đúng colModel ApplyDelivery align 'left'. dot-1942: lybm 'Khoa lĩnh thuốc' + placeholder 'Vui lòng chọn khoa lĩnh thuốc' và fydh 'Số đơn phát thuốc' đúng formTitle HandOutMedicineToks:29/31/33 (trước 'Lĩnh'/'Số phiếu phát'); fymx 'Chi tiết phát thuốc' (trước 'Tiết xuất' vô nghĩa — fymx là dòng lưới thuốc ApplyOutStock:346 gửi SubmitApplyOutStock:357), slbm panel xuất placeholder đúng ApplyOutStock:70. dot-1949: XT_YP_LS_NBFYMXK 'Chi tiết phát thuốc' (trước 'Chi tiết phát' cụt; backend DrugStorageController chặn trống 'Thông tin thuốc phát không được để trống' + HandOutMedicine/DispensingMedicineToKs nhận danh sách dòng thuốc phát, đồng nhất fymx/fyls). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1630: gốc ApplyDelivery txtStartDate = DateTime.Now.AddDays(-31)
  // 00:00, txtEndDate = DateTime.Now (lịch local, xem local-date.ts).
  const now = new Date();
  const startDate = hospitalDateOffset(now, -31); // dot-2044: lịch bệnh viện ICT, getter local trên server UTC lùi 1 ngày 00:00-06:59 ICT
  const endDate = formatLocalDate(now);
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấp phát cho khoa</h1>
      <p className="mt-1 text-sm text-slate-600">Phát thuốc cho khoa theo yêu cầu lĩnh thật từ dữ liệu gốc + bản gốc.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStorage/RequestInfo', paged: true,
        filters: [
          { name: 'slbm', label: 'Khoa lĩnh (mã)', type: 'text', placeholder: 'Vui lòng nhập bộ phận lĩnh thuốc' },
          { name: 'txtStartDate', label: 'Từ ngày', type: 'date', defaultValue: startDate, clearable: true },
          { name: 'txtEndDate', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: endDate, clearable: true },
          { name: 'ffzt', label: 'Trạng thái phát thuốc', defaultValue: '0', options: [
            { value: '-1', label: 'Tất cả' }, { value: '0', label: 'Chưa phát' },
            { value: '1', label: 'Đã phát một phần' }, { value: '2', label: 'Đã phát hết' },
            { value: '3', label: 'Đã kết thúc' },
          ] },
        ],
        columns: [
          { key: 'Sldh', header: 'Số đơn lĩnh' }, { key: 'Slbm', header: 'Khoa lĩnh' },
          { key: 'yfbmmc', header: 'Tên khoa dược' },
          { key: 'Ckbm', header: 'Mã kho xuất' }, { key: 'ffzt', header: 'Trạng thái phát thuốc', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát toàn bộ', '3': 'Đã kết thúc' } },
          { key: 'CreateTime', header: 'Thời gian lĩnh' },
        ],
        rowKey: 'sldId',
        deleteEndpoint: '/api/DrugStorage/Abandonzt', keyParam: 'id', keyField: 'sldId',
        deleteButtonLabel: 'Kết thúc', deleteNotice: 'Đã kết thúc phiếu lĩnh.',
        deleteLabel: 'Bạn có chắc muốn chấm dứt không? Sau khi chấm dứt sẽ không thể tiếp tục phát thuốc!',
        deleteWhen: { field: 'ffzt', values: ['0', '1'] },
        searchPlaceholder: 'Số đơn lĩnh', searchParam: 'sldh',
        emptyTitle: 'Chưa có yêu cầu lĩnh của khoa',
      }} />
      <StockActionPanel config={{ title: 'Phát thuốc cho khoa', endpoint: '/api/DrugStorage/DispensingMedicineToKs',
        confirmText: 'Phát thuốc cho khoa và trừ tồn kho?',
        fields: [
          { name: 'lybm', label: 'Khoa lĩnh thuốc', required: true, placeholder: 'Vui lòng chọn khoa lĩnh thuốc' },
          { name: 'fydh', label: 'Số đơn phát thuốc', required: true }, { name: 'fyfs', label: 'Cách phát thuốc', type: 'select', required: true, options: [
            { value: '11', label: 'Xuất kho bình thường' }, { value: '5', label: 'Xuất kho trả hàng' },
            { value: '12', label: 'Xuất kho tặng' }, { value: '13', label: 'Xuất kho cứu trợ' },
          ] },
          { name: 'type', label: 'Loại phát', type: 'number', step: '1', defaultValue: '6' },
          { name: 'XT_YP_LS_NBFYMXK', label: 'Chi tiết phát thuốc', type: 'json', required: true, placeholder: '[{"ypCode":"...","slsl":1,"bbmzhyz":1}]' },
        ] }} />
      <StockActionPanel config={{ title: 'Cấp phát theo chứng từ', endpoint: '/api/OutOrInStored/SubmitDeliveryToDepartment',
        confirmText: 'Ghi cấp phát cho khoa theo chứng từ này?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'djInfoDTO', label: 'Thông tin chứng từ', type: 'json', required: true, placeholder: '{"djh":"...","djlx":2,"fyfs":"...","rkbm":"...","ckbm":"...","mx":[{"ypdm":"...","sl":1,"ph":"...","pc":"...","ckzhyz":1,"rkzhyz":1}]}' },
        ] }} />
      <StockActionPanel config={{ title: 'Xuất kho theo phiếu lĩnh', endpoint: '/api/Bill/SubmitApplyOutStock',
        confirmText: 'Xuất kho theo phiếu lĩnh đã chọn?',
        note: 'Giới hạn đã biết: dịch vụ gốc tự đọc kho hiện tại từ phiên; nếu lỗi kho/phiên, hệ thống hiện nguyên thông điệp.',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'slbm', label: 'Khoa lĩnh', placeholder: 'Vui lòng nhập bộ phận lĩnh thuốc' },
          { name: 'fymx', label: 'Chi tiết phát thuốc', type: 'json', required: true, placeholder: '[{"sldId":"...","ypCode":"...","sl":1}]' },
        ] }} />
    </Shell>
  );
}

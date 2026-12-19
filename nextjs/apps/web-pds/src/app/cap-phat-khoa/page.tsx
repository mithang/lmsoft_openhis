import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /cap-phat-khoa — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). dot-1443: nút Kết thúc (DrugStorage/Abandonzt, gốc ApplyDelivery gửi id=sldId khóa chính, chỉ khi ffzt Chưa phát/Đã phát một phần; gốc không hỏi xác nhận, bản này hỏi trước khi ghi). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấp phát cho khoa</h1>
      <p className="mt-1 text-sm text-slate-600">Phát thuốc cho khoa theo yêu cầu lĩnh thật từ dữ liệu gốc + bản gốc.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStorage/RequestInfo', paged: true,
        listParams: { txtStartDate: '2020-01-01', txtEndDate: '2030-01-01', ffzt: '-1' },
        columns: [
          { key: 'Sldh', header: 'Số đơn lĩnh' }, { key: 'yfbmmc', header: 'Khoa lĩnh' },
          { key: 'Ckbm', header: 'Mã kho xuất' }, { key: 'ffzt', header: 'Trạng thái phát', align: 'center', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát hết', '3': 'Đã kết thúc' } },
          { key: 'CreateTime', header: 'Ngày tạo' },
        ],
        rowKey: 'sldId',
        deleteEndpoint: '/api/DrugStorage/Abandonzt', keyParam: 'id', keyField: 'sldId',
        deleteButtonLabel: 'Kết thúc', deleteNotice: 'Đã kết thúc phiếu lĩnh.',
        deleteLabel: 'Bạn có chắc muốn chấm dứt không? Sau khi chấm dứt sẽ không thể tiếp tục phát thuốc!',
        deleteWhen: { field: 'ffzt', values: ['0', '1'] },
        emptyTitle: 'Chưa có yêu cầu lĩnh của khoa',
      }} />
      <StockActionPanel config={{ title: 'Phát thuốc cho khoa', endpoint: '/api/DrugStorage/DispensingMedicineToKs',
        confirmText: 'Phát thuốc cho khoa và trừ tồn kho?',
        fields: [
          { name: 'lybm', label: 'Lĩnh', required: true },
          { name: 'fydh', label: 'Số phiếu phát', required: true }, { name: 'fyfs', label: 'Cách phát thuốc', type: 'select', required: true, options: [
            { value: '11', label: 'Xuất kho bình thường' }, { value: '5', label: 'Xuất kho trả hàng' },
            { value: '12', label: 'Xuất kho tặng' }, { value: '13', label: 'Xuất kho cứu trợ' },
          ] },
          { name: 'type', label: 'Loại phát', type: 'number', defaultValue: '6' },
          { name: 'XT_YP_LS_NBFYMXK', label: 'Chi tiết phát', type: 'json', required: true, placeholder: '[{"ypCode":"...","slsl":1,"bbmzhyz":1}]' },
        ] }} />
      <StockActionPanel config={{ title: 'Cấp phát theo chứng từ', endpoint: '/api/OutOrInStored/SubmitDeliveryToDepartment',
        confirmText: 'Ghi cấp phát cho khoa theo chứng từ này?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'djInfoDTO', label: 'Thông tin chứng từ', type: 'json', required: true, placeholder: '{"djh":"...","djlx":2,"fyfs":"...","rkbm":"...","ckbm":"...","mx":[{"ypdm":"...","sl":1,"ph":"...","pc":"...","ckzhyz":1,"rkzhyz":1}]}' },
        ] }} />
      <StockActionPanel config={{ title: 'Xuất kho theo phiếu lĩnh', endpoint: '/api/Bill/SubmitApplyOutStock',
        confirmText: 'Xuất kho theo phiếu lĩnh đã chọn?',
        note: 'Giới hạn đã biết: dịch vụ gốc tự đọc kho hiện tại từ phiên; nếu lỗi kho/phiên, hệ thống hiện nguyên thông điệp.',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'slbm', label: 'Bộ phận lĩnh' },
          { name: 'fymx', label: 'Tiết xuất', type: 'json', required: true, placeholder: '[{"sldId":"...","ypCode":"...","sl":1}]' },
        ] }} />
    </Shell>
  );
}

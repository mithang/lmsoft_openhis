import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /cap-phat-khoa — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấp phát cho khoa</h1>
      <p className="mt-1 text-sm text-slate-600">Phát thuốc cho khoa theo yêu cầu lĩnh thật từ DrugStorage + DeliveryToDepartment gốc.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStorage/RequestInfo', paged: true,
        listParams: { txtStartDate: '2020-01-01', txtEndDate: '2030-01-01' },
        columns: [
          { key: 'sldh', header: 'Số đơn lĩnh' }, { key: 'slbmmc', header: 'Khoa lĩnh' },
          { key: 'ckbmmc', header: 'Kho xuất' }, { key: 'ffzt', header: 'Trạng thái phát', align: 'center' },
          { key: 'CreateTime', header: 'Ngày tạo' },
        ],
        rowKey: 'sldId', emptyTitle: 'Chưa có yêu cầu lĩnh của khoa',
      }} />
      <StockActionPanel config={{ title: 'Phát thuốc cho khoa (DispensingMedicineToKs)', endpoint: '/api/DrugStorage/DispensingMedicineToKs',
        confirmText: 'Phát thuốc cho khoa và trừ tồn kho?',
        fields: [
          { name: 'lybm', label: 'Khoa lĩnh (lybm)', required: true },
          { name: 'fydh', label: 'Số phiếu phát (fydh)', required: true }, { name: 'fyfs', label: 'Cách phát thuốc', type: 'select', required: true, options: [
            { value: '11', label: 'Xuất kho bình thường' }, { value: '5', label: 'Xuất kho trả hàng' },
            { value: '12', label: 'Xuất kho tặng' }, { value: '13', label: 'Xuất kho cứu trợ' },
          ] },
          { name: 'type', label: 'Loại phát (type)', type: 'number', defaultValue: '1' },
          { name: 'XT_YP_LS_NBFYMXK', label: 'Chi tiết phát (XT_YP_LS_NBFYMXK JSON mảng)', type: 'json', required: true, placeholder: '[{"ypCode":"...","slsl":1,"bbmzhyz":1}]' },
        ] }} />
      <StockActionPanel config={{ title: 'Cấp phát theo chứng từ (SubmitDeliveryToDepartment)', endpoint: '/api/OutOrInStored/SubmitDeliveryToDepartment',
        confirmText: 'Ghi cấp phát cho khoa theo DjInfoDTO?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại (yfbmCode)', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'djInfoDTO', label: 'Chứng từ (djInfoDTO JSON)', type: 'json', required: true, placeholder: '{"djh":"...","djlx":2,"fyfs":"...","rkbm":"...","ckbm":"...","mx":[{"ypdm":"...","sl":1,"ph":"...","pc":"...","ckzhyz":1,"rkzhyz":1}]}' },
        ] }} />
      <StockActionPanel config={{ title: 'Xuất kho theo phiếu lĩnh (SubmitApplyOutStock)', endpoint: '/api/Bill/SubmitApplyOutStock',
        confirmText: 'Xuất kho theo phiếu lĩnh đã chọn?',
        note: 'Giới hạn đã biết: service gốc tự đọc kho hiện tại từ phiên; nếu lỗi kho/phiên, backend hiện nguyên thông điệp.',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại (yfbmCode)', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'slbm', label: 'Bộ phận lĩnh (slbm)' },
          { name: 'fymx', label: 'Chi tiết xuất (fymx JSON mảng ApplyOutStockVEntity)', type: 'json', required: true, placeholder: '[{"sldId":"...","ypCode":"...","sl":1}]' },
        ] }} />
    </Shell>
  );
}

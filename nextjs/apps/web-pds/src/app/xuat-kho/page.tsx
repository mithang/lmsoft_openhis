import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /xuat-kho — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xuất kho trực tiếp</h1>
      <p className="mt-1 text-sm text-slate-600">Xuất kho thật qua SaveOutStorageInfo + DeliveryDirect gốc; danh sách thuốc chờ xuất trực tiếp theo kho nhận.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStorage/GetDirectDeliveryDrugsList', paged: true,
        columns: [
          { key: 'ypCode', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'kcsl', header: 'Tồn kho', align: 'right' }, { key: 'pc', header: 'Lô' },
        ],
        rowKey: 'ypCode', filters: [{ name: 'rkbm', label: 'Kho nhận', defaultValue: '00000019', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        emptyTitle: 'Chưa có thuốc chờ xuất trực tiếp',
      }} />
      <StockActionPanel config={{ title: 'Tạo phiếu xuất kho (SaveOutStorageInfo)', endpoint: '/api/DrugStorage/SaveOutStorageInfo',
        confirmText: 'Ghi phiếu xuất kho và trừ tồn kho?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại (yfbmCode)', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'crkdj', label: 'Đầu phiếu (crkdj JSON)', type: 'json', required: true, placeholder: '{"Pdh":"...","Ckbm":"00000020","Crkfsdm":"...","gysCode":"..."}' },
          { name: 'crkdjmx', label: 'Chi tiết thuốc (crkdjmx JSON mảng)', type: 'json', required: true, placeholder: '[{"Ypdm":"...","Sl":1,"Ph":"...","Fph":"...","pc":"...","yxq":"2030-01-01","Rkzhyz":1,"Ckzhyz":1,"Zje":0}]' },
        ] }} />
      <StockActionPanel config={{ title: 'Xuất trực tiếp hàng loạt (DirectDeliveryBatchSubmit)', endpoint: '/api/DrugStorage/DirectDeliveryBatchSubmit',
        confirmText: 'Xuất trực tiếp các thuốc đã chọn?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại (yfbmCode)', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'rkbm', label: 'Kho nhận (rkbm)', required: true, placeholder: '00000019' },
          { name: 'ypCodes', label: 'Mã thuốc (ypCodes, cách nhau dấu phẩy)', required: true },
          { name: 'djh', label: 'Số chứng từ (djh)', required: true }, { name: 'fyfs', label: 'Phương thức phát (fyfs)', required: true },
        ] }} />
      <StockActionPanel config={{ title: 'Xuất trực tiếp theo chứng từ (SubmitDeliveryDirect)', endpoint: '/api/OutOrInStored/SubmitDeliveryDirect',
        confirmText: 'Ghi xuất trực tiếp theo DjInfoDTO?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại (yfbmCode)', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'djInfoDTO', label: 'Chứng từ (djInfoDTO JSON)', type: 'json', required: true, placeholder: '{"djh":"...","djlx":2,"fyfs":"...","rkbm":"...","ckbm":"...","mx":[{"ypdm":"...","sl":1,"ph":"...","pc":"...","ckzhyz":1,"rkzhyz":1}]}' },
        ] }} />
    </Shell>
  );
}

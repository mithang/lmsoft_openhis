import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /tra-kho — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trả lại kho</h1>
      <p className="mt-1 text-sm text-slate-600">Trả thuốc lại kho theo chứng từ thật từ ReturnInward gốc; chi tiết trả nội trú ở trang phát thuốc nội trú.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2', paged: true,
        listParams: { qsrj: '2020-01-01', jsrj: '2030-01-01', from: 'query' },
        columns: [
          { key: 'pdh', header: 'Số chứng từ' }, { key: 'djlxmc', header: 'Loại chứng từ' },
          { key: 'ckbmmc', header: 'Kho xuất' }, { key: 'rkbmmc', header: 'Kho nhập' }, { key: 'czsj', header: 'Ngày tạo' },
        ],
        rowKey: 'crkId', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000020', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }], emptyTitle: 'Chưa có chứng từ trả kho',
      }} />
      <StockActionPanel config={{ title: 'Trả lại kho theo chứng từ (SubmitReturnInward)', endpoint: '/api/OutOrInStored/SubmitReturnInward',
        confirmText: 'Ghi trả thuốc lại kho và cộng tồn?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại (yfbmCode)', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'djInfoDTO', label: 'Chứng từ (djInfoDTO JSON)', type: 'json', required: true, placeholder: '{"djh":"...","djlx":3,"fyfs":"...","rkbm":"...","ckbm":"...","mx":[{"ypdm":"...","sl":1,"ph":"...","pc":"...","ckzhyz":1,"rkzhyz":1}]}' },
        ] }} />
    </Shell>
  );
}

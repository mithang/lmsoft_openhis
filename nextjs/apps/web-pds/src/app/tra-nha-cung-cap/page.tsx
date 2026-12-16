import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /tra-nha-cung-cap — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trả hàng nhà cung cấp</h1>
      <p className="mt-1 text-sm text-slate-600">Trả thuốc cho nhà cung cấp theo chứng từ thật từ ReturnInwardToGys gốc.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2', paged: true,
        listParams: { qsrj: '2020-01-01', jsrj: '2030-01-01', from: 'query' },
        columns: [
          { key: 'pdh', header: 'Số chứng từ' }, { key: 'djlxmc', header: 'Loại chứng từ' },
          { key: 'gysmc', header: 'Nhà cung cấp' }, { key: 'ckbmmc', header: 'Kho xuất' }, { key: 'czsj', header: 'Ngày tạo' },
        ],
        rowKey: 'crkId', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000020', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }], emptyTitle: 'Chưa có chứng từ trả nhà cung cấp',
      }} />
      <StockActionPanel config={{ title: 'Trả nhà cung cấp theo chứng từ (SubmitReturnInwardToGys)', endpoint: '/api/OutOrInStored/SubmitReturnInwardToGys',
        confirmText: 'Ghi trả hàng nhà cung cấp và trừ tồn?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại (yfbmCode)', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'djInfoDTO', label: 'Chứng từ (djInfoDTO JSON)', type: 'json', required: true, placeholder: '{"djh":"...","djlx":4,"fyfs":"...","rkbm":"...","ckbm":"...","mx":[{"ypdm":"...","sl":1,"ph":"...","pc":"...","ckzhyz":1,"rkzhyz":1}]}' },
        ] }} />
    </Shell>
  );
}

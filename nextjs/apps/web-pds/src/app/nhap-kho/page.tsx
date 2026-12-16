import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /nhap-kho — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhập kho thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Chứng từ nhập/xuất thật từ PDS.API (bọc PharmacyDrugStorage + DrugStorage gốc). Nhập kho ghi tồn qua SaveInStorageInfo đúng entity gốc.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2', paged: true,
        listParams: { qsrj: '2020-01-01', jsrj: '2030-01-01', from: 'query' },
        columns: [
          { key: 'pdh', header: 'Số chứng từ' }, { key: 'djlxmc', header: 'Loại chứng từ' },
          { key: 'ckbmmc', header: 'Kho xuất' }, { key: 'rkbmmc', header: 'Kho nhập' },
          { key: 'gysmc', header: 'Nhà cung cấp' }, { key: 'czsj', header: 'Ngày tạo' },
        ],
        rowKey: 'crkId', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000020', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        emptyTitle: 'Chưa có chứng từ',
        note: 'Danh sách chứng từ nhập/xuất của kho đã chọn (SelectReceiptMainInfoV2 gốc).',
      }} />
      <StockActionPanel config={{ title: 'Tạo phiếu nhập kho (SaveInStorageInfo)', endpoint: '/api/DrugStorage/SaveInStorageInfo',
        confirmText: 'Ghi phiếu nhập kho và cộng tồn kho?',
        note: 'crkdj/crkdjmx đúng entity SysMedicineStorageIOReceipt gốc; backend validate và ghi tồn như Web gốc.',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại (yfbmCode)', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'crkdj', label: 'Đầu phiếu (crkdj JSON)', type: 'json', required: true, placeholder: '{"Pdh":"...","Rkbm":"00000020","Crkfsdm":"...","gysCode":"..."}' },
          { name: 'crkdjmx', label: 'Chi tiết thuốc (crkdjmx JSON mảng)', type: 'json', required: true, placeholder: '[{"Ypdm":"...","Sl":1,"Ph":"...","Fph":"...","pc":"...","yxq":"2030-01-01","Rkzhyz":1,"Ckzhyz":1,"Zje":0}]' },
        ] }} />
      <StockActionPanel config={{ title: 'Nhập kho theo chứng từ (SubmitInStorage)', endpoint: '/api/OutOrInStored/SubmitInStorage',
        confirmText: 'Ghi nhập kho theo DjInfoDTO?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại (yfbmCode)', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'djInfoDTO', label: 'Chứng từ (djInfoDTO JSON)', type: 'json', required: true, placeholder: '{"Pdh":"...","Rkbm":"00000020","Crkfsdm":"...","gysCode":"..."}' },
        ] }} />
    </Shell>
  );
}

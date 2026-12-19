import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /kiem-ke — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Kiểm kê kho</h1>
      <p className="mt-1 text-sm text-slate-600">Đợt kiểm kê, tồn kiểm kê và thao tác bắt đầu/lưu/kết thúc/hủy thật từ dữ liệu gốc.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyDrugStorage/SelectInventoryInfoList', paged: true,
        columns: [
          { key: 'ypCode', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'llsl', header: 'Tồn sổ sách', align: 'right' }, { key: 'sjsl', header: 'Số kiểm kê', align: 'right' },
          { key: 'pc', header: 'Lô' },
        ],
        rowKey: 'ypCode', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000020', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        emptyTitle: 'Chưa có dữ liệu kiểm kê',
        note: 'Chọn kho rồi tìm; khi có đợt kiểm kê, danh sách lọc theo đợt và thời gian kiểm kê.',
      }} />
      <StockActionPanel config={{ title: 'Bắt đầu kiểm kê', endpoint: '/api/PharmacyDrugStorage/StartInventory',
        confirmText: 'Bắt đầu đợt kiểm kê mới cho kho đã chọn?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] } ],
        resultColumns: [
          { key: 'pdId', header: 'Mã đợt kiểm kê' }, { key: 'pdsj', header: 'Thời gian kiểm kê' },
        ],
        resultEmptyText: 'Đã có đợt kiểm kê chưa hoàn thành — dùng mã đợt hiện có.' }} />
      <StockActionPanel config={{ title: 'Lưu kết quả kiểm kê', endpoint: '/api/PharmacyDrugStorage/SaveInventoryInfo',
        confirmText: 'Lưu số lượng kiểm kê thực tế?',
        fields: [
          { name: 'pdId', label: 'Mã đợt kiểm kê', required: true },
          { name: 'resultObjArr', label: 'Kết quả kiểm kê', type: 'json', required: true, placeholder: '[{"ypCode":"...","pdsl":0}]' },
        ] }} />
      <StockActionPanel config={{ title: 'Kết thúc kiểm kê', endpoint: '/api/PharmacyDrugStorage/EndInventory',
        confirmText: 'Kết thúc kiểm kê và xử lý chênh lệch tồn?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, defaultValue: '00000020', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'pdId', label: 'Mã đợt kiểm kê', required: true },
          { name: 'autoCarryDown', label: 'Tự kết chuyển', type: 'checkbox', defaultValue: '1' },
        ] }} />
      <StockActionPanel config={{ title: 'Hủy kiểm kê', endpoint: '/api/PharmacyDrugStorage/CancelInventory',
        confirmText: 'Hủy đợt kiểm kê này?',
        fields: [ { name: 'pdId', label: 'Mã đợt kiểm kê', required: true } ] }} />
    </Shell>
  );
}

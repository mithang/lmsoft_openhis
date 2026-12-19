import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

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
          { key: 'llsl', header: 'Số lý thuyết', align: 'right' }, { key: 'sjslstr', header: 'Số thực tế', align: 'right' },
          { key: 'pc', header: 'Lô' },
        ],
        rowKey: 'ypCode',
        // dot-1588: gốc StockInventory nạp ddlRQ từ GetPDDateDropdownList
        // (option data-pdId, text pdsj), mặc định đợt đầu rồi Search gửi
        // pdId/srm/ypzt/kcxs (yplb ẩn ở V2, gửi ''). Panel cũ chỉ gửi
        // yfbmCode (API SelectInventoryInfoList không đọc, kho lấy
        // CurrentYfbm phía server) nên pdId trống -> rows null, luôn trống.
        filters: [
          { name: 'pdId', label: 'Ngày kiểm kê', optionsEndpoint: '/api/PharmacyDrugStorage/GetPDDateDropdownList', idField: 'pdId', textField: 'pdsj', defaultFirstOption: true, emptyOptionsLabel: 'Chưa có đợt kiểm kê' },
          { name: 'ypzt', label: 'Trạng thái thuốc', defaultValue: '-1', options: [
            { value: '-1', label: 'Tất cả' }, { value: '1', label: 'Bật' }, { value: '0', label: 'Ngừng dùng' },
          ] },
          { name: 'kcxs', label: 'Hiển thị tồn kho', numeric: true, defaultValue: '-1', options: [
            { value: '-1', label: 'Tất cả' },
            { value: '0', label: 'Hiển thị tồn kho bằng 0' },
            { value: '1', label: 'Không hiển thị số lượng lý thuyết bằng 0' },
            { value: '2', label: 'Không hiển thị số lượng thực tế bằng 0' },
            { value: '4', label: 'Không hiển thị khi cả hai đều bằng 0' },
          ] },
        ],
        searchPlaceholder: 'Mã/tên thuốc', searchParam: 'srm',
        emptyTitle: 'Chưa có dữ liệu kiểm kê',
        note: 'Chọn đợt kiểm kê rồi tìm; danh sách lọc theo đợt, trạng thái thuốc và hiển thị tồn kho.',
      }} />
      <StockActionPanel config={{ title: 'Bắt đầu kiểm kê', endpoint: '/api/PharmacyDrugStorage/StartInventory',
        confirmText: 'Bắt đầu đợt kiểm kê mới cho kho đã chọn?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true } ],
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
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'pdId', label: 'Mã đợt kiểm kê', required: true },
          { name: 'autoCarryDown', label: 'Tự kết chuyển', type: 'checkbox', defaultValue: '1' },
        ] }} />
      <StockActionPanel config={{ title: 'Hủy kiểm kê', endpoint: '/api/PharmacyDrugStorage/CancelInventory',
        confirmText: 'Hủy đợt kiểm kê này?',
        fields: [ { name: 'pdId', label: 'Mã đợt kiểm kê', required: true } ] }} />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { formatLocalDate, hospitalDateOffset } from '@/lib/local-date';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /chuyen-kho — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). dot-1702: header lưới đúng label gốc Warehousing (Sldh 'Số đơn đăng ký', yfbmmc 'Tên khoa dược', ffzt 'Trạng thái phát thuốc', CreateTime 'Thời gian đăng ký'; trước 'Số đơn lĩnh/chuyển'/'Bộ phận lĩnh'/'Trạng thái phát'/'Ngày tạo'). dot-1630: filter gốc Transfer/Warehousing (sldh + fybm nhà thuốc phát + startDate/endDate mặc định -31..hôm nay + ffzt Tất cả/0/1 ToSomeDescSelectList) trước đây chỉ có yfbmCode kho lĩnh + listParams ngày hardcode 2020-2030, không lọc được kho phát/trạng thái/ngày — nay filter thật (API RequestInfo -> GetTransferOrders: fybm lọc Ckbm, ffzt rỗng -> -1 bỏ lọc, ngày <= MinDateTime bỏ lọc nên xóa trắng gửi emptyValue '0001-01-01'); nhãn cột ffzt theo formatter Warehousing 'Chưa nhập kho/Nhập kho một phần/Đã nhập kho'. dot-1869: ffzt bỏ align 'center' (mặc định left) đúng colModel Warehousing align 'left'. dot-1942: curYfbmCode 'Kho hiện tại' (trước 'Hiện tại' cụt — backend IDrugStorageDmnService GetDrugStock: curYfbmCode = kho nhập/nhà thuốc hiện tại, yfbmCode 'Kho đích' giữ nguyên khóa dot1385/dot1487). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1630: gốc Warehousing startDate = DateTime.Now.AddDays(-31)
  // 00:00, endDate = DateTime.Now (lịch local, xem local-date.ts).
  const now = new Date();
  const startDate = hospitalDateOffset(now, -31); // dot-2044: lịch bệnh viện ICT (xem cap-phat-khoa)
  const endDate = formatLocalDate(now);
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chuyển kho / điều chuyển thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Yêu cầu điều chuyển và tồn kho đích thật từ dữ liệu gốc. Lưu ý: bản gốc đang bị loại khỏi bản dựng Web (D-TRANSFER, chờ vendor cấp enum/method) nên điều chuyển chưa bọc được — ghi rõ, không bịa.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/OutOrInStored/RequestInfo', paged: true,
        columns: [
          { key: 'Sldh', header: 'Số đơn đăng ký' }, { key: 'yfbmmc', header: 'Tên khoa dược' },
          { key: 'Ckbm', header: 'Mã bộ phận xuất' }, { key: 'ffzt', header: 'Trạng thái phát thuốc', labels: { '0': 'Chưa nhập kho', '1': 'Nhập kho một phần', '2': 'Đã nhập kho', '3': 'Đã kết thúc' } },
          { key: 'CreateTime', header: 'Thời gian đăng ký' },
        ],
        rowKey: 'sldId', filters: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'fybm', label: 'Nhà thuốc phát thuốc', ...YFBM_OPTIONS, emptyOptionLabel: 'Tất cả nhà thuốc phát' },
          { name: 'startDate', label: 'Từ ngày', type: 'date', defaultValue: startDate, clearable: true, emptyValue: '0001-01-01' },
          { name: 'endDate', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: endDate, clearable: true, emptyValue: '0001-01-01' },
          { name: 'ffzt', label: 'Trạng thái phát thuốc', defaultValue: '', options: [
            { value: '', label: 'Tất cả' }, { value: '0', label: 'Chưa phát' },
            { value: '1', label: 'Đã phát một phần' },
          ] },
        ],
        searchPlaceholder: 'Số đơn đăng ký', searchParam: 'sldh',
        emptyTitle: 'Chưa có yêu cầu điều chuyển/lĩnh',
      }} />
      <StockActionPanel config={{ title: 'Tra tồn kho đích', endpoint: '/api/OutOrInStored/DrugStockSearch',
        fields: [
          { name: 'keyword', label: 'Từ khóa thuốc', required: true },
          { name: 'yfbmCode', label: 'Kho đích', type: 'select', required: true, ...YFBM_OPTIONS },
          { name: 'curYfbmCode', label: 'Kho hiện tại', type: 'select', ...YFBM_OPTIONS, defaultFirstOption: true },
        ],
        resultColumns: [
          { key: 'ypdm', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gg', header: 'Quy cách' }, { key: 'dlmc', header: 'Đại loại' },
          { key: 'kykc', header: 'Khả dụng', align: 'right' }, { key: 'slStr', header: 'Tồn quy đổi', align: 'center' },
          { key: 'dw', header: 'Đơn vị' }, { key: 'sccj', header: 'Nhà sản xuất' },
          { key: 'pfj', header: 'Giá bán buôn', align: 'right' }, { key: 'lsj', header: 'Giá bán lẻ', align: 'right' },
        ],
        resultEmptyText: 'Không có thuốc khớp từ khóa ở kho đã chọn.' }} />
      <StockActionPanel config={{ title: 'Danh sách kho đích', endpoint: '/api/OutOrInStored/GetYfbmList',
        fields: [ { name: 'keyword', label: 'Từ khóa kho' }, { name: 'yfbmCode', label: 'Kho hiện tại (loại trừ)', type: 'select', ...YFBM_OPTIONS, defaultFirstOption: true } ],
        resultColumns: [
          { key: 'yfbmCode', header: 'Mã kho / nhà thuốc' }, { key: 'yfbmmc', header: 'Tên kho / nhà thuốc' },
        ],
        resultEmptyText: 'Không có kho đích khớp từ khóa.' }} />
    </Shell>
  );
}

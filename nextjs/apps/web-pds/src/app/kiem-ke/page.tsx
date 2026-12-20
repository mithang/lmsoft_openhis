import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/**
 * /kiem-ke — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật).
 * dot-1794: lưới trước đây chỉ 5 cột (ypCode/ypmc/llsl/sjslstr/pc) trong
 * khi colModel hiển thị gốc InventoryQueryV2 (cùng endpoint
 * SelectInventoryInfoList) có 25 cột — bổ sung đủ đúng thứ tự/nhãn gốc:
 * ypgg/pdscy/zsm/sfcl (1 Có/2 Không như select gốc)/spje/pqje/ykje/
 * pdlsjcy/pdpfjcy/ph/yxq/jj/lsj/llpfje/lllsje/sjpfje/sjlsje/deptdw/
 * ycmc/py; SQL SelectInventoryInfoList select đủ + InventoryInfoVO đủ
 * field nên dữ liệu thật, không sửa backend. Cột hidden gốc
 * (deptSjsl/llsl_zxbz/pdmxId/zhyz/minSjsl/zxdw/CreateTime) không thêm.
 * Tiền gốc không formatter toFixed nên không gắn money2 (verify
 * dot-1787); zsm/sfcl gốc sửa inline trên lưới, cổng hiện chỉ đọc —
 * lưu kiểm kê vẫn qua panel dưới, ghi rõ residual.
 * dot-1807: footer tổng gốc InventoryQueryV2 (footerrow +
 * completeMethod cộng pdscy/spje/pqje/ykje của dòng đang nạp, nhãn
 * 'Tổng cộng' ở sjslstr) trước đây chưa có ở FE — khai footerSums,
 * ParityPanel cộng đúng trang hiện tại như getCol gốc.
 * dot-1891: placeholder 'Phiên âm/Tên thuốc' đúng gốc
 * InventoryQueryV2 txtSRM 'Pinyin Tên thuốc' + SQL srm chỉ LIKE
 * yp.py/yp.Ypmc, không tìm theo mã (trước 'Mã/tên thuốc' hứa tìm
 * mã không có thật và thiếu Pinyin).
 * dot-1898: 14 cột số/tiền llsl/sjslstr/pdscy/spje/pqje/ykje/
 * pdlsjcy/pdpfjcy/jj/lsj/llpfje/lllsje/sjpfje/sjlsje bỏ align
 * 'right' (mặc định left) đúng colModel InventoryQueryV2 align
 * 'left' cả 14; zsm/sfcl/ph center gốc giữ nguyên.
 */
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
          { key: 'ypgg', header: 'Quy cách' },
          { key: 'llsl', header: 'Số lý thuyết' }, { key: 'sjslstr', header: 'Số thực tế' },
          { key: 'pdscy', header: 'Thừa thiếu số lượng' },
          { key: 'zsm', header: 'Mã truy xuất', align: 'center' },
          { key: 'sfcl', header: 'Có tách lẻ không', align: 'center', labels: { '1': 'Có', '2': 'Không' } },
          { key: 'spje', header: 'Số tiền kiểm kê thực tế' },
          { key: 'pqje', header: 'Số tiền trước kiểm kê' },
          { key: 'ykje', header: 'Số tiền thừa thiếu' },
          { key: 'pdlsjcy', header: 'Chênh lệch giá bán lẻ kiểm kê' },
          { key: 'pdpfjcy', header: 'Chênh lệch giá nhập kiểm kê' },
          { key: 'ph', header: 'Số lô', align: 'center' }, { key: 'pc', header: 'Lô' },
          { key: 'yxq', header: 'Hạn sử dụng' },
          { key: 'jj', header: 'Giá nhập' }, { key: 'lsj', header: 'Giá bán lẻ' },
          { key: 'llpfje', header: 'Tiền giá nhập(Lý thuyết)' },
          { key: 'lllsje', header: 'Tiền bán lẻ(Lý thuyết)' },
          { key: 'sjpfje', header: 'Tiền giá nhập(Thực tế)' },
          { key: 'sjlsje', header: 'Tiền bán lẻ(Thực tế)' },
          { key: 'deptdw', header: 'Đơn vị' }, { key: 'ycmc', header: 'Xuất xứ' },
          { key: 'py', header: 'Mã phiên âm' },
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
        footerSums: { label: 'Tổng cộng', keys: ['pdscy', 'spje', 'pqje', 'ykje'] },
        searchPlaceholder: 'Phiên âm/Tên thuốc', searchParam: 'srm',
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

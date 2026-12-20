import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { addMonthsClamped, formatLocalDate } from '@/lib/local-date';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /chung-tu-nhap-xuat — dot-150 parity DrugStockSearch + Bill. dot-1518 mở khóa residual dot-1472 PharmacyDrugStorage/UpdateFph bằng danh sách chi tiết theo dòng đúng gốc ReceiptApproval: danh sách chính SelectReceiptMainInfo?from=approval (mặc định shzt=0 Chưa duyệt như gốc, kho theo phiên dot-1487), chọn Chi tiết -> SelectReceipDetailInfo {crkId, djlx} của dòng, nút Bổ sung số hóa đơn chỉ hiện khi fph dòng chi tiết trống (whenEmpty) + prompt tối đa 50 ký tự + confirm nguyên văn gốc, gửi {crkmxId, fph}; khóa lấy từ dòng chi tiết, không nhập tay mã ẩn. Backend chỉ chặn rỗng/>50/khác tổ chức, không chặn ghi đè/đã duyệt — guard khi-trống là guard UI của gốc (như Purchase/UpdateFph dot-1472), race/danh sách cũ vẫn là residual. dot-1537: yfbmjb backend tự suy từ yjbmjb của kho đã chọn (1 kho thuốc -> approval djlx 1,2,5; 2 nhà thuốc -> djlx 3,4,6 như gốc ReceiptApproval), FE chỉ gửi yfbmCode. */
export default async function Page() {
  const operator = await requireOperator();
  // Gốc ReceiptApproval: qsrj = hôm nay - 2 tháng, jsrj = hôm nay (SQL
  // Czsj < jsrj) — jsrj lấy ngày mai để chứng từ hôm nay không bị cắt.
  // dot-1549: format ngày local, không format UTC kẻo lệch 1 ngày
  // ở Asia/Saigon làm jsrj thành hôm nay và cắt mất chứng từ hôm nay.
  // dot-1757: trừ 2 tháng kẹp cuối tháng như AddMonths(-2) gốc, không
  // dựng new Date(y, m - 2, d) kẻo tràn tháng (31/08 -> 01/07 thay
  // vì 30/06) cắt mất chứng từ cuối kỳ.
  const now = new Date();
  const qsrj = formatLocalDate(addMonthsClamped(now, -2));
  const jsrj = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chứng từ nhập / xuất</h1>
      <p className="mt-1 text-sm text-slate-600">Chứng từ nhập/xuất và chi tiết chứng từ thật từ API gốc; bổ sung số hóa đơn chỉ cho dòng chi tiết đang trống số hóa đơn như trang gốc.</p>
      <ParityPanel config={{
        listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfo', paged: true,
        listParams: { from: 'approval', qsrj, jsrj },
        columns: [
          { key: 'shzt', header: 'Trạng thái duyệt', labels: { '0': 'Chưa duyệt', '1': 'Đã đạt', '2': 'Không đạt', '3': 'Đã hủy' } },
          { key: 'djlxmc', header: 'Loại chứng từ' }, { key: 'pdh', header: 'Số chứng từ' },
          { key: 'ckbmmc', header: 'Khoa xuất kho' }, { key: 'gysmc', header: 'Nhà cung cấp' },
          { key: 'rkbmmc', header: 'Khoa nhập kho' }, { key: 'crkfsmc', header: 'Cách nhập/xuất kho' },
          { key: 'czsj', header: 'Thời gian thao tác' },
          { key: 'pjze', header: 'Tiền giá bán buôn', align: 'right', format: 'money2' },
          { key: 'ljze', header: 'Tiền giá lẻ', align: 'right', format: 'money2' },
          { key: 'zje', header: 'Tổng số tiền giá nhập', align: 'right', format: 'money2' },
          { key: 'jxcj', header: 'Chênh lệch nhập-xuất', align: 'right', format: 'money2' },
        ],
        rowKey: 'crkId',
        filters: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'shzt', label: 'Trạng thái duyệt', defaultValue: '0', options: [
            { value: '', label: 'Tất cả' }, { value: '0', label: 'Chưa duyệt' },
            { value: '1', label: 'Đã đạt' }, { value: '2', label: 'Không đạt' },
            { value: '3', label: 'Đã hủy' },
          ] },
        ],
        searchPlaceholder: 'Số chứng từ', searchParam: 'pdh',
        emptyTitle: 'Chưa có chứng từ',
        note: 'Danh sách chứng từ chờ duyệt của kho/nhà thuốc đã chọn (2 tháng gần nhất như trang gốc; kho thuốc loại 1,2,5, nhà thuốc loại 3,4,6). Chọn Chi tiết để xem dòng chi tiết; chỉ dòng đang trống số hóa đơn mới có nút bổ sung, không sửa số đã có.',
        detail: {
          title: 'Chi tiết chứng từ',
          endpoint: '/api/PharmacyDrugStorage/SelectReceipDetailInfo',
          params: { crkId: 'crkId', djlx: 'djlx' },
          labelField: 'pdh',
          rowKey: 'crkmxId',
          emptyTitle: 'Chưa có chi tiết chứng từ',
          columns: [
            { key: 'fph', header: 'Số hóa đơn' }, { key: 'yplbmc', header: 'Loại thuốc' },
            { key: 'ypmc', header: 'Tên thuốc' }, { key: 'sl', header: 'Số lượng', align: 'right' },
            { key: 'dw', header: 'Đơn vị' }, { key: 'gg', header: 'Quy cách' },
            { key: 'ph', header: 'Số lô' }, { key: 'pc', header: 'Lô' },
            { key: 'sccj', header: 'Nhà sản xuất' },
            { key: 'pjze', header: 'Số tiền giá bán buôn', align: 'right', format: 'money2' },
            { key: 'ljze', header: 'Số tiền giá lẻ', align: 'right', format: 'money2' },
            { key: 'jj', header: 'Giá nhập', align: 'right', format: 'money2' },
            { key: 'zje', header: 'Tổng số tiền giá nhập', align: 'right', format: 'money2' },
            { key: 'jxcj', header: 'Chênh lệch nhập-xuất', align: 'right', format: 'money2' },
            { key: 'kl', header: 'Tỷ lệ chiết khấu', align: 'right' },
          ],
          rowActions: [
            { endpoint: '/api/PharmacyDrugStorage/UpdateFph', label: 'Bổ sung số hóa đơn', keyParam: 'crkmxId', keyField: 'crkmxId',
              whenEmpty: 'fph',
              prompt: { param: 'fph', label: 'Số hóa đơn', maxLength: 50 },
              confirmLabel: 'Bạn có chắc muốn đổi số hóa đơn thành {value} không?',
              notice: 'Đổi số hóa đơn thành công.' },
          ],
        },
      }} />
      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStockSearch/DrugAndStockSearchByPage', paged: true,
        // dot-1596: DrugAndStockSearchByPage là lưới chính StockQuery gốc
        // (tổng hợp theo thuốc/kho); cột lưới chi tiết theo lô gốc SQL này
        // không select nên trống luôn. keyword SQL chỉ LIKE ypmc nên
        // placeholder 'Tên thuốc' như txtINPUTCODE gốc. dot-1820: bổ sung
        // gjybdm/py/lsjdjdw lưới chính gốc như ton-kho cùng endpoint
        // (SQL select gjybdm/s.py/lsjdjdw); lsze toFixed(2) gốc chưa gắn
        // money2 (đổi tổng 23 cột dot-1787, parent cân nhắc).
        columns: [
          { key: 'ypdm', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gjybdm', header: 'Mã BHYT quốc gia' },
          { key: 'gg', header: 'Quy cách' }, { key: 'py', header: 'Pinyin' },
          { key: 'dw', header: 'Đơn vị' },
          { key: 'kcsl', header: 'Tồn', align: 'right' },
          { key: 'kykc', header: 'Khả dụng', align: 'right' },
          { key: 'slStr', header: 'Tồn quy đổi' },
          { key: 'lsjdjdw', header: 'Đơn giá lẻ', align: 'right' },
          { key: 'sccj', header: 'Nhà sản xuất' },
        ],
        rowKey: 'ypdm', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true }],
        searchPlaceholder: 'Tên thuốc',
        note: 'Tồn tổng hợp theo thuốc/kho phục vụ tra chứng từ (không theo lô/hạn dùng từng dòng). Duyệt chứng từ ở biểu mẫu dưới.',
      }} />

      <StockActionPanel config={{ title: 'Duyệt chứng từ nhập/xuất', endpoint: '/api/PharmacyDrugStorage/SubmitReceiptApproval',
        confirmText: 'Duyệt chứng từ này và ghi tồn kho?',
        fields: [
          { name: 'crkId', label: 'Mã chứng từ', required: true },
          { name: 'djlx', label: 'Loại chứng từ', type: 'number', required: true },
          { name: 'shzt', label: 'Kết quả duyệt', type: 'select', required: true, options: [
            { value: '1', label: 'Đã đạt' }, { value: '2', label: 'Không đạt' }, { value: '3', label: 'Đã hủy' },
          ] },
        ] }} />
    </Shell>
  );
}

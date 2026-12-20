import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /nhap-kho — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). dot-1648: filter gốc ReceiptQueryV2 (qsrj/jsrj + shzt Tất cả/0..3 + djlx Tất cả/1..6 numeric + fph Số hóa đơn) trước đây bị hardcode listParams qsrj/jsrj 2020-2030 và thiếu shzt/djlx/fph nên không lọc được — nay filter thật (API ReceiptGridRequest qsrj/jsrj DateTime?/djlx int?/shzt/fph string, SQL Czsj BETWEEN + shzt/djlx bằng + fph LIKE, rỗng bỏ lọc; djlx rỗng gửi null qua ParityPanel numeric, '' sẽ vỡ bind int? và 0 lọc rỗng; jsrj endOfDay vì BETWEEN cắt chứng từ ngày cuối; mặc định ngày giữ khoảng rộng 2020-2030 như mua-thuoc dot-1622, không clearable vì '' vỡ bind DateTime?; dot-2023: lọc mã nhà cung cấp gys (nhiều mã cách nhau dấu phẩy, đúng FilterGys gốc; multiselect MedicineSupplierList vẫn chưa có trong PDS.API/allowlist nên nhập mã tay, rỗng bỏ lọc)). Cột shzt bổ sung như lưới gốc. dot-1771: cột lưới đúng thứ tự/nhãn colModel ReceiptQueryV2 (shzt/djlxmc/pdh/ckbmmc/gysmc/rkbmmc/crkfsmc/pjze/ljze/zje/czsj/jxcj; gốc trùng ljze/zje hai lần nên FE giữ một cột mỗi khóa), bổ sung crkfsmc/pjze/ljze/zje/jxcj vốn thiếu (ReceiptQueryVO có đủ) và tra-kho/tra-nha-cung-cap bổ sung gysmc/rkbmmc còn thiếu. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhập kho thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Chứng từ nhập/xuất thật từ API gốc. Nhập kho ghi tồn theo quy trình gốc.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2', paged: true,
        listParams: { from: 'query' },
        columns: [
          { key: 'shzt', header: 'Trạng thái duyệt', labels: { '0': 'Chưa duyệt', '1': 'Đã đạt', '2': 'Không đạt', '3': 'Đã hủy' } },
          { key: 'djlxmc', header: 'Loại chứng từ' }, { key: 'pdh', header: 'Số chứng từ' },
          { key: 'ckbmmc', header: 'Kho xuất' }, { key: 'gysmc', header: 'Nhà cung cấp' },
          { key: 'rkbmmc', header: 'Kho nhập' }, { key: 'crkfsmc', header: 'Cách nhập/xuất kho' },
          { key: 'pjze', header: 'Tiền giá bán buôn', format: 'money2' },
          { key: 'ljze', header: 'Tiền giá lẻ', format: 'money2' },
          { key: 'zje', header: 'Tổng số tiền giá nhập', format: 'money2' },
          { key: 'czsj', header: 'Thời gian gửi' },
          { key: 'jxcj', header: 'Chênh lệch nhập-xuất', align: 'right', format: 'money2' },
        ],
        rowKey: 'crkId', filters: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'qsrj', label: 'Từ ngày', type: 'date', defaultValue: '2020-01-01' },
          { name: 'jsrj', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: '2030-01-01' },
          { name: 'shzt', label: 'Trạng thái duyệt', defaultValue: '', options: [
            { value: '', label: 'Tất cả' }, { value: '0', label: 'Chưa duyệt' },
            { value: '1', label: 'Đã đạt' }, { value: '2', label: 'Không đạt' },
            { value: '3', label: 'Đã hủy' },
          ] },
          { name: 'djlx', label: 'Loại chứng từ', numeric: true, defaultValue: '', options: [
            { value: '', label: 'Tất cả' }, { value: '1', label: 'Nhập kho thuốc' },
            { value: '2', label: 'Xuất kho ra ngoài' }, { value: '3', label: 'Xuất kho trực tiếp' },
            { value: '4', label: 'Xuất kho theo đơn lĩnh' }, { value: '5', label: 'Trả lại phát thuốc nội bộ' },
            { value: '6', label: 'Phát thuốc cho khoa' },
          ] },
          { name: 'fph', label: 'Số hóa đơn', type: 'text', placeholder: 'Số hóa đơn' },
          { name: 'gys', label: 'Mã nhà cung cấp', type: 'text', placeholder: 'Mã NCC, nhiều mã cách nhau dấu phẩy' },
        ], searchPlaceholder: 'Số chứng từ', searchParam: 'pdh',
        emptyTitle: 'Chưa có chứng từ',
        note: 'Danh sách chứng từ nhập/xuất của kho đã chọn (gốc). Lọc mã nhà cung cấp: nhập mã (nhiều mã cách nhau dấu phẩy), để trống là tất cả; hệ thống gốc chỉ áp lọc này khi Loại chứng từ là Tất cả, Nhập kho thuốc hoặc Xuất kho ra ngoài.',
      }} />
      <StockActionPanel config={{ title: 'Tạo phiếu nhập kho', endpoint: '/api/DrugStorage/SaveInStorageInfo',
        confirmText: 'Ghi phiếu nhập kho và cộng tồn kho?',
        note: 'Nhập đầu phiếu và chi tiết thuốc nhập; hệ thống kiểm tra và ghi tồn như quy trình gốc.',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'crkdj', label: 'Thông tin đầu phiếu', type: 'json', required: true, placeholder: '{"Pdh":"...","Rkbm":"...","Crkfsdm":"...","gysCode":"..."}' },
          { name: 'crkdjmx', label: 'Chi tiết thuốc', type: 'json', required: true, placeholder: '[{"Ypdm":"...","Sl":1,"Ph":"...","Fph":"...","pc":"...","yxq":"2030-01-01","Rkzhyz":1,"Ckzhyz":1,"Zje":0}]' },
        ] }} />
      <StockActionPanel config={{ title: 'Nhập kho theo chứng từ', endpoint: '/api/OutOrInStored/SubmitInStorage',
        confirmText: 'Ghi nhập kho theo chứng từ này?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'djInfoDTO', label: 'Thông tin chứng từ', type: 'json', required: true, placeholder: '{"Pdh":"...","Rkbm":"...","Crkfsdm":"...","gysCode":"..."}' },
        ] }} />
    </Shell>
  );
}

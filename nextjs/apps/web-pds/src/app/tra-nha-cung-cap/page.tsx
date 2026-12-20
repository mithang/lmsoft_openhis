import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /tra-nha-cung-cap — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). dot-1648: cùng lớp nhap-kho — filter gốc ReceiptQueryV2 qsrj/jsrj/shzt/djlx/fph thay listParams ngày hardcode 2020-2030, cột shzt như lưới gốc; dot-2023: lọc mã nhà cung cấp gys (nhiều mã cách nhau dấu phẩy, đúng FilterGys gốc; multiselect MedicineSupplierList vẫn chưa có trong PDS.API/allowlist nên nhập mã tay, rỗng bỏ lọc). dot-1771: cột lưới đúng thứ tự/nhãn colModel ReceiptQueryV2 (shzt/djlxmc/pdh/ckbmmc/gysmc/rkbmmc/crkfsmc/pjze/ljze/zje/czsj/jxcj; gốc trùng ljze/zje hai lần nên FE giữ một cột mỗi khóa), bổ sung crkfsmc/pjze/ljze/zje/jxcj vốn thiếu (ReceiptQueryVO có đủ) và tra-kho/tra-nha-cung-cap bổ sung gysmc/rkbmmc còn thiếu. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trả hàng nhà cung cấp</h1>
      <p className="mt-1 text-sm text-slate-600">Trả thuốc cho nhà cung cấp theo chứng từ thật từ dữ liệu gốc.</p>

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
        ], searchPlaceholder: 'Số chứng từ', searchParam: 'pdh', emptyTitle: 'Chưa có chứng từ trả nhà cung cấp',
        note: 'Lọc mã nhà cung cấp: nhập mã (nhiều mã cách nhau dấu phẩy), để trống là tất cả; hệ thống gốc chỉ áp lọc này khi Loại chứng từ là Tất cả, Nhập kho thuốc hoặc Xuất kho ra ngoài.',
      }} />
      <StockActionPanel config={{ title: 'Trả nhà cung cấp theo chứng từ', endpoint: '/api/OutOrInStored/SubmitReturnInwardToGys',
        confirmText: 'Ghi trả hàng nhà cung cấp và trừ tồn?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'djInfoDTO', label: 'Thông tin chứng từ', type: 'json', required: true, placeholder: '{"djh":"...","djlx":4,"fyfs":"...","rkbm":"...","ckbm":"...","mx":[{"ypdm":"...","sl":1,"ph":"...","pc":"...","ckzhyz":1,"rkzhyz":1}]}' },
        ] }} />
    </Shell>
  );
}

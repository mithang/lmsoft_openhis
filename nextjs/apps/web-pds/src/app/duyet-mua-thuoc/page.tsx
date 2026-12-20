import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { formatLocalDate, hospitalMonthStart } from '@/lib/local-date';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /duyet-mua-thuoc — dot-1495 parity PurchaseApproval gốc (residual
 * dot-1472): màn duyệt riêng vì cùng cột ddzt nhưng nhãn màn duyệt
 * (1 Chờ duyệt/2 Đã duyệt/3 Đã hủy) khác nhãn màn mua-thuoc/Index
 * (1 Đã lưu/2 Đã gửi báo cáo/3 Đã nghiệm thu) — giữ nguyên nhãn từng
 * màn như gốc, không gộp. Lọc Trạng thái duyệt mặc định Chờ duyệt
 * (option selected gốc), 0 Tất cả (repo chỉ bỏ lọc khi ddzt==0);
 * filter numeric vì API GridRequest.ddzt là int. Duyệt 1->2, Thu hồi
 * duyệt 2->1, Hủy bỏ 1->3 theo guard DjshUpdate gốc, gửi
 * { cgId, ddzt } tới PurchaseStateUpdate (allowlist write sẵn, backend
 * chặn chuyển trạng thái ngoài máy 1->2/1->3/2->1/2->3); gốc chọn
 * nhiều dòng, cổng mới thao tác theo dòng + confirm. Bổ sung số hóa
 * đơn khi ddbh trống như ô nhập gốc. Chưa có: chi tiết chứng từ, sửa chứng từ chờ duyệt, phiếu in,
 * thêm đơn mới (tạo đơn ở trang Mua thuốc / Đặt hàng). dot-1568: ô
 * tìm gửi yyjhdh như #yyjhdh "Số chứng từ" gốc (keyword cũ bị API bỏ
 * qua); dot-2023: lọc mã nhà cung cấp gysCode (nhiều mã cách nhau dấu phẩy, đúng f_split gốc; multiselect selgys/MedicineSupplierList vẫn chưa có trong PDS.API/allowlist nên nhập mã tay, rỗng bỏ lọc). dot-1641: kssj/jssj
 * gốc PurchaseApproval (kssj = ngày 01 tháng này, jssj = hôm nay)
 * trước đây bị hardcode listParams 2020-2030, không đổi kỳ được — nay
 * filter date mặc định đúng gốc (SQL createtime BETWEEN @kssj AND
 * @jssj+' 23:59:59' nên jssj không endOfDay; ngày không clearable vì
 * API DateTime không nullable).
 dot-1869: ddzt bỏ align 'center' (mặc định left) đúng colModel PurchaseApproval align 'left'. dot-1882: jls bỏ align 'center' (mặc định left) đúng colModel PurchaseApproval + Purchase/Index align 'left'. dot-1903: zje bỏ align 'right' (mặc định left) đúng colModel lưới chính PurchaseApproval align 'left' (lưới chi tiết zje 'Số lượng mua' center là cột khác). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1641: gốc PurchaseApproval kssj = DateTime.Now "yyyy-MM-01",
  // jssj = hôm nay (lịch local, xem local-date.ts).
  const now = new Date();
  const kssj = hospitalMonthStart(now); // dot-2044: đầu tháng lịch bệnh viện ICT, getter local server UTC lùi 1 tháng sáng 01
  const jssj = formatLocalDate(now);
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Duyệt chứng từ mua hàng</h1>
      <p className="mt-1 text-sm text-slate-600">Chứng từ mua thuốc thật từ API gốc, duyệt theo trạng thái như màn duyệt gốc.</p>
      <ParityPanel config={{
        listEndpoint: '/api/Purchase/GetPurchaseGridJson', paged: true,
        filters: [
          { name: 'kssj', label: 'Thời gian đơn hàng từ', type: 'date', defaultValue: kssj },
          { name: 'jssj', label: 'Đến', type: 'date', defaultValue: jssj },
          { name: 'ddzt', label: 'Trạng thái duyệt', numeric: true, defaultValue: '1', options: [
            { value: '0', label: 'Tất cả' }, { value: '1', label: 'Chờ duyệt' },
            { value: '2', label: 'Đã duyệt' }, { value: '3', label: 'Đã hủy' },
          ] },
          { name: 'gysCode', label: 'Mã nhà cung cấp', type: 'text', placeholder: 'Mã NCC, nhiều mã cách nhau dấu phẩy' },
        ],
        columns: [
          { key: 'ddsj', header: 'Thời gian đơn hàng' },
          { key: 'ddlx', header: 'Loại đơn hàng', labels: { '1': 'Mua thường xuyên', '2': 'Mua khẩn cấp' } },
          { key: 'yyjhdh', header: 'Số kế hoạch mua hàng' },
          { key: 'ddzt', header: 'Trạng thái đơn hàng', labels: { '1': 'Chờ duyệt', '2': 'Đã duyệt', '3': 'Đã hủy' } },
          { key: 'jls', header: 'Số bản ghi chi tiết' },
          { key: 'zje', header: 'Số tiền chứng từ' },
          { key: 'ddbh', header: 'Số hóa đơn' },
          { key: 'gysName', header: 'Nhà cung cấp' },
        ],
        rowKey: 'cgId',
        rowActions: [
          { endpoint: '/api/Purchase/PurchaseStateUpdate', label: 'Duyệt', keyParam: 'cgId', keyField: 'cgId',
            fixedParams: { ddzt: 2 }, when: { field: 'ddzt', values: ['1'] },
            confirmLabel: 'Bạn có chắc muốn duyệt chứng từ mua này? Sau duyệt chứng từ chuyển sang Đã duyệt.',
            notice: 'Phê duyệt hoàn tất!' },
          { endpoint: '/api/Purchase/PurchaseStateUpdate', label: 'Thu hồi duyệt', keyParam: 'cgId', keyField: 'cgId',
            fixedParams: { ddzt: 1 }, when: { field: 'ddzt', values: ['2'] },
            confirmLabel: 'Bạn có chắc muốn thu hồi duyệt chứng từ mua này? Sau thu hồi chứng từ chuyển về Chờ duyệt.',
            notice: 'Thu hồi phê duyệt thành công!' },
          { endpoint: '/api/Purchase/PurchaseStateUpdate', label: 'Hủy bỏ', keyParam: 'cgId', keyField: 'cgId',
            fixedParams: { ddzt: 3 }, when: { field: 'ddzt', values: ['1'] },
            confirmLabel: 'Bạn có chắc muốn hủy bỏ chứng từ mua này? Sau hủy chứng từ chuyển sang Đã hủy và không khôi phục được.',
            notice: 'Chứng từ hủy bỏ hoàn tất!' },
          { endpoint: '/api/Purchase/UpdateFph', label: 'Bổ sung số hóa đơn', keyParam: 'cgId', keyField: 'cgId',
            whenEmpty: 'ddbh',
            prompt: { param: 'ddbh', label: 'Nhập số hóa đơn (tối đa 20 ký tự)', maxLength: 20 },
            confirmLabel: 'Bạn có chắc muốn đổi số hóa đơn thành {value} không?',
            notice: 'Đã bổ sung số hóa đơn.' },
        ],
        searchPlaceholder: 'Số chứng từ', searchParam: 'yyjhdh',
        emptyTitle: 'Chưa có chứng từ mua',
        note: 'Mặc định chỉ hiện chứng từ Chờ duyệt; đổi Trạng thái duyệt để xem Đã duyệt, Đã hủy hoặc Tất cả. Duyệt và Hủy bỏ chỉ hiện với chứng từ Chờ duyệt, Thu hồi duyệt chỉ hiện với chứng từ Đã duyệt. Bổ sung số hóa đơn chỉ hiện khi chứng từ chưa có số. Lọc mã nhà cung cấp: nhập mã (nhiều mã cách nhau dấu phẩy), để trống là tất cả.',
      }} />
    </Shell>
  );
}

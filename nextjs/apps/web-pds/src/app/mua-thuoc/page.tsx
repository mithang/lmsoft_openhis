import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /mua-thuoc — dot-150 parity PurchaseController. dot-1443: nút Hủy bỏ (PurchaseDelete, gốc btn_delete chỉ cho đơn Đã lưu ddzt=1, gửi cgId của dòng chọn; backend cũng chặn ddzt!=1). dot-1472: Nghiệm thu (PurchaseStateUpdate ddzt 2->3, gốc btn_receive chỉ đơn Đã gửi báo cáo) + Bổ sung số hóa đơn (Purchase/UpdateFph ghi ddbh, gốc chỉ ô nhập khi ddbh trống, confirm nguyên văn, backend chặn rỗng/>20 ký tự/khác tổ chức). Duyệt/thu hồi duyệt/hủy của màn PurchaseApproval gốc ở màn riêng /duyet-mua-thuoc (dot-1495): cùng ddzt nhưng nhãn màn duyệt (1 Chờ duyệt/2 Đã duyệt/3 Đã hủy) nhãn xung đột với màn này (1 Đã lưu/2 Đã gửi báo cáo/3 Đã nghiệm thu) nên giữ nhãn riêng từng màn như gốc. dot-1622: kssj/jssj gốc Purchase/Index + BillView là ô ngày sửa được, trước đây hardcode listParams — nay filter date (mặc định giữ khoảng rộng 2020-2030, xóa trắng giữ mặc định vì backend DateTime không nullable). Panel hóa đơn trước đây KHÔNG gửi fpzt: SQL GetBillStoreGridJson chỉ bỏ lọc khi fpzt='9', thiếu -> fp.fpzt=@fpzt null -> danh sách trống luôn; gốc BillView JS gửi fpzt:"9" cố định (select trạng thái bị comment) — nay listParams fpzt '9'. dot-1711: header ddbh 'Số đơn hàng', ddzt 'Trạng thái đơn hàng' đúng gốc Purchase/Index (trước 'Số đơn đặt'/'Trạng thái đơn'). dot-1869: ddzt bỏ align 'center' (mặc định left) đúng colModel Purchase/Index align 'left'; fpzt panel hóa đơn giữ nguyên (cột gốc BillView bị comment, parent quyết). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mua thuốc / Đặt hàng</h1>
      <p className="mt-1 text-sm text-slate-600">Đơn mua thuốc thật từ API gốc. Hóa đơn mua ở bảng dưới. lên sàn ngoài chưa bọc.</p>
      <ParityPanel config={{
        listEndpoint: '/api/Purchase/GetPurchaseGridJson', paged: true,
        listParams: { ddzt: 0 },
        filters: [
          { name: 'kssj', label: 'Thời gian đơn hàng từ', type: 'date', defaultValue: '2020-01-01' },
          { name: 'jssj', label: 'Đến', type: 'date', defaultValue: '2030-01-01' },
        ],
        columns: [
          { key: 'ddbh', header: 'Số đơn hàng' },
          { key: 'gysName', header: 'Nhà cung cấp' }, { key: 'ddzt', header: 'Trạng thái đơn hàng', labels: { '1': 'Đã lưu', '2': 'Đã gửi báo cáo', '3': 'Đã nghiệm thu' } },
          { key: 'CreateTime', header: 'Ngày tạo' }, { key: 'CreatorCode', header: 'Người tạo' },
        ],
        rowKey: 'cgId',
        deleteEndpoint: '/api/Purchase/PurchaseDelete', keyParam: 'cgId', keyField: 'cgId',
        deleteButtonLabel: 'Hủy bỏ', deleteNotice: 'Đã hủy bỏ đơn mua.',
        deleteLabel: 'Bạn có chắc muốn hủy bỏ đơn mua này? Chỉ hủy được đơn đang ở trạng thái Đã lưu.',
        deleteWhen: { field: 'ddzt', values: ['1'] },
        rowActions: [
          { endpoint: '/api/Purchase/PurchaseStateUpdate', label: 'Nghiệm thu', keyParam: 'cgId', keyField: 'cgId',
            fixedParams: { ddzt: 3 }, when: { field: 'ddzt', values: ['2'] },
            confirmLabel: 'Bạn có chắc muốn nghiệm thu đơn mua này? Sau nghiệm thu đơn chuyển sang Đã nghiệm thu và không thu hồi được.',
            notice: 'Đã nghiệm thu đơn mua.' },
          { endpoint: '/api/Purchase/UpdateFph', label: 'Bổ sung số hóa đơn', keyParam: 'cgId', keyField: 'cgId',
            whenEmpty: 'ddbh',
            prompt: { param: 'ddbh', label: 'Nhập số hóa đơn (tối đa 20 ký tự)', maxLength: 20 },
            confirmLabel: 'Bạn có chắc muốn đổi số hóa đơn thành {value} không?',
            notice: 'Đã bổ sung số hóa đơn.' },
        ],
        // dot-1612: gốc Purchase/Index chỉ lọc kssj/jssj, không ô tìm
        // text; API GetPurchaseGridJson không đọc keyword -> ẩn ô tìm
        // chết (trước đây gõ gì cũng không lọc).
        hideSearch: true,
        emptyTitle: 'Chưa có đơn mua',
        note: 'Danh sách gồm đơn mua mọi trạng thái trong khoảng ngày lọc; bảng trống nghĩa là chưa có đơn mua nào trong khoảng này. Nghiệm thu chỉ hiện với đơn Đã gửi báo cáo; bổ sung số hóa đơn chỉ hiện khi đơn chưa có số. Tạo đơn mua ở biểu mẫu dưới.',
      }} />
      <h2 className="mt-8 text-lg font-semibold text-slate-900">Hóa đơn mua</h2>
      <ParityPanel config={{
        listEndpoint: '/api/Purchase/GetBillStoreGridJson', paged: true,
        listParams: { fpzt: '9' },
        filters: [
          { name: 'kssj', label: 'Thời gian đơn hàng từ', type: 'date', defaultValue: '2020-01-01' },
          { name: 'jssj', label: 'Đến', type: 'date', defaultValue: '2030-01-01' },
        ],
        columns: [
          { key: 'fph', header: 'Số hóa đơn' }, { key: 'yqbm', header: 'Mã công ty dược' },
          { key: 'yqmc', header: 'Tên công ty dược' },
          { key: 'fphszje', header: 'Tổng số tiền hóa đơn bao gồm thuế', align: 'right' },
          { key: 'fpzt', header: 'Trạng thái nhập kho', align: 'center', labels: { '0': 'Chưa nhập kho', '1': 'Đã nhập kho' } }, { key: 'CreateTime', header: 'Ngày tạo' },
        ],
        rowKey: 'fph', searchPlaceholder: 'Số hóa đơn', searchParam: 'fph',
        emptyTitle: 'Chưa có hóa đơn mua',
      }} />

      <StockActionPanel config={{ title: 'Tạo đơn mua thuốc', endpoint: '/api/Purchase/SubmitPurchase',
        confirmText: 'Tạo đơn mua thuốc này?',
        note: 'Nhập thông tin đơn mua và chi tiết thuốc mua; để trống khóa đơn khi tạo mới, chỉ nhập khi sửa đơn đã có.',
        fields: [
          { name: 'entity', label: 'Thông tin đơn mua', type: 'json', required: true, placeholder: '{"gysCode":"...","ddbh":"..."}' },
          { name: 'detailList', label: 'Chi tiết thuốc mua', type: 'json', required: true, placeholder: '[{"ypCode":"...","sl":1}]' },
          { name: 'keyValue', label: 'Khóa đơn khi sửa' },
        ] }} />
    </Shell>
  );
}

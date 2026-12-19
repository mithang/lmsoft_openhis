import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { ChungTuForm } from '@/components/ChungTuForm';
import { requireOperator } from '@/lib/require-operator';
import { CHUNG_TU_COLUMNS, CHUNG_TU_DETAIL_COLUMNS, RECEIPT_DJLX_OPTIONS, RECEIPT_SHZT_OPTIONS } from '@/lib/chung-tu';

export const dynamic = 'force-dynamic';

/** chung-tu — Chứng từ kho (dot-146 dữ liệu thật; dot-160 form tạo nhiều dòng). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1658 đúng Query.cshtml gốc: txtStartDate hôm nay 00:00,
  // txtEndDate hôm nay+2 giờ (ô date + BFF jssj cuối ngày),
  // initShzt mặc định Waiting=0, có ô deliveryNo Số phiếu giao
  // hàng; trước đây ngày/shzt trống nên backend hiện mọi ngày,
  // mọi trạng thái (trừ tạm lưu) và không lọc được deliveryNo.
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Chứng từ kho', description: 'Vấn chứng từ nhập/xuất, chi tiết — đúng bản gốc (truy vấn chỉ xem; bổ sung số hóa đơn ở Duyệt/Tạm lưu). Tạo chứng từ nhiều dòng ở biểu mẫu dưới lưới.',
        action: 'ReceiptMain', fixedParams: { from: 'query' }, idField: 'crkId',
        searchFields: [
          { name: 'shzt', label: 'Trạng thái duyệt', type: 'select', defaultValue: '0', optionsEmptyLabel: '==Tất cả==', options: RECEIPT_SHZT_OPTIONS },
          { name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: today }, { name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today },
          { name: 'fph', label: 'Số hóa đơn', placeholder: 'Số hóa đơn' },
          { name: 'pdh', label: 'Số phiếu', placeholder: 'Số phiếu' },
          { name: 'djlx', label: 'Loại phiếu', type: 'select', optionsEmptyLabel: 'Tất cả', options: RECEIPT_DJLX_OPTIONS },
          { name: 'deliveryNo', label: 'Số phiếu giao hàng', placeholder: 'Số phiếu giao hàng' },
        ],
        columns: CHUNG_TU_COLUMNS,
        detailAction: 'ReceiptDetail', detailParam: 'crkId',
        detailColumns: CHUNG_TU_DETAIL_COLUMNS,
      }} />
      <ChungTuForm />
    </Shell>
  );
}

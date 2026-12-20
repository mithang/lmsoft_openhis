import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { ChungTuForm } from '@/components/ChungTuForm';
import { requireOperator } from '@/lib/require-operator';
import { CHUNG_TU_DETAIL_COLUMNS, KHO_NHAP_COLUMNS, RECEIPT_DJLX_OPTIONS, RECEIPT_SHZT_OPTIONS, herpReceiptSearchToday } from '@/lib/chung-tu';

export const dynamic = 'force-dynamic';

/** kho/nhap-kho — Nhập kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1679 đúng Query.cshtml gốc (lưới ReceiptMain from=query):
  // ngày hôm nay, shzt mặc định Waiting=0, lọc pdh/fph/deliveryNo;
  // trước ngày/shzt trống hiện mọi thời gian/mọi trạng thái.
  const today = herpReceiptSearchToday();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
 title: 'Nhập kho', description: 'Chứng từ nhập kho + lưu tạm — đúng bản gốc (lưu phiếu qua biểu mẫu chứng từ ở trang Chứng từ kho).',
 action: 'ReceiptMain',
 fixedParams: { from: 'query' }, searchFields: [{ name: 'shzt', label: 'Trạng thái duyệt', type: 'select', defaultValue: '0', optionsEmptyLabel: '==Tất cả==', options: RECEIPT_SHZT_OPTIONS }, { name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: today }, { name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today }, { name: 'fph', label: 'Số hóa đơn', placeholder: 'Số hóa đơn' }, { name: 'pdh', label: 'Số phiếu', placeholder: 'Số phiếu' }, { name: 'djlx', label: 'Loại phiếu', type: 'select', defaultValue: '1', options: RECEIPT_DJLX_OPTIONS }, { name: 'deliveryNo', label: 'Số phiếu giao hàng', placeholder: 'Số phiếu giao hàng' }], columns: KHO_NHAP_COLUMNS, detailAction: 'ReceiptDetail', detailParam: 'crkId', idField: 'crkId', detailColumns: CHUNG_TU_DETAIL_COLUMNS, toolbarActions: [{ label: 'Sinh số phiếu nhập', action: 'GenerateRkdh' }],
}} />
      <ChungTuForm initialMode="in" lockMode />
    </Shell>
  );
}

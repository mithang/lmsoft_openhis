import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { CHUNG_TU_DETAIL_COLUMNS, KHO_XUAT_TRUC_TIEP_COLUMNS, RECEIPT_DJLX_OPTIONS, RECEIPT_SHZT_OPTIONS, herpReceiptSearchToday } from '@/lib/chung-tu';

export const dynamic = 'force-dynamic';

/**
 * kho/xuat-truc-tiep — Xuất trực tiếp (dot-146: dữ liệu thật qua Herp.API
 * bọc logic gốc). dot-1381: bỏ ô lọc chết keyWord/warehouseId —
 * CrkdjSearchParamDTO/Query.cshtml gốc không có keyWord, warehouseId là
 * kho hiện tại phía server (CurrentKfId) chứ không phải lọc client;
 * thay bằng kssj/jssj thật như kho/nhap-kho|xuat-kho (BFF bọc vào param).
 */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1679 đúng Query.cshtml gốc (lưới ReceiptMain from=query):
  // ngày hôm nay, shzt mặc định Waiting=0, lọc pdh/fph/deliveryNo;
  // trước ngày/shzt trống hiện mọi thời gian/mọi trạng thái.
  const today = herpReceiptSearchToday();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
 title: 'Xuất trực tiếp', description: 'Xuất trực tiếp cho khoa — đúng bản gốc.',
 action: 'ReceiptMain',
 searchFields: [{ name: 'shzt', label: 'Trạng thái duyệt', type: 'select', defaultValue: '0', optionsEmptyLabel: '==Tất cả==', options: RECEIPT_SHZT_OPTIONS }, { name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: today }, { name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today }, { name: 'fph', label: 'Số hóa đơn', placeholder: 'Số hóa đơn' }, { name: 'pdh', label: 'Số phiếu', placeholder: 'Số phiếu' }, { name: 'djlx', label: 'Loại phiếu', type: 'select', defaultValue: '3', options: RECEIPT_DJLX_OPTIONS }, { name: 'deliveryNo', label: 'Số phiếu giao hàng', placeholder: 'Số phiếu giao hàng' }],
 fixedParams: { from: 'query' }, columns: KHO_XUAT_TRUC_TIEP_COLUMNS, detailAction: 'ReceiptDetail', detailParam: 'crkId', idField: 'crkId', detailColumns: CHUNG_TU_DETAIL_COLUMNS, toolbarActions: [{ label: 'Sinh số phiếu xuất trực tiếp', action: 'NewZjckdh' }],
}} />
    </Shell>
  );
}

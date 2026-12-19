import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { ChungTuForm } from '@/components/ChungTuForm';
import { requireOperator } from '@/lib/require-operator';
import { CHUNG_TU_DETAIL_COLUMNS, KHO_NHAP_COLUMNS, RECEIPT_DJLX_OPTIONS } from '@/lib/chung-tu';

export const dynamic = 'force-dynamic';

/** kho/nhap-kho — Nhập kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
 title: 'Nhập kho', description: 'Chứng từ nhập kho + lưu tạm — đúng bản gốc (lưu phiếu qua biểu mẫu chứng từ ở trang Chứng từ kho).',
 action: 'ReceiptMain',
 fixedParams: { from: 'query' }, searchFields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }, { name: 'djlx', label: 'Loại phiếu', type: 'select', defaultValue: '1', options: RECEIPT_DJLX_OPTIONS }], columns: KHO_NHAP_COLUMNS, detailAction: 'ReceiptDetail', detailParam: 'crkId', detailColumns: CHUNG_TU_DETAIL_COLUMNS, toolbarActions: [{ label: 'Sinh số phiếu nhập', action: 'GenerateRkdh' }],
}} />
      <ChungTuForm initialMode="in" lockMode />
    </Shell>
  );
}

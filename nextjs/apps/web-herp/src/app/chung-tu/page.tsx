import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** chung-tu — Chứng từ kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Chứng từ kho', description: 'Truy vấn chứng từ nhập/xuất, chi tiết, cập nhật số hóa đơn — đúng OutOrInStorageBillController gốc.',
        action: 'ReceiptMain', fixedParams: { from: 'query' },
        searchFields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }, { name: 'djh', label: 'Số chứng từ' }],
        detailAction: 'ReceiptDetail', detailParam: 'crkId',
        rowActions: [{ label: 'Cập nhật số hóa đơn', action: 'UpdateReceiptFph', params: { crkmxId: 'Id' }, promptField: { name: 'fph', label: 'Số hóa đơn' } }],
      }} />
    </Shell>
  );
}

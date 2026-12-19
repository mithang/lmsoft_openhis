import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { CHUNG_TU_DETAIL_COLUMNS, CHUNG_TU_TEMPORARY_COLUMNS } from '@/lib/chung-tu';

export const dynamic = 'force-dynamic';

/** chung-tu/tam-luu — Chứng từ tạm lưu (dot-146; dot-160 xóa tạm lưu đúng MyTemporaryCrkdj gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Chứng từ tạm lưu', description: 'Chứng từ của tôi đang tạm lưu, xóa tạm lưu — đúng bản gốc.',
        action: 'ReceiptMain', fixedParams: { from: 'temporary' }, idField: 'crkId',
        columns: CHUNG_TU_TEMPORARY_COLUMNS,
        detailAction: 'ReceiptDetail', detailParam: 'crkId',
        detailColumns: CHUNG_TU_DETAIL_COLUMNS,
        detailRowActions: [{
          label: 'Cập nhật số hóa đơn', action: 'UpdateReceiptFph',
          params: { crkmxId: 'crkmxId' },
          promptField: { name: 'fph', label: 'Số hóa đơn', required: true },
          visibleWhenEmptyField: 'fph',
        }],
        rowActions: [{
          label: 'Xóa tạm lưu', action: 'DeleteTemporaryCrkdj',
          nestedParams: { key: 'dto', params: { djId: 'crkId', djlx: 'djlx', shzt: '=' }, numberParams: ['djId', 'djlx'] },
          confirm: 'Xóa chứng từ tạm lưu này?',
        }],
      }} />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** chung-tu/tam-luu — Chứng từ tạm lưu (dot-146; dot-160 xóa tạm lưu đúng MyTemporaryCrkdj gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Chứng từ tạm lưu', description: 'Chứng từ của tôi đang tạm lưu, xóa tạm lưu — đúng bản gốc.',
        action: 'ReceiptMain', fixedParams: { from: 'temporary' }, idField: 'crkId',
        detailAction: 'ReceiptDetail', detailParam: 'crkId',
        detailColumns: [
          { key: 'lbmc', label: 'Loại' }, { key: 'wzmc', label: 'Tên vật tư' },
          { key: 'slStr', label: 'Số lượng' }, { key: 'ljze', label: 'Tổng giá bán lẻ' },
          { key: 'jjze', label: 'Tổng giá nhập' }, { key: 'jxcj', label: 'Chênh lệch giá nhập-bán' },
          { key: 'gg', label: 'Quy cách' }, { key: 'ph', label: 'Số lô' },
          { key: 'pc', label: 'Số mẻ' }, { key: 'fph', label: 'Số hóa đơn' },
          { key: 'sccj', label: 'Nhà sản xuất' },
        ],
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

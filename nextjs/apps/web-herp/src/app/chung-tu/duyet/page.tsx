import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * chung-tu/duyet — Duyệt chứng từ (dot-146 dữ liệu thật; dot-160 nút
 * duyệt/không đạt/hủy/trả lại đúng Approval.cshtml gốc: F6 shzt=1,
 * F7 shzt=2, F8 shzt=3, F9 BackToTemporary; payload dto BillApprovalDTO
 * {djId=crkId, djlx, shzt}).
 */
export default async function Page() {
  const operator = await requireOperator();
  const approval = (label: string, shzt: string) => ({
    label,
    action: 'ReceiptApproval',
    nestedParams: {
      key: 'dto',
      params: { djId: 'crkId', djlx: 'djlx', shzt: `=${shzt}` },
      numberParams: ['djId', 'djlx'],
    },
    confirm: `${label} chứng từ này?`,
  });
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Duyệt chứng từ', description: 'Duyệt/từ chối/hủy/trả lại chứng từ nhập/xuất chờ duyệt — đúng bản gốc.',
        action: 'ReceiptMain', fixedParams: { from: 'approval' }, idField: 'crkId',
        searchFields: [
          { name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' },
          { name: 'pdh', label: 'Số phiếu' }, { name: 'fph', label: 'Số hóa đơn' },
        ],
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
        rowActions: [
          approval('Duyệt', '1'),
          approval('Không đạt', '2'),
          approval('Hủy chứng từ', '3'),
          { label: 'Trả lại đơn', action: 'BackToTemporary', params: { crkId: 'crkId' }, confirm: 'Trả chứng từ về lưu tạm?' },
        ],
      }} />
    </Shell>
  );
}

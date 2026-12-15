import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** chung-tu/duyet — Duyệt chứng từ (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Duyệt chứng từ', description: 'Duyệt/từ chối chứng từ nhập/xuất chờ duyệt — đúng OutOrInStorageBillController.Approval gốc.',
        action: 'ReceiptMain', fixedParams: { from: 'approval' },
        searchFields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
        detailAction: 'ReceiptDetail', detailParam: 'crkId',
        note: 'Duyệt chứng từ cần payload dto đầy đủ như gốc (BillApprovalDTO); nút dưới gửi dto tối thiểu theo dòng — backend kiểm tra và trả lỗi thật nếu thiếu trường.',
      }} />
    </Shell>
  );
}

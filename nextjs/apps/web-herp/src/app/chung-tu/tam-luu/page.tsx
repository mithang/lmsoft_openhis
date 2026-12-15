import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** chung-tu/tam-luu — Chứng từ tạm lưu (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Chứng từ tạm lưu', description: 'Chứng từ của tôi đang tạm lưu, xóa tạm lưu — đúng MyTemporaryCrkdj gốc.',
        action: 'ReceiptMain', fixedParams: { from: 'temporary' },
        detailAction: 'ReceiptDetail', detailParam: 'crkId',
      }} />
    </Shell>
  );
}

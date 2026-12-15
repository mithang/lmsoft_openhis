import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** mua-hang/tra-cuu — Tra cứu mua hàng (YY) (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Tra cứu mua hàng (YY)', description: 'Tra cứu YY151/152/154/155/157/158/159/160/161/162/164 — đúng PurchaseController QueryYY* gốc. Chọn mã YY rồi tìm.',
        action: 'YyQuery', paged: false,
        searchFields: [{ name: 'yy', label: 'Mã tra cứu YY', type: 'select', options: ['151','152','154','155','157','158','159','160','161','162','164'].map((v) => ({ value: v, label: 'YY' + v })) }, { name: 'qybm', label: 'Mã doanh nghiệp' }],
      }} />
    </Shell>
  );
}

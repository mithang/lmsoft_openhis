import { Shell } from '@/components/Shell';
import { YyQueryView } from '@/components/YyQueryView';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * mua-hang/tra-cuu — Tra cứu mua hàng YY động (dot-1467): 9 mã chọn
 * trực tiếp đúng 9 view QueryYY* gốc, YY155/YY158 là chi tiết của
 * YY154/YY157; ô tìm/cột/formatter/guard theo từng mã, BFF bọc
 * điều kiện vào `main` đúng YyQueryRequest.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <YyQueryView />
    </Shell>
  );
}

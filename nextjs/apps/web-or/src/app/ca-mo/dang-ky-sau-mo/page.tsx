import { Shell } from '@/components/Shell';
import { operatorShellText } from '@/lib/or-lookup';
import { requireOperator } from '@/lib/require-operator';
import { CaMoDangKySauMoClient } from './Client';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operatorShellText(operator.userCode, operator.userName)}>
      <CaMoDangKySauMoClient />
    </Shell>
  );
}

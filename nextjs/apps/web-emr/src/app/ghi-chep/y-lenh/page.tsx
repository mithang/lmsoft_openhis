import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /ghi-chep/y-lenh — Y lệnh.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function YZFormPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-orders');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Y lệnh</h1>
      <p className="mt-1 text-sm text-slate-600">
        Y lệnh của bệnh nhân (YZForm / AdviceGridView): y lệnh dài hạn, y lệnh tạm thời, trạng thái thực hiện.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

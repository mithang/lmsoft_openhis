import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/phi — Thông tin phí.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function FeeInfoPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-homepage');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông tin phí</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thông tin phí điều trị trên trang bìa (MainFeeInfo / GetFormJsonFee): viện phí theo khoản mục.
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

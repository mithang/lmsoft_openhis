import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/phi-bao-hiem — Thông tin phí bảo hiểm.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function FYInfoPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-homepage');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông tin phí bảo hiểm</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thông tin phí bảo hiểm y tế trên trang bìa (MainFYInfo): đối tượng BHYT, mức hưởng, số tiền BHYT chi trả.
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

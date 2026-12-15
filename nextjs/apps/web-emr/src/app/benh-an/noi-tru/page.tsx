import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/noi-tru — Thông tin nội trú.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ZyInfoPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-homepage');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông tin nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thông tin nội trú của bệnh nhân (MainZyInfo): khoa, giường, ngày vào/ra viện, bác sĩ điều trị.
      </p>
      <BridgePanel route="/benh-an/noi-tru" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /quan-ly-benh-an/hieu-luc — Hiệu lực bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function YXFHPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-mgmt');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hiệu lực bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách bệnh án theo hiệu lực (YXFHlist / Getyxfhlist): bệnh án còn hiệu lực / đã hết hiệu lực.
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

import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /quan-ly-benh-an/chan-doan — Chẩn đoán (quản lý bệnh án).
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function BlctglDiagPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-mgmt');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chẩn đoán (quản lý bệnh án)</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách chẩn đoán trong quản lý bệnh án (DiagList / ShowDiagList / GetDiagnosisList).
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

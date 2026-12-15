import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/danh-sach — Danh sách bệnh án của bệnh nhân.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function PatMedRecordListPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-patients');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh sách bệnh án của bệnh nhân</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách bệnh án của một bệnh nhân (PatMedRecordList / GetMedRecordTree): cây bệnh án theo loại (bllx) và lượt điều trị.
      </p>
      <BridgePanel route="/benh-an/danh-sach" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

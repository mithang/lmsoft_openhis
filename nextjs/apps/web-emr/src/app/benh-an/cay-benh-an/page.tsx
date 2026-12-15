import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/cay-benh-an — Cây bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function MedRecordTreePage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-patients');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cây bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cây bệnh án (MedRecordTreeEdit / MedRecordTreeEditV2): cấu trúc cây các văn bản bệnh án theo loại bệnh án, chọn để soạn / xem.
      </p>
      <BridgePanel route="/benh-an/cay-benh-an" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

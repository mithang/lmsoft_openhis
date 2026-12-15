import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /ghi-chep/bac-si — Bác sĩ ghi chép.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function DoctorPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-record');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bác sĩ ghi chép</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bác sĩ ghi chép (MedicalRecord/Doctor): danh sách bác sĩ phụ trách ghi chép lâm sàng của bệnh án.
      </p>
      <BridgePanel route="/ghi-chep/bac-si" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

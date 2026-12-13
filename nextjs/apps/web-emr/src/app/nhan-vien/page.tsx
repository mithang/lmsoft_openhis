import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /nhan-vien — Nhân viên.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function StaffPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-staff');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhân viên</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhân viên EMR (SysStaff/Selector): chọn nhân viên ký bệnh án (bác sĩ, điều dưỡng) theo khoa / chức vụ.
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

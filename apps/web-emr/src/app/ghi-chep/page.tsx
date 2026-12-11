import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /ghi-chep — Ghi chép lâm sàng.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function RecordListPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-record');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ghi chép lâm sàng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách ghi chép lâm sàng của bệnh án (MedicalRecord/RecordList): diễn biến bệnh, khám lâm sàng, hội chẩn — theo pattern Epic: encounter 1 trang, sticky header bệnh nhân, ghi chép đã ký thì khóa.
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

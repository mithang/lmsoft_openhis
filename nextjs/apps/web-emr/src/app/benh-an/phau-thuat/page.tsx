import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/phau-thuat — Phẫu thuật.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function OpListPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-homepage');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phẫu thuật</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách phẫu thuật của bệnh án (MainOplist / GetOpGridList): tên phẫu thuật, bác sĩ mổ, ngày mổ — lưu qua SubmitOpList.
      </p>
      <BridgePanel route="/benh-an/phau-thuat" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/thong-tin — Thông tin bệnh nhân.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function PatInfoPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-homepage');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông tin bệnh nhân</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thông tin cơ bản của bệnh nhân trên trang bìa (MainPatInfo): họ tên, tuổi, giới, khoa, giường, chẩn đoán vào viện.
      </p>
      <BridgePanel route="/benh-an/thong-tin" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

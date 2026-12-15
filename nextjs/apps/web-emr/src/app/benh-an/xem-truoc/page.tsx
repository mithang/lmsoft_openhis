import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/xem-truoc — Xem trước trang bìa.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function HomePagePreviewPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-homepage');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem trước trang bìa</h1>
      <p className="mt-1 text-sm text-slate-600">
        Xem trước trang bìa bệnh án trước khi in / nộp (MainPreView).
      </p>
      <BridgePanel route="/benh-an/xem-truoc" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

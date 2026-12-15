import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /ghi-chep/xem-truoc — Xem trước ghi chép.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function RecordPreviewPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-record');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem trước ghi chép</h1>
      <p className="mt-1 text-sm text-slate-600">
        Xem trước ghi chép lâm sàng (PreView / PreViewEdit) trước khi ký duyệt.
      </p>
      <BridgePanel route="/ghi-chep/xem-truoc" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

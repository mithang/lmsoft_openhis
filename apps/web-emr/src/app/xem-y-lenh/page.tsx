import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /xem-y-lenh — Xem trước y lệnh.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function YzPreViewPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-orders');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem trước y lệnh</h1>
      <p className="mt-1 text-sm text-slate-600">
        Xem trước y lệnh nội trú (YzPreView): y lệnh dài hạn (GetZyCqYzData), y lệnh tạm thời (GetZyLsYzData), thông tin nhập viện (GetInpatInfo), dữ liệu điều dưỡng (GetHljldData). Bản xem qua DCWriter (MoreHandleDCWriterServicePage) là HARD-BAN.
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

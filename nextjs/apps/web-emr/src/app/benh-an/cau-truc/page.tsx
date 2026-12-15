import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/cau-truc — Cấu trúc bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function BljghPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-structure');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấu trúc bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cấu trúc bệnh án (Bljgh): danh mục yếu tố / bảng cấu trúc của bệnh án (GetElementTree, GetTableColumnList, GetBlTable) — nền cho trình soạn ghi chép.
      </p>
      <BridgePanel route="/benh-an/cau-truc" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

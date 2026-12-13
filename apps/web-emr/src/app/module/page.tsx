import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /module — Module hệ thống.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ModulePage() {
  const operator = await requireOperator();
  const blocked = findBlocked('menu');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Module hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Module hệ thống EMR (SysModule/Index, Form). Gốc .NET là stub trả SysManageNotice — menu/module thật cần GetMenuList (JWT). Trang này hiển thị trạng thái chặn thật.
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

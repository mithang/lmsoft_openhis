import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /nhat-ky — Nhật ký hệ thống.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function LogPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-log');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhật ký hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhật ký hệ thống EMR (SysLog/Index). Gốc .NET là stub trả SysManageNotice — nhật ký thật nằm ở DB Newtouch_EMR, chỉ EMR Web 5235 đọc được.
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

import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc — Danh mục dùng chung.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function CommonPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-basedata');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục dùng chung</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục dùng chung của EMR (Common): loại bệnh án (Bllx), bác sĩ (Ys), chẩn đoán, phẫu thuật, gây mê, khoa, khu nội trú, dân tộc, quốc tịch, chức vụ — nền cho mọi form bệnh án.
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

import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc/bac-si — Bác sĩ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function BlysPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-basedata');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bác sĩ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục bác sĩ (Blys/YSList / GetYsTree): cây bác sĩ theo khoa, nguồn dữ liệu (GetDataSourceList). Nút “Tạo mô tả nguồn dữ liệu” (toCS) là HARD-BAN — ghi file xuống đĩa máy chủ, không có trong trang này.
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

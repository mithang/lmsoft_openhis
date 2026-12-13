import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /vai-tro — Vai trò.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function RolePage() {
  const operator = await requireOperator();
  const blocked = findBlocked('user-info');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vai trò</h1>
      <p className="mt-1 text-sm text-slate-600">
        Vai trò người dùng EMR (SysRole/Index, Form). Gốc .NET là stub trả SysManageNotice — vai trò thật cần GetUserInfo / BuildLoginStatusOpr (JWT). Trang này gộp danh sách + form vai trò, hiển thị trạng thái chặn thật.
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

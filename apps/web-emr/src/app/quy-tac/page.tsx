import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /quy-tac — Quy tắc bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function RulesPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-rules');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quy tắc bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Quy tắc bệnh án (MedicalRules): cây loại bệnh án (GetBllxTree), danh sách quy tắc kiểm tra (GetRulesList), chi tiết mục quy tắc (GetItemMXData).
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc của GetRulesList (bllx, keyword). Bấm “Tìm quy tắc” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[{ name: 'bllx', label: 'Loại bệnh án (bllx)', placeholder: 'Mã loại bệnh án' }, { name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Từ khóa tìm quy tắc' }]}
        submitLabel='Tìm quy tắc'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

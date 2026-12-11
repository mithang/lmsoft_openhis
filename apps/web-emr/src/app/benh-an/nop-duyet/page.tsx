import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/nop-duyet — Nộp duyệt bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function CommitPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-patients');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nộp duyệt bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nộp duyệt bệnh án (CommitShow / CommitPatMedRecord): nộp bệnh án đã hoàn thành để kiểm tra chất lượng; trả lại bằng BackPatMedRecord, cập nhật trạng thái kế hoạch bằng UpdatePlanStu.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form đúng trường gốc của CommitPatMedRecord (zyh, blh). Bấm “Nộp bệnh án” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không nộp giả.'
        fields={[{ name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' }, { name: 'blh', label: 'Số bệnh án (blh)', placeholder: 'Số bệnh án nộp duyệt' }]}
        submitLabel='Nộp bệnh án'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/them-mrqc — Thêm vào kiểm soát chất lượng.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function MrqcAddPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-patients');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thêm vào kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thêm bệnh án vào kiểm soát chất lượng hồ sơ (MrqcAdd / GetMrqcScore): chuyển bệnh án sang portal MRQC chấm điểm, xem điểm QC của bệnh án.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form đúng trường gốc của MrqcAdd (zyh, blh). Bấm “Thêm vào QC” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không thêm giả.'
        fields={[{ name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' }, { name: 'blh', label: 'Số bệnh án (blh)', placeholder: 'Số bệnh án thêm vào QC' }]}
        submitLabel='Thêm vào QC'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

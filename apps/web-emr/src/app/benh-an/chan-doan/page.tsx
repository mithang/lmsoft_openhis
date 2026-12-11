import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/chan-doan — Chẩn đoán.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function DiagPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-homepage');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chẩn đoán</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách chẩn đoán của bệnh án (MainDiag / GetZdGridList): chẩn đoán chính, chẩn đoán kèm, mã ICD — lưu qua SubmitZdList.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form đúng trường gốc của SubmitZdList (zyh, zdmc). Bấm “Lưu chẩn đoán” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[{ name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' }, { name: 'zdmc', label: 'Tên chẩn đoán (zdmc)', placeholder: 'Tên chẩn đoán' }]}
        submitLabel='Lưu chẩn đoán'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

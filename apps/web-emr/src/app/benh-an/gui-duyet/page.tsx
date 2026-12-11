import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/gui-duyet — Gửi duyệt bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ApplySendPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-patients');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Gửi duyệt bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Gửi duyệt bệnh án (MedicalApplySend). Lưu ý LOOP-1000 K17-D1: 2 nhãn bị clipped trên user-code lines — deferred, chưa sửa ở vòng này.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form đúng trường gốc của MedicalApplySend (zyh, blh). Bấm “Gửi duyệt” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không gửi giả.'
        fields={[{ name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' }, { name: 'blh', label: 'Số bệnh án (blh)', placeholder: 'Số bệnh án gửi duyệt' }]}
        submitLabel='Gửi duyệt'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

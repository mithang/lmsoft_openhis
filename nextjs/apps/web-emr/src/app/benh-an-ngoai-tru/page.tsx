import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an-ngoai-tru — Bệnh án ngoại trú.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function OutpatientPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-outpatient');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bệnh án ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bệnh án ngoại trú (Outpatient): danh sách bệnh nhân ngoại trú và cây bệnh án ngoại trú (MedRecordTreeEditJson / GetMedRecordTree).
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc của Outpatient/PatList (zyh, xm). Bấm “Tìm bệnh án ngoại trú” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[{ name: 'zyh', label: 'Số khám (zyh)', placeholder: 'Số khám ngoại trú' }, { name: 'xm', label: 'Họ tên (xm)', placeholder: 'Họ tên bệnh nhân' }]}
        submitLabel='Tìm bệnh án ngoại trú'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}

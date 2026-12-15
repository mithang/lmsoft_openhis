import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { CisWriteForm } from '@/components/CisWriteForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /truyen-dich — Truyền dịch / Tiêm.
 * Gốc .NET: InfusionController (18 action: Injection, StartInfusion, EndInfusion, SyncSettRpDetail…)
 */
export default async function TruyenDichPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Truyền dịch / Tiêm</h1>
      <p className="mt-1 text-sm text-slate-600">Truyền dịch ngoại trú (PatientListQuery, StartInfusion, EndInfusion, PrintBottleLabel): bắt đầu/kết thúc truyền, in nhãn chai. Đồng bộ chi tiết toa qua Sett.API (SyncSettRpDetail) nên phần đó chặn JWT.</p>
      <CisWorkspace slug="truyen-dich" />
      <CisWriteForm slug="truyen-dich" />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-dien-phu — Từ điển phụ / Bộ phận cơ thể.
 * Gốc .NET: AuxiliaryDictionaryController (5 action) + UsageLinkageController (4) + BodyPartsController (11) + DoctorRemarkController (4)
 */
export default async function TuDienPhuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Từ điển phụ / Bộ phận cơ thể</h1>
      <p className="mt-1 text-sm text-slate-600">Từ điển phụ (AuxiliaryDictionary), liên kết cách dùng (UsageLinkage), bộ phận cơ thể (BodyParts), ghi chú bác sĩ (DoctorRemark).</p>
      <CisWorkspace slug="tu-dien-phu" />
    </Shell>
  );
}

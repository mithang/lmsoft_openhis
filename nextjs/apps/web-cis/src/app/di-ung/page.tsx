import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { CisWriteForm } from '@/components/CisWriteForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /di-ung — Dị ứng thuốc.
 * Gốc .NET: AllergyController (13 action: OutHosAllergyManage, InHosAllergyManage, SaveAllergyInfo…)
 */
export default async function DiUngPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Dị ứng thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Quản lý dị ứng (SaveAllergyInfo): dị ứng ngoại trú (GetMzPatientListJson) và nội trú (GetZyPatientListJson), thuốc kháng sinh liên quan (GetKssYpListJson). Dữ liệu dị ứng thật ở workspace bên dưới (dot-148); ghi dị ứng qua form ghi (dot-149).</p>
      <CisWorkspace slug="di-ung" />
      <CisWriteForm slug="di-ung" />
    </Shell>
  );
}

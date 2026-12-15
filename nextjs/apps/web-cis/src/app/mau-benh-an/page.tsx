import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mau-benh-an — Mẫu bệnh án / Mẫu chẩn đoán.
 * Gốc .NET: MRecordTemplateController (4 action) + DiagnosticTemplateController (kế thừa Index/Form)
 */
export default async function MauBenhAnPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mẫu bệnh án / Mẫu chẩn đoán</h1>
      <p className="mt-1 text-sm text-slate-600">Mẫu bệnh án (MRecordTemplate) và mẫu chẩn đoán (DiagnosticTemplate — chỉ kế thừa Index/Form): tra cứu, áp dụng mẫu.</p>
      <CisWorkspace slug="mau-benh-an" />
    </Shell>
  );
}

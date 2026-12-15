import { Shell } from '@/components/Shell';
import { ParityReport } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo bệnh viện</h1>
      <p className="mt-1 text-sm text-slate-600">Thống kê bệnh viện từ dữ liệu gốc mr_basy thay iframe report server (MrHospitalReport/getOrgId + ReportStats).</p>
      <ParityReport report="hospital" groupLabel="Khoa ra viện" />
    </Shell>
  );
}

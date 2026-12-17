import { Shell } from '@/components/Shell';
import { ParityReport } from '@/components/MrmsParity';
import { PrintButton } from '@/components/PrintButton';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">In trang đầu bệnh án (dữ liệu gốc)</h1>
      <p className="mt-1 text-sm text-slate-600">In trang đầu bệnh án (dữ liệu gốc): thống kê dữ liệu gốc thay iframe report server chưa cấu hình.</p>
      <PrintButton label="In trang đầu bệnh án" />
      <ParityReport report="homepage" groupLabel="Chất lượng bệnh án" />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { ReportView } from '@/components/EmrAdminViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const operator = await requireOperator();
  const sp = await searchParams;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem trước trang bìa bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Bản xem trước trang bìa BASY render từ GetBasyReportData, in được.</p>
      <ReportView initialZyh={sp.zyh ?? ''} />
    </Shell>
  );
}

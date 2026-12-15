import { Shell } from '@/components/Shell';
import { HomeRecordView } from '@/components/EmrRecordViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-144 parity — dữ liệu thật Manage 8016, xem lib/emr-record.ts. */
export default async function TrangBiaPage({ searchParams }: { searchParams: Promise<{ zyh?: string }> }) {
  const operator = await requireOperator();
  const zyh = (await searchParams).zyh ?? '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trang bìa bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">MRHomePageController — trang bìa BASY theo số nhập viện (MedicalHomeRecord). Chưa có trang bìa thì hiển thị rỗng trung thực.</p>
      <HomeRecordView initialZyh={zyh} />
    </Shell>
  );
}

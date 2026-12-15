import { Shell } from '@/components/Shell';
import { TreeView } from '@/components/EmrRecordViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-144 parity — dữ liệu thật Manage 8016, xem lib/emr-record.ts. */
export default async function CayBenhAnPage({ searchParams }: { searchParams: Promise<{ zyh?: string }> }) {
  const operator = await requireOperator();
  const zyh = (await searchParams).zyh ?? '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cây bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Cây văn bản bệnh án của bệnh nhân (MedicalCenterBlwsTree): nhóm văn bản và văn bản đã ghi thật.</p>
      <TreeView initialZyh={zyh} />
    </Shell>
  );
}

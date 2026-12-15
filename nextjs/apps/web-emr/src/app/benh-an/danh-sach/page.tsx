import { Shell } from '@/components/Shell';
import { TreeView } from '@/components/EmrRecordViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-144 parity — dữ liệu thật Manage 8016, xem lib/emr-record.ts. */
export default async function DanhSachPage({ searchParams }: { searchParams: Promise<{ zyh?: string }> }) {
  const operator = await requireOperator();
  const zyh = (await searchParams).zyh ?? '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh sách văn bản bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Các văn bản đã ghi trong bệnh án của bệnh nhân (MedicalCenterBlwsTree, chỉ nút văn bản thật).</p>
      <TreeView initialZyh={zyh} docsOnly />
    </Shell>
  );
}

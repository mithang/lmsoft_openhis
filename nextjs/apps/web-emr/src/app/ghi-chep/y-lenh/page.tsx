import { Shell } from '@/components/Shell';
import { AdviceView } from '@/components/EmrRecordViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const operator = await requireOperator();
  const sp = await searchParams;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Y lệnh bệnh nhân</h1>
      <p className="mt-1 text-sm text-slate-600">Y lệnh thật theo số nhập viện (GetAdvice) kèm kết quả xét nghiệm LIS và chẩn đoán hình ảnh PACS.</p>
      <AdviceView initialZyh={sp.zyh ?? ''} />
    </Shell>
  );
}

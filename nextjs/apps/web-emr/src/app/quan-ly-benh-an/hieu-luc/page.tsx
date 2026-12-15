import { Shell } from '@/components/Shell';
import { BlctglView } from '@/components/EmrAdminViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hiệu lực / quyền danh mục bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Cây danh mục Blctgl theo quyền (qx); sửa hiệu lực/quyền qua trường mlqx của mục.</p>
      <BlctglView mode="hieu-luc" />
    </Shell>
  );
}

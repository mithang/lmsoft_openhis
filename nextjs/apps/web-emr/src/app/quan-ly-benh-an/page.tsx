import { Shell } from '@/components/Shell';
import { BlctglView } from '@/components/EmrAdminViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý bệnh án (Blctgl)</h1>
      <p className="mt-1 text-sm text-slate-600">Cây danh mục quản lý bệnh án + chẩn đoán thật, thêm/sửa/xóa mục danh mục.</p>
      <BlctglView mode="main" />
    </Shell>
  );
}

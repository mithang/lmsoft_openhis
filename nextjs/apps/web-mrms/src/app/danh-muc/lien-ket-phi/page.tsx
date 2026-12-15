import { Shell } from '@/components/Shell';
import { ParityGrid } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Liên kết phí trang đầu</h1>
      <p className="mt-1 text-sm text-slate-600">Quan hệ loại phí ↔ khoản thu thật (MrFeeRel/GetPagintionList, GetFeeSel); lưu quan hệ (Save).</p>
      <ParityGrid endpoint="/api/MrFeeRel/GetPagintionList" columns={[]} filters={[{"name": "keyword", "label": "Từ khóa"}, {"name": "code", "label": "Mã loại phí"}]} note="" />
      <ParityGrid endpoint="/api/MrFeeRel/GetFeeSel" columns={[]} filters={[]} note="" />
    </Shell>
  );
}

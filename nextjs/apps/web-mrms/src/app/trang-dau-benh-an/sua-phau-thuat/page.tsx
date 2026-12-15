import { Shell } from '@/components/Shell';
import { ParityGrid } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Sửa phẫu thuật trang đầu</h1>
      <p className="mt-1 text-sm text-slate-600">Sửa danh sách phẫu thuật của trang đầu (GetOpGridList + SubmitOpList).</p>
      <ParityGrid endpoint="/api/MainRecord/GetOpGridList" columns={[]} filters={[{"name": "bah", "label": "Số lưu trữ"}, {"name": "zyh", "label": "Số nhập viện"}]} note="" />
    </Shell>
  );
}

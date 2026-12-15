import { Shell } from '@/components/Shell';
import { ParityGrid } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem trước trang đầu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Xem trước dữ liệu trang đầu (MainRecord/GetFormJson); mẫu in report server chưa cấu hình nên hiển thị dữ liệu gốc.</p>
      <ParityGrid endpoint="/api/MainRecord/GetFormJson" columns={[]} filters={[{"name": "keyValue", "label": "Id trang đầu"}, {"name": "zyh", "label": "Số nhập viện"}]} note="" />
    </Shell>
  );
}

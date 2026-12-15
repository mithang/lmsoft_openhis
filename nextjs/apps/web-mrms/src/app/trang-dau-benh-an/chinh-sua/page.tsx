import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chỉnh sửa trang đầu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Lưu thông tin cơ bản trang đầu (MainRecord/SubmitPatBasic) và lưu gộp chẩn đoán/phẫu thuật (SubmitMR).</p>
      <ParityGrid endpoint="/api/MainRecord/GetFormJson" columns={[]} filters={[{"name": "keyValue", "label": "Id trang đầu"}, {"name": "zyh", "label": "Số nhập viện"}]} note="" />
      <ParityWriteForm title="Lưu thông tin cơ bản (SubmitPatBasic)" endpoint="/api/MainRecord/SubmitPatBasic"
        submitLabel="Lưu thông tin cơ bản"
        fields={[{name:'keyValue',label:'Id trang đầu'},{name:'XM',label:'Họ tên'},{name:'BAH',label:'Số lưu trữ'},{name:'zyhArchive',label:'Số nhập viện'}]}
        wrapKind="patbasic" />
    </Shell>
  );
}

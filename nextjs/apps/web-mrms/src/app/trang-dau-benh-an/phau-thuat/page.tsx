import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phẫu thuật trang đầu</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách phẫu thuật (MainRecord/GetOpGridList) và lưu phẫu thuật (SubmitOpList).</p>
      <ParityGrid endpoint="/api/MainRecord/GetOpGridList" columns={[]} filters={[{"name": "bah", "label": "Số lưu trữ"}, {"name": "zyh", "label": "Số nhập viện"}]} note="" />
      <ParityWriteForm title="Lưu một phẫu thuật (SubmitOpList)" endpoint="/api/MainRecord/SubmitOpList"
        submitLabel="Lưu phẫu thuật"
        fields={[{name:'bah',label:'Số lưu trữ'},{name:'ssjczmc',label:'Tên phẫu thuật'},{name:'ssjczbm',label:'Mã phẫu thuật'}]}
        wrapKind="op" />
    </Shell>
  );
}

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
      <p className="mt-1 text-sm text-slate-600">Danh sách phẫu thuật và lưu phẫu thuật.</p>
      <ParityGrid endpoint="/api/MainRecord/GetOpGridList" columns={[]} filters={[{"name": "bah", "label": "Số bệnh án"}, {"name": "zyh", "label": "Số nội trú"}]} note="" />
      <ParityWriteForm title="Lưu một phẫu thuật" endpoint="/api/MainRecord/SubmitOpList"
        submitLabel="Lưu phẫu thuật"
        fields={[{name:'zyh',label:'Số nội trú',required:true},{name:'bah',label:'Số bệnh án',required:true},{name:'ssjczmc',label:'Tên phẫu thuật và thủ thuật',required:true},{name:'ssjczbm',label:'Phẫu thuật và Mã thủ thuật',required:true},{name:'ssjczrq',label:'Ngày phẫu thuật và thủ thuật',type:'date',required:true},{name:'sz',label:'Mã bác sĩ phẫu thuật chính (SZ)',required:true}]}
        wrapKind="op" />
    </Shell>
  );
}

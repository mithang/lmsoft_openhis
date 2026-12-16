import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem trước bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Cây văn bản bệnh án thật (Record/GetMedRecordTree) theo số nhập viện; toàn văn DCWriter ActiveX không khả dụng trên .NET Core — backend trả lỗi tường minh ở PreView.</p>
      <ParityGrid endpoint="/api/Record/GetMedRecordTree" columns={[]} filters={[{"name": "zyh", "label": "Số nhập viện"}]} note="" />
      <ParityWriteForm title="Khóa / mở khóa văn bản (LockRecord)" endpoint="/api/Record/LockRecord"
        submitLabel="Khóa/mở khóa"
        fields={[{name:'blid',label:'Id văn bản',required:true},{name:'bllx',label:'Loại văn bản',required:true},{name:'isToLock',label:'1 khóa / 2 mở khóa',type:'number',required:true}]}
        wrapKind="lock" />
    </Shell>
  );
}

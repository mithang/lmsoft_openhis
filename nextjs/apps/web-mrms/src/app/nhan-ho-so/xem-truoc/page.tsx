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
        fields={[{name:'blid',label:'Id văn bản',required:true},{name:'bllx',label:'Loại văn bản',required:true,options:[{value:'',label:'— Chọn loại văn bản —'},{value:'1',label:'1 — Bệnh án nội trú'},{value:'2',label:'2 — Hồ sơ diễn biến bệnh'},{value:'3',label:'3 — Văn bản y tế'},{value:'4',label:'4 — Hồ sơ điều dưỡng'},{value:'5',label:'5 — Trang đầu bệnh án'},{value:'6',label:'6 — Đánh giá phục hồi'}]},{name:'isToLock',label:'Khóa / mở khóa',required:true,options:[{value:'',label:'— Chọn thao tác —'},{value:'1',label:'1 — Khóa'},{value:'2',label:'2 — Mở khóa'}]}]}
        wrapKind="lock" />
    </Shell>
  );
}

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
        fields={[{name:'keyValue',label:'Id trang đầu'},{name:'XM',label:'Họ tên',required:true},{name:'BAH',label:'Số lưu trữ',required:true},{name:'zyhArchive',label:'Số nhập viện',required:true},{name:'RYTJ',label:'Đường nhập viện (RYTJ)',required:true,options:[{value:'',label:'— Chọn đường nhập viện —'},{value:'1',label:'1 — Ngoại trú'},{value:'2',label:'2 — Cấp cứu'},{value:'3',label:'3 — Chuyển đến từ cơ sở y tế khác'},{value:'4',label:'4 — 120'},{value:'9',label:'9 — Khác'}]},{name:'ZYCS',label:'ZYCS',required:true},{name:'XB',label:'Giới tính (XB)',required:true,options:[{value:'',label:'Vui lòng chọn'},{value:'1',label:'1 — Nam'},{value:'2',label:'2 — Nữ'},{value:'0',label:'0 — Giới tính chưa rõ'},{value:'9',label:'9 — Giới tính chưa rõ'}]},{name:'CSRQ',label:'Ngày sinh (CSRQ)',type:'date',required:true},{name:'NL',label:'NL',required:true},{name:'ZY',label:'ZY',required:true},{name:'SFZH',label:'SFZH',required:true},{name:'HY',label:'HY',required:true},{name:'HKDZ',label:'HKDZ',required:true},{name:'RYSJ',label:'Thời gian nhập viện (RYSJ)',type:'datetime-local',required:true},{name:'CYSJ',label:'Thời gian xuất viện (CYSJ)',type:'datetime-local',required:true},{name:'MZZD',label:'MZZD',required:true},{name:'MZZDDM',label:'MZZDDM',required:true}]}
        wrapKind="patbasic" />
    </Shell>
  );
}

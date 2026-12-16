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
        fields={[{name:'keyValue',label:'Id trang đầu'},{name:'XM',label:'Họ tên',required:true},{name:'BAH',label:'Số lưu trữ',required:true},{name:'zyhArchive',label:'Số nhập viện',required:true},{name:'RYTJ',label:'RYTJ',required:true},{name:'ZYCS',label:'ZYCS',required:true},{name:'XB',label:'XB',required:true},{name:'CSRQ',label:'CSRQ',required:true},{name:'NL',label:'NL',required:true},{name:'ZY',label:'ZY',required:true},{name:'SFZH',label:'SFZH',required:true},{name:'HY',label:'HY',required:true},{name:'HKDZ',label:'HKDZ',required:true},{name:'RYSJ',label:'RYSJ',required:true},{name:'CYSJ',label:'CYSJ',required:true},{name:'MZZD',label:'MZZD',required:true},{name:'MZZDDM',label:'MZZDDM',required:true}]}
        wrapKind="patbasic" />
    </Shell>
  );
}

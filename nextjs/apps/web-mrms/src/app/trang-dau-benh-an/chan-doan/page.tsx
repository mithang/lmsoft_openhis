import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chẩn đoán trang đầu</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách chẩn đoán (MainRecord/GetZdGridList) và lưu chẩn đoán (SubmitZdList, guard quyết toán/tham số gốc).</p>
      <ParityGrid endpoint="/api/MainRecord/GetZdGridList" columns={[]} filters={[{"name": "bah", "label": "Số lưu trữ"}, {"name": "zyh", "label": "Số nhập viện"}]} note="" />
      <ParityWriteForm title="Lưu một chẩn đoán (SubmitZdList)" endpoint="/api/MainRecord/SubmitZdList"
        submitLabel="Lưu chẩn đoán"
        fields={[{name:'zyh',label:'Số nhập viện',required:true},{name:'diagCode',label:'Mã tham số chẩn đoán',required:true},{name:'bah',label:'Số lưu trữ',required:true},{name:'zdmc',label:'Tên chẩn đoán',required:true},{name:'zddm',label:'Mã chẩn đoán',required:true}]}
        wrapKind="zd"
        note="Backend kiểm tra quyết toán + tham số chẩn đoán đúng logic gốc trước khi lưu." />
    </Shell>
  );
}

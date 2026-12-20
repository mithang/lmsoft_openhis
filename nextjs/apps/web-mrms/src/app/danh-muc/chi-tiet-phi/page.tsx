import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết phí trang đầu</h1>
      <p className="mt-1 text-sm text-slate-600">Cây loại phí + khoản thu chưa phân loại thật; gán khoản thu vào loại phí.</p>
      <ParityGrid prefillIdChannel="mrms-chi-tiet-phi-code" prefillRowKeys={['id']} endpoint="/api/MrFeeItem/getFeeTree" columns={[{"key": "id", "label": "Mã"}, {"key": "text", "label": "Tên loại phí"}, {"key": "parentId", "label": "Mã cha"}]} filters={[]} note="" />
      <ParityGrid endpoint="/api/MrFeeItem/GetPagintionItem" columns={[]} filters={[{"name": "code", "label": "Mã loại phí"}, {"name": "keyword", "label": "Từ khóa"}, {"name": "hissfdl", "label": "Loại thu HIS"}]} note="" />
      <ParityWriteForm prefillIdChannel="mrms-chi-tiet-phi-code" prefillIdField="code" title="Gán khoản thu theo loại thu HIS" endpoint="/api/MrFeeItem/SavebyHISsfdl"
        submitLabel="Gán khoản thu"
        fields={[{name:'code',label:'Mã loại phí bệnh án',required:true},{name:'hissfdl',label:'Loại thu HIS',required:true}]} />
      <ParityWriteForm title="Xóa quan hệ chi tiết phí" endpoint="/api/MrFeeItem/DeleteForm"
        submitLabel="Xóa quan hệ" fields={[{name:'keyValue',label:'Mã bản ghi quan hệ (Id)',required:true}]} />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục loại phí trang đầu</h1>
      <p className="mt-1 text-sm text-slate-600">Loại phí trang đầu thật (MrFee/GetPagintionList, GetFeeOne/GetFeeTwo); thêm/sửa/xóa loại phí (submitForm/DeleteData).</p>
      <ParityGrid endpoint="/api/MrFee/GetPagintionList" columns={[]} filters={[{"name": "keyword", "label": "Từ khóa"}]} note="" />
      <ParityGrid endpoint="/api/MrFee/GetFeeOne" columns={[]} filters={[]} note="" />
      <ParityWriteForm title="Thêm/sửa loại phí (MrFee/submitForm)" endpoint="/api/MrFee/submitForm"
        submitLabel="Lưu loại phí"
        fields={[{name:'keyValue',label:'Id (để trống khi thêm)'},{name:'diagCode',label:'Mã loại phí',required:true},{name:'Name',label:'Tên loại phí',required:true},{name:'ParentCode',label:'Mã cha'}]}
        wrapKind="mrfee" />
      <ParityWriteForm title="Xóa loại phí (MrFee/DeleteData)" endpoint="/api/MrFee/DeleteData"
        submitLabel="Xóa loại phí" fields={[{name:'keyValue',label:'Id loại phí',required:true}]} />
    </Shell>
  );
}

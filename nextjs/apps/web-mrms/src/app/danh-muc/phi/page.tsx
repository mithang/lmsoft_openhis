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
      <p className="mt-1 text-sm text-slate-600">Loại phí trang đầu thật; thêm/sửa/xóa loại phí.</p>
      <ParityGrid endpoint="/api/MrFee/GetPagintionList" columns={[{key:'code1',label:'Mã nhóm cấp 1'},{key:'name1',label:'Tên nhóm cấp 1'},{key:'code2',label:'Mã nhóm cấp 2'},{key:'name2',label:'Tên nhóm cấp 2'},{key:'code3',label:'Mã nhóm cấp 3'},{key:'name3',label:'Tên nhóm cấp 3'}]} filters={[{"name": "keyword", "label": "Từ khóa"}]} note="" />
      <ParityGrid endpoint="/api/MrFee/GetFeeOne" columns={[{key:'code',label:'Mã loại phí cấp 1'},{key:'name',label:'Tên loại phí cấp 1'}]} filters={[]} note="" />
      <ParityWriteForm title="Thêm/sửa loại phí" endpoint="/api/MrFee/submitForm"
        submitLabel="Lưu loại phí"
        fields={[{name:'keyValue',label:'Mã (để trống khi thêm)'},{name:'code1',label:'Nhóm thu phí cấp 1'},{name:'code2',label:'Nhóm thu phí cấp 2'},{name:'Name',label:'Tên',required:true},{name:'ShortCode',label:'ShortCode'}]}
        wrapKind="mrfee" />
      <ParityWriteForm title="Xóa loại phí" endpoint="/api/MrFee/DeleteData"
        submitLabel="Xóa loại phí" fields={[{name:'keyValue',label:'Mã loại phí',required:true}]} />
    </Shell>
  );
}

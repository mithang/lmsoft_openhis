import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục khoa lưu trữ bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Đối chiếu khoa HIS ↔ khoa lưu trữ thật (MrDept/GetPagintionList + GetDicDeptList); thêm quan hệ khoa (SubmitForm) và khoa lưu trữ (SubmitDicDept).</p>
      <ParityGrid endpoint="/api/MrDept/GetPagintionList" columns={[{"key": "baksName", "label": "Khoa lưu trữ"}, {"key": "hisdeptname", "label": "Khoa HIS"}, {"key": "hisdept", "label": "Mã khoa HIS"}, {"key": "baksId", "label": "Id khoa lưu trữ"}]} filters={[{"name": "keyword", "label": "Từ khóa"}]} note="" />
      <ParityGrid endpoint="/api/MrDept/GetPagintionDicDeptList" columns={[{"key": "ksbm", "label": "Mã khoa lưu trữ"}, {"key": "ksmc", "label": "Tên khoa lưu trữ"}, {"key": "ksjb", "label": "Cấp"}, {"key": "Id", "label": "Id"}]} filters={[{"name": "keyword", "label": "Từ khóa"}]} note="" />
      <ParityWriteForm title="Thêm quan hệ khoa HIS ↔ lưu trữ (MrDept/SubmitForm)" endpoint="/api/MrDept/SubmitForm"
        submitLabel="Thêm quan hệ khoa"
        fields={[{name:'hisdept',label:'Mã khoa HIS',required:true},{name:'hisdeptname',label:'Tên khoa HIS',required:true},{name:'baksId',label:'Id khoa lưu trữ',required:true}]} />
      <ParityWriteForm title="Thêm/sửa khoa lưu trữ (SubmitDicDept)" endpoint="/api/MrDept/SubmitDicDept"
        submitLabel="Lưu khoa lưu trữ"
        fields={[{name:'keyValue',label:'Id (để trống khi thêm)'},{name:'ksbm',label:'Mã khoa',required:true},{name:'ksmc',label:'Tên khoa',required:true}]}
        wrapKind="dicdept" />
      <ParityWriteForm title="Xóa khoa lưu trữ (MrDept/DeleteData)" endpoint="/api/MrDept/DeleteData"
        submitLabel="Xóa khoa lưu trữ" fields={[{name:'keyValue',label:'Id khoa lưu trữ',required:true}]} />
    </Shell>
  );
}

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
      <p className="mt-1 text-sm text-slate-600">Đối chiếu khoa HIS ↔ khoa lưu trữ thật; thêm quan hệ khoa và khoa lưu trữ.</p>
      <ParityGrid endpoint="/api/MrDept/GetPagintionList" columns={[{"key": "baksName", "label": "Khoa lưu trữ"}, {"key": "hisdeptname", "label": "Khoa HIS"}, {"key": "hisdept", "label": "Mã khoa HIS"}, {"key": "baksId", "label": "Mã khoa lưu trữ"}]} filters={[{"name": "keyword", "label": "Từ khóa"}]} note="" />
      <ParityGrid prefillIdChannel="mrms-khoa-dicdept" prefillRowKeys={['Id']} endpoint="/api/MrDept/GetPagintionDicDeptList" columns={[{"key": "ksbm", "label": "Mã khoa lưu trữ"}, {"key": "ksmc", "label": "Tên khoa lưu trữ"}, {"key": "ksjb", "label": "Cấp"}, {"key": "Id", "label": "Mã bản ghi"}]} filters={[{"name": "keyword", "label": "Từ khóa"}]} note="" />
      <ParityWriteForm title="Thêm quan hệ khoa HIS ↔ lưu trữ" endpoint="/api/MrDept/SubmitForm"
        submitLabel="Thêm quan hệ khoa"
        fields={[{name:'hisdept',label:'Mã khoa HIS',required:true},{name:'hisdeptname',label:'Tên khoa HIS',required:true},{name:'baksId',label:'Mã khoa lưu trữ',required:true}]} />
      <ParityWriteForm prefillIdChannel="mrms-khoa-dicdept" prefillIdField="keyValue" title="Thêm/sửa khoa lưu trữ" endpoint="/api/MrDept/SubmitDicDept"
        submitLabel="Lưu khoa lưu trữ"
        fields={[{name:'keyValue',label:'Mã bản ghi (Id, để trống khi thêm)'},{name:'ksbm',label:'Mã khoa',required:true},{name:'ksmc',label:'Tên khoa',required:true}]}
        wrapKind="dicdept" />
      <ParityWriteForm prefillIdChannel="mrms-khoa-dicdept" prefillIdField="keyValue" title="Xóa khoa lưu trữ" endpoint="/api/MrDept/DeleteData"
        submitLabel="Xóa khoa lưu trữ" fields={[{name:'keyValue',label:'Mã bản ghi khoa lưu trữ (Id)',required:true}]} />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ký nhận bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách hồ sơ chờ ký nhận thật (Record/PatList); cập nhật trạng thái ký nhận (updateRecordStu: 1 đã gửi, 2 trả lại, 3 đã ký nhận, 4 chưa gửi).</p>
      <ParityGrid endpoint="/api/Record/PatList" columns={[{"key": "zyh", "label": "Số nhập viện"}, {"key": "xm", "label": "Họ tên"}, {"key": "DeptName", "label": "Khoa"}, {"key": "cyzdmc", "label": "Chẩn đoán ra viện"}, {"key": "RecordStu", "label": "Trạng thái"}, {"key": "bah", "label": "Số lưu trữ"}]} filters={[{"name": "keyword", "label": "Từ khóa"}, {"name": "zyh", "label": "Số nhập viện"}, {"name": "type", "label": "Loại truy vấn"}, {"name": "blzt", "label": "Trạng thái bệnh án"}]} note="" />
      <ParityWriteForm title="Cập nhật trạng thái ký nhận (updateRecordStu)" endpoint="/api/Record/updateRecordStu"
        submitLabel="Cập nhật trạng thái"
        fields={[{name:'recordId',label:'Id bệnh nhân',required:true},{name:'blzt',label:'Trạng thái (1/2/3/4)',required:true}]} />
    </Shell>
  );
}

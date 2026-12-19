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
      <p className="mt-1 text-sm text-slate-600">Sách hồ sơ chờ ký nhận thật; cập nhật trạng thái ký nhận.</p>
      <ParityGrid prefillIdChannel="mrms-nhan-ho-so" prefillRowKeys={['Id']} endpoint="/api/Record/PatList" columns={[{"key": "zyh", "label": "Số nội trú"}, {"key": "xm", "label": "Họ tên"}, {"key": "DeptName", "label": "Khoa xuất viện"}, {"key": "cyzdmc", "label": "Chẩn đoán xuất viện"}, {"key": "RecordStu", "label": "Trạng thái"}, {"key": "bah", "label": "Số lưu trữ"}]} filters={[{"name": "keyword", "label": "Tên bệnh nhân/Số nội trú"}, {"name": "zyh", "label": "Số nội trú"}, {"name": "type", "label": "Loại truy vấn"}, {"name": "blzt", "label": "Trạng thái bệnh án", "defaultValue": "1", "options": [{"value":"1","label":"1 — Đã gửi"},{"value":"2","label":"2 — Đã trả lại"},{"value":"3","label":"3 — Đã ký nhận"},{"value":"4","label":"4 — Chưa gửi"}]}]} note="" />
      <ParityWriteForm prefillIdChannel="mrms-nhan-ho-so" prefillIdField="recordId" title="Cập nhật trạng thái ký nhận" endpoint="/api/Record/updateRecordStu"
        submitLabel="Cập nhật trạng thái"
        fields={[{name:'recordId',label:'Mã hồ sơ ký nhận (Id dòng, nhiều mã cách nhau dấu phẩy)',required:true},{name:'blzt',label:'Trạng thái ký nhận',required:true,options:[{value:'',label:'— Chọn trạng thái —'},{value:'1',label:'1 — Đã gửi'},{value:'2',label:'2 — Đã trả lại'},{value:'3',label:'3 — Đã ký nhận'},{value:'4',label:'4 — Chưa gửi'}]}]} />
    </Shell>
  );
}

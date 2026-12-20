import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';
import { receiveDateRange } from '@/lib/mrms-receive-range';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1554: khoảng ngày mặc định gốc Receive.cshtml:120-122
  // (01/tháng này -> ngày mai), lọc cqrq ở backend GetPagintionList.
  const range = receiveDateRange();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ký nhận bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách hồ sơ chờ ký nhận thật; cập nhật trạng thái ký nhận.</p>
      {/* dot-1554: cột theo colModel gốc Receive.cshtml:408-448
          (zybz/zyh/xm/DeptName/sex/cqrq/zdmc/cyzdmc) + RecordStu
          "Trạng thái bệnh án" (có trong SQL, trạng thái tab ký nhận);
          bỏ bah vì GetPagintionList không select bah nên luôn rỗng.
          type=2 cố định như postData gốc :403 (chỉ xuất viện
          zybz 2/3) — trước đây để trống thành typeCode 0 lọc theo
          bác sĩ phụ trách, khác gốc; không còn ô nhập type tự do. */}
      <ParityGrid prefillIdChannel="mrms-nhan-ho-so" prefillRowKeys={['Id']} endpoint="/api/Record/PatList" initialParams={{ type: '2' }} columns={[{"key": "zybz", "label": "Trạng thái"}, {"key": "zyh", "label": "Số nội trú"}, {"key": "xm", "label": "Họ tên"}, {"key": "DeptName", "label": "Khoa xuất viện"}, {"key": "sex", "label": "Giới tính"}, {"key": "cqrq", "label": "Thời gian xuất viện"}, {"key": "zdmc", "label": "Chẩn đoán nhập viện"}, {"key": "cyzdmc", "label": "Chẩn đoán xuất viện"}, {"key": "RecordStu", "label": "Trạng thái bệnh án"}]} filters={[{"name": "keyword", "label": "Tên bệnh nhân/Số nội trú"}, {"name": "zyh", "label": "Số nội trú"}, {"name": "kssj", "label": "Từ ngày xuất viện", "type": "date", "defaultValue": range.kssj}, {"name": "jssj", "label": "Đến ngày xuất viện", "type": "date", "defaultValue": range.jssj}, {"name": "blzt", "label": "Trạng thái bệnh án", "defaultValue": "1", "options": [{"value":"1","label":"1 — Đã gửi"},{"value":"2","label":"2 — Đã trả lại"},{"value":"3","label":"3 — Đã ký nhận"},{"value":"4","label":"4 — Chưa gửi"}]}]} note="" />
      <ParityWriteForm prefillIdChannel="mrms-nhan-ho-so" prefillIdField="recordId" title="Cập nhật trạng thái ký nhận" endpoint="/api/Record/updateRecordStu"
        submitLabel="Cập nhật trạng thái"
        fields={[{name:'recordId',label:'Mã hồ sơ ký nhận (Id dòng, nhiều mã cách nhau dấu phẩy)',required:true},{name:'blzt',label:'Trạng thái ký nhận',required:true,options:[{value:'',label:'— Chọn trạng thái —'},{value:'1',label:'1 — Đã gửi'},{value:'2',label:'2 — Đã trả lại'},{value:'3',label:'3 — Đã ký nhận'},{value:'4',label:'4 — Chưa gửi'}]}]} />
    </Shell>
  );
}

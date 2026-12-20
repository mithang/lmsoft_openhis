import { Shell } from '@/components/Shell';
import { ParityGrid } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu bệnh nhân xuất viện</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách bệnh nhân xuất viện từ EMR.</p>
      <ParityGrid endpoint="/api/MainRecord/GetEMRPatGridList" columns={[{"key": "zyh", "label": "Số nội trú"}, {"key": "xm", "label": "Tên bệnh nhân"}, {"key": "sex", "label": "Giới tính"}, {"key": "bqmc", "label": "Khu bệnh"}, {"key": "BedCode", "label": "Số giường"}, {"key": "cyzdmc", "label": "Chẩn đoán xuất viện"}, {"key": "RecordStu", "label": "Trạng thái bệnh án"}, {"key": "cyts", "label": "Số ngày xuất viện"}]} filters={[{"name": "keyword", "label": "Họ tên/Số nội trú"}, {"name": "cyts", "label": "Số ngày xuất viện"}, {"name": "blzt", "label": "Trạng thái bệnh án", "options": [{"value":"","label":"Tất cả"},{"value":"1","label":"1 — Đã gửi"},{"value":"2","label":"2 — Đã trả lại"},{"value":"3","label":"3 — Đã ký nhận"},{"value":"4","label":"4 — Chưa gửi"}]}]} note="" />
    </Shell>
  );
}

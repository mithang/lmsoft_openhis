import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { ExportButton } from '@/components/ExportButton';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh sách trang đầu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Lưu trữ hồ sơ: danh sách trang đầu bệnh án nội trú thật từ dữ liệu gốc — lọc ngày, trạng thái, từ khóa, khoa xuất viện. Bấm một dòng xem chi tiết.</p>
      <ParityGrid prefillIdChannel="mrms-trang-dau" prefillRowKeys={['Id']} endpoint="/api/MainRecord/GetGridList" columns={[{"key": "BAH", "label": "Số bệnh án"}, {"key": "ZYH", "label": "Số nội trú"}, {"key": "XM", "label": "Tên bệnh nhân"}, {"key": "XB", "label": "Giới tính"}, {"key": "NL", "label": "Tuổi"}, {"key": "CYKB", "label": "Khoa xuất viện"}, {"key": "MZZD", "label": "Chẩn đoán"}, {"key": "bazt", "label": "Trạng thái bệnh án"}]} filters={[{"name": "ksrq", "label": "Từ ngày ra viện", "type": "date"}, {"name": "jsrq", "label": "Đến ngày ra viện", "type": "date"}, {"name": "bazt", "label": "Trạng thái bệnh án", "options": [{"value":"","label":"Tất cả"},{"value":"1","label":"1 — Chờ nhập"},{"value":"2","label":"2 — Đã nhập"},{"value":"3","label":"3 — Đã lưu trữ"}]}, {"name": "keyword", "label": "Từ khóa"}, {"name": "cykb", "label": "Khoa xuất viện"}]} note="" />
      <ExportButton />
      <ParityWriteForm prefillIdChannel="mrms-trang-dau" prefillIdField="dataId" title="Lưu trữ / hủy lưu trữ hồ sơ"
        endpoint="/api/MainRecord/guidang" submitLabel="Lưu trữ hồ sơ"
        fields={[{name:'dataId',label:'Mã bản ghi hồ sơ (Id)',required:true},{name:'zyhArchive',label:'Số nội trú',required:true},{name:'XM',label:'Họ tên',required:true}]}
        note="Hủy lưu trữ dùng cùng thông tin qua API CXguidang/CXGDZT trong danh sách cho phép; nút này gọi guidang gốc." />
    </Shell>
  );
}

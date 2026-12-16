import { Shell } from '@/components/Shell';
import { ParityGrid } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem trước bệnh án V2</h1>
      <p className="mt-1 text-sm text-slate-600">Metadata/HTML mẫu văn bản (Record/LoadMedicalRecordHtml); nếu máy chủ không có file mẫu DCWriter, trang ghi rõ chỉ có metadata.</p>
      <ParityGrid endpoint="/api/Record/LoadMedicalRecordHtml" columns={[]} filters={[{"name": "blid", "label": "Id văn bản"}, {"name": "bllx", "label": "Loại văn bản", "options": [{"value":"","label":"Tất cả"},{"value":"1","label":"1 — Bệnh án nội trú"},{"value":"2","label":"2 — Hồ sơ diễn biến bệnh"},{"value":"3","label":"3 — Văn bản y tế"},{"value":"4","label":"4 — Hồ sơ điều dưỡng"},{"value":"5","label":"5 — Trang đầu bệnh án"},{"value":"6","label":"6 — Đánh giá phục hồi"}]}, {"name": "zyh", "label": "Số nhập viện"}]} note="" />
    </Shell>
  );
}

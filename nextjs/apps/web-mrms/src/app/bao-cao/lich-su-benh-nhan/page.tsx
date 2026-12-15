import { Shell } from '@/components/Shell';
import { ParityGrid } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Lịch sử bệnh nhân</h1>
      <p className="mt-1 text-sm text-slate-600">Lịch sử nội trú thật (PatientHistory/GetPagintionHospitalList); chẩn đoán/phẫu thuật theo Id hồ sơ.</p>
      <ParityGrid endpoint="/api/PatientHistory/GetPagintionHospitalList" columns={[{"key": "BAH", "label": "Số lưu trữ"}, {"key": "ZYH", "label": "Số nhập viện"}, {"key": "XM", "label": "Họ tên"}, {"key": "CYKB", "label": "Khoa ra"}, {"key": "MZZD", "label": "Chẩn đoán"}, {"key": "Id", "label": "Id"}]} filters={[{"name": "jkkh", "label": "Số thẻ sức khỏe"}, {"name": "keyword", "label": "Từ khóa"}]} note="" />
      <ParityGrid endpoint="/api/PatientHistory/GetPagintionZdList" columns={[]} filters={[{"name": "id", "label": "Id hồ sơ"}]} note="" />
      <ParityGrid endpoint="/api/PatientHistory/GetPagintionSSList" columns={[]} filters={[{"name": "id", "label": "Id hồ sơ"}]} note="" />
    </Shell>
  );
}

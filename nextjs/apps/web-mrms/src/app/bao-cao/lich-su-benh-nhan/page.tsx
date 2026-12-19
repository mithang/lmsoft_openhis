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
      <p className="mt-1 text-sm text-slate-600">Lịch sử nội trú thật; chẩn đoán/phẫu thuật theo mã hồ sơ.</p>
      <ParityGrid endpoint="/api/PatientHistory/GetPagintionHospitalList" columns={[{"key": "BAH", "label": "Số bệnh án"}, {"key": "ZYH", "label": "Số nội trú"}, {"key": "XM", "label": "Họ tên"}, {"key": "CYKB", "label": "Khoa xuất viện"}, {"key": "MZZD", "label": "Chẩn đoán"}, {"key": "Id", "label": "Mã hồ sơ"}]} filters={[{"name": "jkkh", "label": "Số thẻ"}, {"name": "keyword", "label": "Số nội trú/Họ tên"}]} note="" />
      <ParityGrid endpoint="/api/PatientHistory/GetPagintionZdList" columns={[]} filters={[{"name": "id", "label": "Mã hồ sơ"}]} note="" />
      <ParityGrid endpoint="/api/PatientHistory/GetPagintionSSList" columns={[]} filters={[{"name": "id", "label": "Mã hồ sơ"}]} note="" />
    </Shell>
  );
}

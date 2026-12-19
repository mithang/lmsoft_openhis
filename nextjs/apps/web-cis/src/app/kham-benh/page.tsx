import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { CisWriteForm } from '@/components/CisWriteForm';
import { EncounterSearch } from '@/components/EncounterSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kham-benh — Khám bệnh.
 * Gốc .NET: MedicalRecordController (72 action: OutpatientPatientQuery, GetPatJzJson, SaveMedicalRecord, GetcfByJzId…)
 */
export default async function EncounterSearchPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Khám bệnh</h1>
      <p className="mt-1 text-sm text-slate-600">Khám ngoại trú trên một trang: thông tin lượt khám, chẩn đoán, chỉ định, đơn thuốc. Biểu mẫu dưới đây gọi dữ liệu thật.</p>
      <EncounterSearch />
      <p className="mt-3 text-sm text-slate-600">Lưu bệnh án gọi hệ thống viện phí ký tên nên khi mở khóa vẫn cần mã truy cập hệ thống viện phí cho bước ký.</p>
          <CisWorkspace slug="kham-benh" />
          <CisWriteForm slug="kham-benh" />
    </Shell>
  );
}

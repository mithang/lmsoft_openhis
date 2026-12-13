import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { EncounterSearch } from '@/components/EncounterSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kham-benh — Khám bệnh (Encounter).
 * Gốc .NET: MedicalRecordController (72 action: OutpatientPatientQuery, GetPatJzJson, SaveMedicalRecord, GetcfByJzId…)
 */
export default async function EncounterSearchPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Khám bệnh (Encounter)</h1>
      <p className="mt-1 text-sm text-slate-600">Encounter khám ngoại trú trên một trang (pattern Epic Ambulatory / Athenahealth): thông tin lượt khám (jzId), chẩn đoán, chỉ định, đơn thuốc. Form dưới đây gọi BFF thật.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — MedicalRecord.OutpatientPatientQuery (jzId/mzh) (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <EncounterSearch />
      <p className="mt-3 text-sm text-slate-600">Lưu bệnh án (SaveMedicalRecord) gọi Sett.API ký tên (SignInState) nên khi mở khóa vẫn cần token Sett.API (BLOCKED-JWT) cho bước ký.</p>
    </Shell>
  );
}

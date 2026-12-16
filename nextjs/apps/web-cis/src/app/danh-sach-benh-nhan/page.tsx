import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { PatientSearch } from '@/components/PatientSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-sach-benh-nhan — Danh sách bệnh nhân.
 * Gốc .NET: PatientListController (24 action: PatientList, SelectNotYetTreateList, PatZySettInfobyJsnm…)
 */
export default async function PatientSearchPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh sách bệnh nhân</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách bệnh nhân ngoại trú chờ khám: số khám bệnh (mzh), họ tên, khoa khám, trạng thái tiếp đón. Form dưới đây gọi BFF thật — kết quả là trạng thái chặn thật, không bệnh nhân giả.</p>
      <PatientSearch />
      <p className="mt-3 text-sm text-slate-600">Danh sách chờ khám qua Sett.API (SelectNotYetTreateList) chờ quyết mô hình token Sett.API (F-API-01) — xem /api/cis/sett-query.</p>
          <CisWorkspace slug="danh-sach-benh-nhan" />
    </Shell>
  );
}

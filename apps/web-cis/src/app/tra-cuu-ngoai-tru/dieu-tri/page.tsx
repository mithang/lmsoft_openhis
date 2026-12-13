import { Shell } from '@/components/Shell';
import { TreatmentInfoSearch } from '@/components/TreatmentInfoSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-ngoai-tru/dieu-tri — Thông tin điều trị ngoại trú (dot-76 E4).
 * Tra cứu 1 lượt khám theo số khám bệnh (mzh) qua BFF /api/cis/treatment-info
 * ← CIS.API 5334 `PatientTreatmentInfoQuery` (token GUID tài khoản dịch vụ).
 * Chỉ đọc; không nút giữ chỗ hẹn / cập nhật đơn thuốc.
 */
export default async function DieuTriPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông tin điều trị ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu thông tin một lượt khám ngoại trú theo số khám bệnh (mzh). Dữ liệu thật từ CIS.API 5334 qua BFF,
        chỉ đọc. Số giấy tờ không hiển thị.
      </p>
      <div className="mt-4">
        <TreatmentInfoSearch />
      </div>
    </Shell>
  );
}

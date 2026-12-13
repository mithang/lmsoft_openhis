import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { PatientSearch } from '@/components/PatientSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ho-so — Trung tâm kiểm soát chất lượng (MedicalCenter/Index).
 * Worklist 3-pane theo pattern chart-review Epic/Cerner: bộ lọc + danh sách
 * hồ sơ | cây văn bản | chi tiết. Dữ liệu: GetPatList qua central API —
 * BLOCKED-JWT (xem ROUTE-INVENTORY.md #20).
 */
export default async function PatientListPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trung tâm kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách hồ sơ chờ kiểm soát chất lượng. Chọn một hồ sơ để xem cây văn bản, chẩn đoán, y lệnh và
        chấm điểm — khi dữ liệu mở khóa, 3 pane (danh sách | văn bản | chi tiết) hiển thị cùng một màn hình
        để không mất ngữ cảnh.
      </p>
      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Danh sách hồ sơ chưa kết nối được"
        endpoint="Central api/MedicalBl/MedicalCenterPatInfo (qua MRQC Web 5220, cần token AuthCenter)"
        unlock="Cần token AuthCenter (8015/8016 đang dừng) + quyết credential app nội bộ."
      />
      <PatientSearch />
    </Shell>
  );
}

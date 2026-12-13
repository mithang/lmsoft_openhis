import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /du-lieu-co-ban/dang-bao-che/lien-he-cach-dung — Liên hệ dạng bào chế – cách dùng
 * (SysMedicineFormulation/CorrelationUsage).
 * Cây cách dùng theo dạng bào chế (GetDosageTree) + liên hệ (submitUsage):
 * SysMedicineDosageRepo — BLOCKED-NO-API. Dữ liệu THẬT dạng bào chế ↔ cách dùng
 * đã hiển thị ở trang chủ qua BaseAPI GetDrugFormulationUsageList (AllowAnonymous)
 * — nhưng liên hệ quản trị (ghi) ở đây vẫn chặn.
 */
export default async function CorrelationUsagePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Liên hệ dạng bào chế – cách dùng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chọn một dạng bào chế, xem cây cách dùng tương ứng rồi liên hệ (gắn) cách dùng vào dạng bào chế đó
        (SysMedicineFormulation/CorrelationUsage). Danh sách dạng bào chế ↔ cách dùng thật đã có ở trang chủ qua BaseAPI
        (dữ liệu tham chiếu); thao tác liên hệ quản trị ở đây chưa kết nối được.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được cây cách dùng theo dạng bào chế"
        endpoint="SysMedicineFormulation/GetDosageTree?jxCode + submitUsage → ISysMedicineDosageRepo (Base Web 5238)"
        unlock="Dữ liệu nằm trong DB qua repository của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint hoặc giữ trang này ở bản .NET."
      />
      <BlockedActionForm
        fields={[
          { name: 'jxCode', label: 'Mã dạng bào chế (jxCode)', placeholder: 'Mã dạng bào chế cần liên hệ' },
          { name: 'yfCode', label: 'Mã cách dùng (yfCode)', placeholder: 'Mã cách dùng cần gắn' },
        ]}
        submitLabel="Liên hệ cách dùng"
        kind="BLOCKED-NO-API"
        endpoint="SysMedicineFormulation/submitUsage → ISysMedicineDosageRepo.submitUsage (Base Web 5238)"
        unlock="Dữ liệu nằm trong DB qua repository của Base Web .NET 5238, không có endpoint API cho BFF."
        hint="Trang gốc (CorrelationUsage) có cây cách dùng (permissionTree) + nút liên hệ; nút ở portal mới chỉ hiện trạng thái chặn, không ghi liên hệ giả."
      />
    </Shell>
  );
}

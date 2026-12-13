import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho-duoc — Kho dược.
 * Gốc .NET: PharmacyDepartmentController (3 action) — GetGridJson / GetFormJson / submitForm

 */
export default async function PharmacyDeptPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Kho dược</h1>
      <p className="mt-1 text-sm text-slate-600">
        Kho dược: danh mục các dược (kho thuốc) trong bệnh viện và thông tin quản lý từng dược.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — PharmacyDepartment (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả danh mục giả.'
        fields={[
          { name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Tên dược / mã dược' },
          { name: 'fybm', label: 'Mã dược (fybm)', placeholder: 'Mã dược' },
        ]}
        submitLabel='Tìm kho dược'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — PharmacyDepartment (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}

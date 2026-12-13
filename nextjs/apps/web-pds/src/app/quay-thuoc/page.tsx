import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quay-thuoc — Quầy thuốc / Cửa sổ phát.
 * Gốc .NET: PharmacyWindowController (4 action) — GetWindowsInformation / GetFormJson / submitForm / PharmacyDepartmentList

 */
export default async function PharmacyWindowPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quầy thuốc / Cửa sổ phát</h1>
      <p className="mt-1 text-sm text-slate-600">
        Quầy thuốc và cửa sổ phát thuốc: danh mục cửa sổ phát theo dược, ca trực quầy.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — PharmacyWindow.GetWindowsInformation (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả danh mục giả.'
        fields={[
          { name: 'fybm', label: 'Mã dược (fybm)', placeholder: 'Mã dược có quầy thuốc' },
          { name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Tên cửa sổ phát' },
        ]}
        submitLabel='Tìm cửa sổ phát'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — PharmacyWindow.GetWindowsInformation (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}

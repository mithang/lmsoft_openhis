import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /khang-sinh — Phân loại kháng sinh.
 * Gốc .NET: AntibioticTypeController (7 action)

 */
export default async function AntibioticPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân loại kháng sinh</h1>
      <p className="mt-1 text-sm text-slate-600">
        Phân loại kháng sinh: danh mục nhóm kháng sinh phục vụ quản lý sử dụng kháng sinh.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — AntibioticType (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả danh mục giả.'
        fields={[
          { name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Tên nhóm kháng sinh' },
        ]}
        submitLabel='Tìm nhóm kháng sinh'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — AntibioticType (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}

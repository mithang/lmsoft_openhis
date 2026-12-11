import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc-he-thong — Danh mục thuốc hệ thống.
 * Gốc .NET: SysMedicineController (19 action) — SysMedicine.cshtml / SysMedicineAdd.cshtml

 */
export default async function SysMedicinePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục thuốc hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục thuốc hệ thống: thuốc chuẩn dùng chung, đồng bộ xuống dược khoa (SyncDeptDrug).
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — SysMedicine (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả danh mục giả.'
        fields={[
          { name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Tên thuốc / mã thuốc' },
        ]}
        submitLabel='Tìm thuốc hệ thống'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — SysMedicine (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}

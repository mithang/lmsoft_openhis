import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc-thuoc — Danh mục thuốc.
 * Gốc .NET: MedicineController (29 action) — GetypGridJson(pagination, MedicineInfoParam, keyword, organizeId), ExpiredDrugs, SyncDeptDrug, ReportLossAndProfit

 */
export default async function MedicinePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục thuốc dùng trong bệnh viện: mã thuốc, tên, dạng bào chế, đơn vị, giá và trạng thái hiệu lực.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — MedicineController.GetypGridJson (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc của GetypGridJson. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả danh mục giả.'
        fields={[
          { name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Tên thuốc / mã thuốc / pinyin' },
          { name: 'organizeId', label: 'Mã tổ chức (organizeId)', placeholder: 'Mã cơ sở' },
        ]}
        submitLabel='Tìm thuốc'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — MedicineController.GetypGridJson (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}

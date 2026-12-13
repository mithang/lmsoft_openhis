import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /vat-tu/don-vi — Đơn vị tính.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function DonViPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn vị tính</h1>
      <p className="mt-1 text-sm text-slate-600">
        Đơn vị tính của vật tư: thêm/sửa/xóa đơn vị, chọn đơn vị khi lập danh mục vật tư.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="ProductUnitController.GetUnitGridJson / SubmitForm (HerpDb wz_unit)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm đơn vị” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'unitCode', label: 'Mã đơn vị (unitCode)', placeholder: 'Mã đơn vị tính' },
          { name: 'unitName', label: 'Tên đơn vị (unitName)', placeholder: 'Tên đơn vị tính' }
        ]}
        submitLabel='Tìm đơn vị'
        kind='BLOCKED-NO-API'
        endpoint='ProductUnitController.GetUnitGridJson / SubmitForm (HerpDb wz_unit)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

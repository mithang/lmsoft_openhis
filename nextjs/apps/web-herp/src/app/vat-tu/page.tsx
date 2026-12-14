import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /vat-tu — Danh mục vật tư.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function VatTuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục vật tư</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục vật tư y tế: tra cứu, thêm/sửa/xóa vật tư, kiểm tra trùng mã (CheckProductCode), xem chi tiết và đơn vị đi kèm.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="ProductController.GetProductGridJson / SubmitForm / GetProductCode (HerpDb wz_product)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm vật tư” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'productCode', label: 'Mã vật tư (productCode)', placeholder: 'Mã vật tư' },
          { name: 'py', label: 'Mã tra nhanh (py)', placeholder: 'Mã tra nhanh' },
          { name: 'type', label: 'Loại vật tư (type)', placeholder: 'Mã loại vật tư' }
        ]}
        submitLabel='Tìm vật tư'
        kind='BLOCKED-NO-API'
        endpoint='ProductController.GetProductGridJson / SubmitForm / GetProductCode (HerpDb wz_product)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

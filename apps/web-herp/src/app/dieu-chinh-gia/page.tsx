import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /dieu-chinh-gia — Điều chỉnh giá.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function DieuChinhGiaPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Điều chỉnh giá</h1>
      <p className="mt-1 text-sm text-slate-600">
        Điều chỉnh giá vật tư: lập yêu cầu điều chỉnh, duyệt yêu cầu, thực hiện điều chỉnh giá, tra cứu lịch sử và lãi/lỗ do điều chỉnh.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="PriceAdjustmentController.PriceAdjustmentRequest / PriceAdjustmentApproval / PriceAdjustmentHistory (HerpDb wz_price)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm yêu cầu điều chỉnh” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'productCode', label: 'Mã vật tư (productCode)', placeholder: 'Mã vật tư' },
          { name: 'kf', label: 'Kho (kf)', placeholder: 'Mã kho áp dụng' }
        ]}
        submitLabel='Tìm yêu cầu điều chỉnh'
        kind='BLOCKED-NO-API'
        endpoint='PriceAdjustmentController.PriceAdjustmentRequest / PriceAdjustmentApproval / PriceAdjustmentHistory (HerpDb wz_price)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

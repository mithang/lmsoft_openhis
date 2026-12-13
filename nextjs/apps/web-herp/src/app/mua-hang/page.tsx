import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mua-hang — Mua hàng.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function MuaHangPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mua hàng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Phiếu mua hàng vật tư: lập phiếu, sửa, xóa, đổi trạng thái. Luồng chuẩn SCM: kế hoạch → đơn mua → phiếu mua → hóa đơn → giao hàng → thanh toán.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="PurchaseController.GetPurchaseGridJson / SubmitPurchase (HerpDb cg_*)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm phiếu mua hàng” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'cgdh', label: 'Số đơn mua (cgdh)', placeholder: 'Số đơn mua hàng' },
          { name: 'yybm', label: 'Mã bệnh viện (yybm)', placeholder: 'Mã bệnh viện' },
          { name: 'cglx', label: 'Loại mua sắm (cglx)', placeholder: 'Loại mua sắm' }
        ]}
        submitLabel='Tìm phiếu mua hàng'
        kind='BLOCKED-NO-API'
        endpoint='PurchaseController.GetPurchaseGridJson / SubmitPurchase (HerpDb cg_*)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

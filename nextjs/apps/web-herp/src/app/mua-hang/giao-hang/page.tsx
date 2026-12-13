import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mua-hang/giao-hang — Giao hàng.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function GiaoHangPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Giao hàng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Giao hàng theo phiếu mua: xác nhận giao hàng (DeliveryAccept), theo dõi điểm giao hàng và số lượng đã giao.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="PurchaseController.GetDeliveryGridJson / DeliveryAccept (HerpDb cg_delivery)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm giao hàng” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'cgdh', label: 'Số đơn mua (cgdh)', placeholder: 'Số đơn mua hàng' },
          { name: 'psdbm', label: 'Mã điểm giao (psdbm)', placeholder: 'Mã điểm giao hàng' }
        ]}
        submitLabel='Tìm giao hàng'
        kind='BLOCKED-NO-API'
        endpoint='PurchaseController.GetDeliveryGridJson / DeliveryAccept (HerpDb cg_delivery)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

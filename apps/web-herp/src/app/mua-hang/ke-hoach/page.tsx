import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mua-hang/ke-hoach — Kế hoạch mua hàng.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function KeHoachPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Kế hoạch mua hàng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Lập và duyệt kế hoạch mua vật tư theo khoa/kho: phiếu kế hoạch (cgjh), chi tiết chờ mua, kế hoạch đã duyệt để chuyển thành đơn mua hàng.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="PurchasingPlanController.FillPurchasingPlan / AuditPurchasingPlan / PurchasingPlanQuery (HerpDb cg_jh)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm kế hoạch” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'cgjh', label: 'Số kế hoạch (cgjh)', placeholder: 'Số kế hoạch mua hàng' },
          { name: 'ks', label: 'Khoa (ks)', placeholder: 'Mã khoa lập kế hoạch' },
          { name: 'kf', label: 'Kho (kf)', placeholder: 'Mã kho nhận hàng' }
        ]}
        submitLabel='Tìm kế hoạch'
        kind='BLOCKED-NO-API'
        endpoint='PurchasingPlanController.FillPurchasingPlan / AuditPurchasingPlan / PurchasingPlanQuery (HerpDb cg_jh)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

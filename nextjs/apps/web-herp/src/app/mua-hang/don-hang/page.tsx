import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mua-hang/don-hang — Đơn mua hàng.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function DonHangPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn mua hàng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Đơn mua hàng phát sinh từ kế hoạch đã duyệt: tạo đơn (cgdh), xem chi tiết theo đơn, duyệt đơn mua hàng trước khi nhập kho.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="PurchasingOrderController.GeneratingPurchaseOrder / AuditPurchaseOrder / PurchaseOrderQuery (HerpDb cg_dd)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm đơn mua hàng” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'cgdh', label: 'Số đơn mua (cgdh)', placeholder: 'Số đơn mua hàng' },
          { name: 'gys', label: 'Nhà cung cấp (gys)', placeholder: 'Mã nhà cung cấp' },
          { name: 'zt', label: 'Trạng thái (zt)', placeholder: 'Trạng thái đơn' }
        ]}
        submitLabel='Tìm đơn mua hàng'
        kind='BLOCKED-NO-API'
        endpoint='PurchasingOrderController.GeneratingPurchaseOrder / AuditPurchaseOrder / PurchaseOrderQuery (HerpDb cg_dd)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

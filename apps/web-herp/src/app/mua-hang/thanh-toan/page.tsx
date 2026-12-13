import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mua-hang/thanh-toan — Thanh toán.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ThanhToanPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thanh toán</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thanh toán cho nhà cung cấp theo hóa đơn đã xác nhận: lập phiếu thanh toán, xác nhận thanh toán (BillPayAccept).
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="PurchaseController.GetBillPayGridJson / BillPayAccept (HerpDb cg_billpay)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm thanh toán” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'cgdh', label: 'Số đơn mua (cgdh)', placeholder: 'Số đơn mua hàng' },
          { name: 'gys', label: 'Nhà cung cấp (gys)', placeholder: 'Mã nhà cung cấp' }
        ]}
        submitLabel='Tìm thanh toán'
        kind='BLOCKED-NO-API'
        endpoint='PurchaseController.GetBillPayGridJson / BillPayAccept (HerpDb cg_billpay)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

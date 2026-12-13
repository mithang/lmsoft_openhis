import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mua-hang/hoa-don — Hóa đơn mua hàng.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function HoaDonPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hóa đơn mua hàng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Hóa đơn của phiếu mua hàng: lập hóa đơn, xác nhận hóa đơn (BillAccept) để làm căn cứ thanh toán và nhập kho.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="PurchaseController.GetBillGridJson / BillAccept (HerpDb cg_bill)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm hóa đơn” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'cgdh', label: 'Số đơn mua (cgdh)', placeholder: 'Số đơn mua hàng' },
          { name: 'fph', label: 'Số hóa đơn (fph)', placeholder: 'Số hóa đơn' }
        ]}
        submitLabel='Tìm hóa đơn'
        kind='BLOCKED-NO-API'
        endpoint='PurchaseController.GetBillGridJson / BillAccept (HerpDb cg_bill)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

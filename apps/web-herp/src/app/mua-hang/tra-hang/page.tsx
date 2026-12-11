import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mua-hang/tra-hang — Trả hàng.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function TraHangPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trả hàng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Trả lại vật tư đã mua cho nhà cung cấp: lập phiếu trả (ReIndex/ReForm), chi tiết trả, xóa phiếu trả, đổi trạng thái.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="ReturnedMaterialsController.GetPurchaseGridJson / SubmitPurchase (HerpDb cg_return)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm phiếu trả hàng” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'cgdh', label: 'Số đơn mua (cgdh)', placeholder: 'Số đơn mua hàng' },
          { name: 'gys', label: 'Nhà cung cấp (gys)', placeholder: 'Mã nhà cung cấp' }
        ]}
        submitLabel='Tìm phiếu trả hàng'
        kind='BLOCKED-NO-API'
        endpoint='ReturnedMaterialsController.GetPurchaseGridJson / SubmitPurchase (HerpDb cg_return)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

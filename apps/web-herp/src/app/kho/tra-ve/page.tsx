import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho/tra-ve — Trả về kho.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function TraVePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trả về kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Khoa trả lại vật tư về kho (nbth): lập phiếu trả về, nhập lại số lượng theo lô, lưu phiếu.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="StorageController.DeliveryOfReturn / GetNewNbthdh / SaveDeliveryOfReturn (HerpDb kf_crkmx, nbth)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm phiếu trả về” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'nbthdh', label: 'Số phiếu trả về (nbthdh)', placeholder: 'Số phiếu trả về kho' },
          { name: 'ks', label: 'Khoa trả (ks)', placeholder: 'Mã khoa trả lại' }
        ]}
        submitLabel='Tìm phiếu trả về'
        kind='BLOCKED-NO-API'
        endpoint='StorageController.DeliveryOfReturn / GetNewNbthdh / SaveDeliveryOfReturn (HerpDb kf_crkmx, nbth)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

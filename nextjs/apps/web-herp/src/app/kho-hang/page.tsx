import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho-hang — Kho hàng.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function KhoHangPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Kho hàng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục kho hàng: tra cứu, thêm/sửa/xóa kho, đồng bộ vật tư vào kho (SynceProduct), xem vật tư trong kho và đơn vị theo kho.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="WarehouseController.GetWarehouseGridJson / SubmitForm / SynceProduct / WarehouseProductQuery (HerpDb kf_warehouse)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm kho hàng” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'kf', label: 'Mã kho (kf)', placeholder: 'Mã kho hàng' },
          { name: 'kfName', label: 'Tên kho (kfName)', placeholder: 'Tên kho hàng' }
        ]}
        submitLabel='Tìm kho hàng'
        kind='BLOCKED-NO-API'
        endpoint='WarehouseController.GetWarehouseGridJson / SubmitForm / SynceProduct / WarehouseProductQuery (HerpDb kf_warehouse)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho/cap-phat — Cấp phát cho khoa.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function CapPhatPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấp phát cho khoa</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cấp phát vật tư từ kho tổng cho khoa (ckzks): khoa xin lĩnh (DepartmentApply, sldh), kho duyệt và cấp phát (ApplyOutStock).
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="StorageController.DeliveryToDepartment / DepartmentApply / SubmitApplyOutStock (HerpDb kf_crkmx, ckzks)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm phiếu cấp phát” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'ckzksdh', label: 'Số phiếu cấp phát (ckzksdh)', placeholder: 'Số phiếu cấp phát' },
          { name: 'ks', label: 'Khoa xin lĩnh (ks)', placeholder: 'Mã khoa xin lĩnh' },
          { name: 'sldh', label: 'Số đơn xin lĩnh (sldh)', placeholder: 'Số đơn xin lĩnh' }
        ]}
        submitLabel='Tìm phiếu cấp phát'
        kind='BLOCKED-NO-API'
        endpoint='StorageController.DeliveryToDepartment / DepartmentApply / SubmitApplyOutStock (HerpDb kf_crkmx, ckzks)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

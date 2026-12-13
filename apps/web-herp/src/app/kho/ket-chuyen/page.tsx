import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho/ket-chuyen — Kết chuyển kho.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function KetChuyenPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Kết chuyển kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Kết chuyển số dư kho cuối kỳ: xem lần kết chuyển trước, chọn chi tiết kết chuyển, thực hiện kết chuyển (CarryOverProduct).
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="StockCarryOverController.QueryLastCarryTime / CarryOverProduct (HerpDb kc_kcjz)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm kết chuyển” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'kf', label: 'Kho (kf)', placeholder: 'Mã kho kết chuyển' },
          { name: 'jssj', label: 'Thời gian kết chuyển (jssj)', placeholder: 'Ngày kết chuyển' }
        ]}
        submitLabel='Tìm kết chuyển'
        kind='BLOCKED-NO-API'
        endpoint='StockCarryOverController.QueryLastCarryTime / CarryOverProduct (HerpDb kc_kcjz)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

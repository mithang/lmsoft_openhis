import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /lai-lo — Lãi / lỗ kho.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function LaiLoPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Lãi / lỗ kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Lãi/lỗ kho (syyy): lập phiếu lãi/lỗ, tra cứu lãi/lỗ, chọn lý do và người chịu trách nhiệm, nộp phiếu lãi/lỗ.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="ProfitAndLossController.Syyy / QueryProfitAndLoss / LossAndProfitSubmit (HerpDb kc_syyy)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm phiếu lãi/lỗ” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'djh', label: 'Số phiếu (djh)', placeholder: 'Số phiếu lãi/lỗ' },
          { name: 'kf', label: 'Kho (kf)', placeholder: 'Mã kho' },
          { name: 'lx', label: 'Loại (lx)', placeholder: 'Lãi hay lỗ' }
        ]}
        submitLabel='Tìm phiếu lãi/lỗ'
        kind='BLOCKED-NO-API'
        endpoint='ProfitAndLossController.Syyy / QueryProfitAndLoss / LossAndProfitSubmit (HerpDb kc_syyy)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

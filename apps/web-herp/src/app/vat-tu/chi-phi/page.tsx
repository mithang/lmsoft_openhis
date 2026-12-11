import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /vat-tu/chi-phi — Khoản thu chi vật tư.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ChiPhiPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Khoản thu chi vật tư</h1>
      <p className="mt-1 text-sm text-slate-600">
        Khoản thu/chi gắn với vật tư (sfxm/sfdl): tra cứu theo đại loại phí, thêm/sửa/xóa khoản thu chi.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="ProductSfxmController.GetProductSfxmGridJson / GetAllSfdl / SubmitForm (HerpDb wz_sfxm)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm khoản thu chi” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'sfdl', label: 'Đại loại phí (sfdl)', placeholder: 'Mã đại loại phí' },
          { name: 'sfxm', label: 'Khoản thu chi (sfxm)', placeholder: 'Mã khoản thu chi' }
        ]}
        submitLabel='Tìm khoản thu chi'
        kind='BLOCKED-NO-API'
        endpoint='ProductSfxmController.GetProductSfxmGridJson / GetAllSfdl / SubmitForm (HerpDb wz_sfxm)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

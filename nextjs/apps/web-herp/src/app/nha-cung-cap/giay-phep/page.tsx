import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nha-cung-cap/giay-phep — Giấy phép nhà cung cấp.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function GiayPhepPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Giấy phép nhà cung cấp</h1>
      <p className="mt-1 text-sm text-slate-600">
        Giấy phép của nhà cung cấp: loại giấy phép, giấy phép theo nhà cung cấp, hồ sơ giấy phép đính kèm.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="LicenceController.GetLicenceGridJson / SubmitLicenceForm / GetFileUrl (HerpDb lic_*)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm giấy phép” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'gys', label: 'Nhà cung cấp (gys)', placeholder: 'Mã nhà cung cấp' },
          { name: 'licType', label: 'Loại giấy phép (licType)', placeholder: 'Mã loại giấy phép' }
        ]}
        submitLabel='Tìm giấy phép'
        kind='BLOCKED-NO-API'
        endpoint='LicenceController.GetLicenceGridJson / SubmitLicenceForm / GetFileUrl (HerpDb lic_*)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

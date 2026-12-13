import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nha-cung-cap — Nhà cung cấp.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function NhaCungCapPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhà cung cấp</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhà cung cấp vật tư: tra cứu, thêm/sửa/xóa, quản lý người liên hệ, xem nhà sản xuất đi kèm.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="SupplierController.GetSupplierGridJson / SubmitForm / SubmitContacts (HerpDb gys_supplier)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm nhà cung cấp” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'gysCode', label: 'Mã NCC (gysCode)', placeholder: 'Mã nhà cung cấp' },
          { name: 'gysName', label: 'Tên NCC (gysName)', placeholder: 'Tên nhà cung cấp' }
        ]}
        submitLabel='Tìm nhà cung cấp'
        kind='BLOCKED-NO-API'
        endpoint='SupplierController.GetSupplierGridJson / SubmitForm / SubmitContacts (HerpDb gys_supplier)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

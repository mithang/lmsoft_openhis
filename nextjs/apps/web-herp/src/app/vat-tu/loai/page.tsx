import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /vat-tu/loai — Loại vật tư.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function LoaiVatTuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Loại vật tư</h1>
      <p className="mt-1 text-sm text-slate-600">
        Phân loại vật tư theo cây loại: thêm/sửa/xóa loại, xem cây loại vật tư dùng cho danh mục.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="ProductTypeController.GetTypeGridJson / SubmitForm (HerpDb wz_type)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm loại vật tư” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'typeCode', label: 'Mã loại (typeCode)', placeholder: 'Mã loại vật tư' },
          { name: 'typeName', label: 'Tên loại (typeName)', placeholder: 'Tên loại vật tư' }
        ]}
        submitLabel='Tìm loại vật tư'
        kind='BLOCKED-NO-API'
        endpoint='ProductTypeController.GetTypeGridJson / SubmitForm (HerpDb wz_type)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

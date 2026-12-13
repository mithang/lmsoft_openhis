import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho/het-han — Vật tư hết hạn.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function HetHanPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vật tư hết hạn</h1>
      <p className="mt-1 text-sm text-slate-600">
        Vật tư sắp hết hạn / đã hết hạn theo lô: tra cứu theo kho và hạn dùng để xử lý trước khi xuất — cảnh báo cố định, không toast.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="StorageController.ExpiredStorageQuery / GetExpiredStorageDetail (HerpDb kf_kcxx, lô/hạn dùng)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm vật tư hết hạn” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'kf', label: 'Kho (kf)', placeholder: 'Mã kho' },
          { name: 'jsrq', label: 'Hạn dùng đến (jsrq)', placeholder: '' }
        ]}
        submitLabel='Tìm vật tư hết hạn'
        kind='BLOCKED-NO-API'
        endpoint='StorageController.ExpiredStorageQuery / GetExpiredStorageDetail (HerpDb kf_kcxx, lô/hạn dùng)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

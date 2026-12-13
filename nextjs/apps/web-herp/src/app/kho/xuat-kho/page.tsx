import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho/xuat-kho — Xuất kho.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function XuatKhoPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xuất kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Xuất vật tư khỏi kho cho khoa sử dụng: tạo phiếu xuất (ckdh), xuất chi tiết theo lô, lưu phiếu xuất.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="StorageController.OutStorage / GetNewCkdh / SaveOutStorageInfo (HerpDb kf_crkmx, ck)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm phiếu xuất kho” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'ckdh', label: 'Số phiếu xuất (ckdh)', placeholder: 'Số phiếu xuất kho' },
          { name: 'ks', label: 'Khoa nhận (ks)', placeholder: 'Mã khoa nhận' },
          { name: 'kf', label: 'Kho (kf)', placeholder: 'Mã kho xuất' }
        ]}
        submitLabel='Tìm phiếu xuất kho'
        kind='BLOCKED-NO-API'
        endpoint='StorageController.OutStorage / GetNewCkdh / SaveOutStorageInfo (HerpDb kf_crkmx, ck)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

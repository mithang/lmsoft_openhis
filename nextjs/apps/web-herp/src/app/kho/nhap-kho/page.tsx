import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho/nhap-kho — Nhập kho.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function NhapKhoPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhập kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhập vật tư vào kho theo phiếu mua: tạo phiếu nhập (rkdh), nhập chi tiết theo lô/hạn dùng, lưu tạm hoặc lưu chính thức.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="StorageController.InStorage / GenerateRkdh / SaveInStorageInfo (HerpDb kf_crkmx, rk)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm phiếu nhập kho” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'rkdh', label: 'Số phiếu nhập (rkdh)', placeholder: 'Số phiếu nhập kho' },
          { name: 'cgdh', label: 'Số đơn mua (cgdh)', placeholder: 'Số đơn mua hàng' },
          { name: 'kf', label: 'Kho (kf)', placeholder: 'Mã kho nhập' }
        ]}
        submitLabel='Tìm phiếu nhập kho'
        kind='BLOCKED-NO-API'
        endpoint='StorageController.InStorage / GenerateRkdh / SaveInStorageInfo (HerpDb kf_crkmx, rk)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

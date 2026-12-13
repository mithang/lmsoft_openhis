import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho/kiem-ke — Kiểm kê kho.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function KiemKePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Kiểm kê kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Kiểm kê định kỳ: bắt đầu kiểm kê (StartInventory), nhập số lượng thực tế theo lô, lưu và kết thúc kiểm kê (EndInventory).
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="StockInventoryController.StartInventory / SaveInventory / EndInventory (HerpDb kc_pd)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm phiếu kiểm kê” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'pddh', label: 'Số phiếu kiểm kê (pddh)', placeholder: 'Số phiếu kiểm kê' },
          { name: 'kf', label: 'Kho (kf)', placeholder: 'Mã kho kiểm kê' },
          { name: 'pc', label: 'Đợt kiểm kê (pc)', placeholder: 'Mã đợt kiểm kê' }
        ]}
        submitLabel='Tìm phiếu kiểm kê'
        kind='BLOCKED-NO-API'
        endpoint='StockInventoryController.StartInventory / SaveInventory / EndInventory (HerpDb kc_pd)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

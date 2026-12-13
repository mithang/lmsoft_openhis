import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mua-hang/tra-cuu — Tra cứu mua hàng (YY).
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function TraCuuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu mua hàng (YY)</h1>
      <p className="mt-1 text-sm text-slate-600">
        Các tra cứu mua hàng theo mẫu báo cáo YY151–YY164 của bản gốc: mua theo khoa, theo nhà cung cấp, theo thời gian. Trang gộp các action QueryYY151–QueryYY164.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="PurchaseController.GetGridJsonYY151–YY164 (HerpDb cg_*)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tra cứu” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'ksrq', label: 'Từ ngày (ksrq)', placeholder: '' },
          { name: 'jsrq', label: 'Đến ngày (jsrq)', placeholder: '' },
          { name: 'gys', label: 'Nhà cung cấp (gys)', placeholder: 'Mã nhà cung cấp' }
        ]}
        submitLabel='Tra cứu'
        kind='BLOCKED-NO-API'
        endpoint='PurchaseController.GetGridJsonYY151–YY164 (HerpDb cg_*)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}

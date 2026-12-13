import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mua-thuoc — Mua thuốc / Đặt hàng.
 * Gốc .NET: Areas/OutOrInStoredManage PurchaseController (31 action) + Areas/PurchaseManage PurchaseController; GetPurchaseGridJson(pagination, kssj, jssj, ddzt, yyjhdh, gysCode, ddbh, ddyy)

 */
export default async function PurchasePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mua thuốc / Đặt hàng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Kế hoạch mua thuốc và đơn đặt hàng nhà cung cấp: theo dõi trạng thái đơn từ lập kế hoạch tới nhập kho.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — PurchaseRepo.GetPurchaseGridJson (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc của GetPurchaseGridJson. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả đơn giả.'
        fields={[
          { name: 'yyjhdh', label: 'Số kế hoạch (yyjhdh)', placeholder: 'Số kế hoạch mua, vd KHMS…' },
          { name: 'gysCode', label: 'Mã nhà cung cấp (gysCode)', placeholder: 'Mã nhà cung cấp' },
          { name: 'ddbh', label: 'Số đơn đặt hàng (ddbh)', placeholder: 'Số đơn đặt hàng' },
          { name: 'ddzt', label: 'Trạng thái đơn (ddzt)', placeholder: '0 chờ duyệt / 1 đã duyệt…' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm đơn đặt hàng'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — PurchaseRepo.GetPurchaseGridJson (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chung-tu-nhap-xuat — Chứng từ nhập / xuất.
 * Gốc .NET: Areas/BillManage OutOrInStorageBillController (8 action); GetBillStoreGridJson(pagination, kssj, jssj, fph, fpzt)

 */
export default async function BillPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chứng từ nhập / xuất</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chứng từ nhập/xuất kho: tra cứu phiếu, hóa đơn và trạng thái hạch toán của từng chứng từ.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — PurchaseBillRepo.GetBillStoreGridJson (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc của GetBillStoreGridJson. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả chứng từ giả.'
        fields={[
          { name: 'fph', label: 'Số hóa đơn (fph)', placeholder: 'Số hóa đơn chứng từ' },
          { name: 'fpzt', label: 'Trạng thái hóa đơn (fpzt)', placeholder: '' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm chứng từ'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — PurchaseBillRepo.GetBillStoreGridJson (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}

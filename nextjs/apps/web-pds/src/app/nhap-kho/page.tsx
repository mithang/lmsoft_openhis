import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nhap-kho — Nhập kho thuốc.
 * Gốc .NET: DrugStorageController.InStorage + SaveInStorageInfo (SysMedicineStorageIOReceiptEntity crkdj/crkdjmx); Views/DrugStorage/InStorage.cshtml

 */
export default async function InStoragePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhập kho thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Phiếu nhập kho thuốc: nhập theo đơn mua, xác nhận số lượng, lô và hạn dùng trước khi ghi nhận tồn kho.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — DrugStorageApp / DrugStorageDmnService.SaveInStorageInfo (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc (số chứng từ, khoảng ngày). Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả phiếu giả.'
        fields={[
          { name: 'djh', label: 'Số chứng từ (djh)', placeholder: 'Số phiếu nhập kho' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm phiếu nhập kho'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — DrugStorageApp / DrugStorageDmnService.SaveInStorageInfo (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}

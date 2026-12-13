import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { StockSearch } from '@/components/StockSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho/ton-kho — Tồn kho vật tư.
 * Gốc .NET: StorageController.WarehouseStorageQuery / GetWarehouseStorage /
 * GetWarehouseStorageDetail + StockQueryByWarehouse + DepartmentStockListQuery.
 * K27-D1: giá trị kho tiếng Trung trong Base DB (wz_crkfs) là data decision —
 * không tự dịch bừa, không hiển thị giá trị đó ở đây.
 */
export default async function TonKhoPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tồn kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tồn kho vật tư theo kho, theo lô và hạn dùng: tra cứu tồn kho theo kho, xem chi tiết tồn theo lô, tồn kho của khoa. Luồng chuẩn SCM: tồn kho là kết quả của nhập – xuất – kiểm kê, luôn đối chiếu theo lô/hạn dùng.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="StorageController.WarehouseStorageQuery / GetWarehouseStorage (HerpDb kf_kcxx)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tồn kho vào Herp.API 5336."
      />
      <StockSearch />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { StockSearch } from '@/components/StockSearch';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-ton-kho — Tra cứu tồn kho thuốc (tính năng #82, dot-73).
 * Dữ liệu THẬT qua BFF /api/pds/stock: PDS.API 5337 `Stock/query` (tồn kho theo
 * kho: kscl/djsl/kysl, đơn vị nhỏ) + danh mục thuốc 8016 `GetMedicineList`
 * (đơn vị/quy cách/nhà sản xuất/ypId). Gốc .NET: Areas/StorageManage
 * DrugStockSearchController (17 action).
 *
 * Giới hạn thật (ghi rõ trên giao diện, không bịa): API tồn kho KHÔNG trả
 * lô/hạn dùng/nhà cung cấp — không lọc được "sắp hết hạn", không có lịch sử
 * nhập/xuất theo lô. Nhập/xuất/điều chỉnh/kiểm kê/đặt hàng là ghi, chờ quyết #1.
 * Trang /ton-kho (mô-đun DrugStorage rộng hơn, gồm nhập/xuất) vẫn BLOCKED như cũ.
 */
export default async function DrugStockSearchPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu tồn kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu tồn kho thuốc theo kho: chọn kho rồi xem bảng thuốc trong kho (tên, quy cách, đơn vị, tồn
        kho, đóng băng, khả dụng). Lọc “sắp hết hàng” theo ngưỡng khả dụng — ngưỡng mặc định 10, dược sĩ
        tự đổi được. Bấm “Xem” một dòng để xem chi tiết thuốc và các dược đã được ủy quyền cho thuốc đó.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        <strong>Chưa làm được:</strong> API tồn kho không trả lô và hạn dùng nên trang này không lọc được
        thuốc “sắp hết hạn” và không có lịch sử nhập/xuất theo lô; nhập/xuất/điều chỉnh/kiểm kê/đặt hàng
        là thao tác ghi, chưa mở.
      </p>

      <StockSearch />
    </Shell>
  );
}

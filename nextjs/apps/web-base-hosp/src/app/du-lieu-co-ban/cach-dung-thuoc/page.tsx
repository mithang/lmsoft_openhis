import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Cách dùng thuốc (SysMedicineUsage).
 * Dữ liệu gốc: SysMedicineUsage/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Cách dùng thuốc"
      intro="Cách dùng thuốc (SysMedicineUsage): danh mục cách dùng (uống, tiêm, bôi...) + loại thuốc. Dữ liệu tham chiếu thật (43 mục) cũng có ở trang chủ qua BaseAPI AllowAnonymous."
      controller="SysMedicineUsage"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineUsage/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "yfmc", label: "Tên cách dùng", placeholder: "Tên cách dùng" },
          { name: "yfCode", label: "Mã cách dùng", placeholder: "Mã cách dùng" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "yplx", label: "Loại thuốc", placeholder: "Loại thuốc" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu cách dùng"
      gridCaption="Danh sách cách dùng thuốc"
    />
  );
}

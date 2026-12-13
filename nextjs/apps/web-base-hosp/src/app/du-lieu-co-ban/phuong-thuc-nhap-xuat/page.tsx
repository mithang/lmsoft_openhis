import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phương thức nhập/xuất thuốc (SysMedicineStorageIOMode).
 * Dữ liệu gốc: SysMedicineStorageIOMode/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Phương thức nhập/xuất thuốc"
      intro="Phương thức nhập/xuất thuốc (SysMedicineStorageIOMode): danh mục phương thức nhập/xuất kho dược."
      controller="SysMedicineStorageIOMode"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineStorageIOMode/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "crkfsmc", label: "Tên phương thức", placeholder: "Tên phương thức" },
          { name: "crkfsCode", label: "Mã phương thức", placeholder: "Mã phương thức" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu phương thức"
      gridCaption="Danh sách phương thức nhập/xuất"
    />
  );
}

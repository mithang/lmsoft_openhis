import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Nhà cung cấp thuốc (MedicineSupplier).
 * Dữ liệu gốc: MedicineSupplier/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Nhà cung cấp thuốc"
      intro="Nhà cung cấp thuốc (SysMedicineSupplier): danh mục nhà cung cấp dược."
      controller="MedicineSupplier"
      kind="BLOCKED-NO-API"
      endpoint="MedicineSupplier/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "gysmc", label: "Tên nhà cung cấp", placeholder: "Tên nhà cung cấp" },
          { name: "gysCode", label: "Mã nhà cung cấp", placeholder: "Mã nhà cung cấp" },
          { name: "Dz", label: "Địa chỉ", placeholder: "Địa chỉ" },
          { name: "Lxdh", label: "Điện thoại", placeholder: "Điện thoại" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" },
          { name: "Bz", label: "Ghi chú", placeholder: "Ghi chú" },
          { name: "gymsc", label: "Tên cung ứng", placeholder: "Tên cung ứng" }]}
      submitLabel="Lưu nhà cung cấp"
      gridCaption="Danh sách nhà cung cấp"
    />
  );
}

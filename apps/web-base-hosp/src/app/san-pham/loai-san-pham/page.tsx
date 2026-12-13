import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Loại sản phẩm (ProductType).
 * Dữ liệu gốc: ProductType/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Loại sản phẩm"
      intro="Loại sản phẩm (SysProductType): cây loại sản phẩm dùng chung."
      controller="ProductType"
      kind="BLOCKED-NO-API"
      endpoint="ProductType/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "parentId", label: "Loại cha", placeholder: "Loại cha" },
          { name: "name", label: "Tên loại", placeholder: "Tên loại" },
          { name: "remark", label: "Ghi chú", placeholder: "Ghi chú" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu loại sản phẩm"
      gridCaption="Danh sách loại sản phẩm"
    />
  );
}

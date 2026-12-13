import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phương thức nhập/xuất (ProductCrkfs).
 * Dữ liệu gốc: ProductCrkfs/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Phương thức nhập/xuất"
      intro="Phương thức nhập/xuất sản phẩm (SysProductCrkfs): danh mục phương thức nhập/xuất kho sản phẩm."
      controller="ProductCrkfs"
      kind="BLOCKED-NO-API"
      endpoint="ProductCrkfs/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "crkbz", label: "Ghi chú nhập/xuất", placeholder: "Ghi chú nhập/xuất" },
          { name: "crkfsmc", label: "Tên phương thức", placeholder: "Tên phương thức" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu phương thức"
      gridCaption="Danh sách phương thức nhập/xuất"
    />
  );
}

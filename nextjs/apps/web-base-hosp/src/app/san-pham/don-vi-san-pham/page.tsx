import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Đơn vị sản phẩm (ProductUnit).
 * Dữ liệu gốc: ProductUnit/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Đơn vị sản phẩm"
      intro="Đơn vị sản phẩm (SysProductUnit): danh mục đơn vị tính của sản phẩm."
      controller="ProductUnit"
      kind="BLOCKED-NO-API"
      endpoint="ProductUnit/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "name", label: "Tên đơn vị", placeholder: "Tên đơn vị" },
          { name: "remark", label: "Ghi chú", placeholder: "Ghi chú" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu đơn vị sản phẩm"
      gridCaption="Danh sách đơn vị sản phẩm"
    />
  );
}

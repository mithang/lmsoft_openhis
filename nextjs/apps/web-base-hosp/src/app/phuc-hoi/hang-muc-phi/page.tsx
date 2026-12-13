import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Hạng mục phí phục hồi (RehabChargeItem).
 * Dữ liệu gốc: RehabChargeItem/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Hạng mục phí phục hồi"
      intro="Hạng mục phí phục hồi (SysRehabChargeItem): danh mục hạng mục thu phí phục hồi + liên hệ phân loại phí hệ thống (sfflCode). Deferred K10-06: bảng xt_sffl thiếu (vendor DDL) — GetsfflBindSelect không có dữ liệu nguồn, không tự tạo bảng."
      controller="RehabChargeItem"
      kind="BLOCKED-NO-API"
      endpoint="RehabChargeItem/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "Name", label: "Tên hạng mục", placeholder: "Tên hạng mục" },
          { name: "Code", label: "Mã hạng mục", placeholder: "Mã hạng mục" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "sfflCode", label: "Mã phân loại phí", placeholder: "Mã phân loại phí" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu hạng mục phí"
      gridCaption="Danh sách hạng mục phí phục hồi"
    />
  );
}

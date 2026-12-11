import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phòng bệnh (SysWardRoom).
 * Dữ liệu gốc: SysWardRoom/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Phòng bệnh"
      intro="Phòng bệnh (SysWardRoom): danh mục phòng trong khu + khoa phụ trách."
      controller="SysWardRoom"
      kind="BLOCKED-NO-API"
      endpoint="SysWardRoom/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "bqCode", label: "Mã khu", placeholder: "Mã khu" },
          { name: "bfNo", label: "Số phòng", placeholder: "Số phòng" },
          { name: "bfCode", label: "Mã phòng", placeholder: "Mã phòng" },
          { name: "ksCode", label: "Mã khoa", placeholder: "Mã khoa" },
          { name: "bz", label: "Ghi chú", placeholder: "Ghi chú" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu phòng bệnh"
      gridCaption="Danh sách phòng bệnh"
    />
  );
}

import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Khoa / Phòng (Department).
 * Dữ liệu gốc: Department/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Khoa / Phòng"
      intro="Khoa/phòng khám chữa bệnh (SysDepartment): cây khoa + thông tin từng khoa, gồm mã khoa BHYT và liên hệ giường bệnh (WardInfo)."
      controller="Department"
      kind="BLOCKED-NO-API"
      endpoint="Department/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "ParentId", label: "Khoa cha", placeholder: "Khoa cha" },
          { name: "Name", label: "Tên khoa", placeholder: "Tên khoa" },
          { name: "Code", label: "Mã khoa", placeholder: "Mã khoa" },
          { name: "ybksbm", label: "Mã khoa BHYT", placeholder: "Mã khoa BHYT" },
          { name: "mzzybz", label: "Cờ BHYT", placeholder: "Cờ BHYT" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "yjbz", label: "Cờ hiệu lực", placeholder: "Cờ hiệu lực" }]}
      submitLabel="Lưu khoa/phòng"
      gridCaption="Danh sách khoa/phòng"
    />
  );
}

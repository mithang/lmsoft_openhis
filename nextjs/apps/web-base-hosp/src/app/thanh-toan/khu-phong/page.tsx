import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Khu / Buồng bệnh (Ward).
 * Dữ liệu gốc: Ward/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Khu / Buồng bệnh"
      intro="Khu / buồng bệnh (SysWard): danh mục khu bệnh + mã khoa trưởng/y tá trưởng."
      controller="Ward"
      kind="BLOCKED-NO-API"
      endpoint="Ward/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "bqmc", label: "Tên khu", placeholder: "Tên khu" },
          { name: "bqCode", label: "Mã khu", placeholder: "Mã khu" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "kzr_gh", label: "Mã khoa trưởng", placeholder: "Mã khoa trưởng" },
          { name: "hsz_gh", label: "Mã y tá trưởng", placeholder: "Mã y tá trưởng" },
          { name: "kfzlsz_gh", label: "Mã trưởng khoa", placeholder: "Mã trưởng khoa" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu khu bệnh"
      gridCaption="Danh sách khu bệnh"
    />
  );
}

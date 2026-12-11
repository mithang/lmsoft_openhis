import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Tần suất y lệnh (SysMedicalOrderFrequency).
 * Dữ liệu gốc: SysMedicalOrderFrequency/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Tần suất y lệnh"
      intro="Tần suất y lệnh (SysMedicalOrderFrequency): danh mục tần suất thực hiện y lệnh (số lần, chu kỳ, thời gian)."
      controller="SysMedicalOrderFrequency"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicalOrderFrequency/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "yzpcmc", label: "Tên tần suất", placeholder: "Tên tần suất" },
          { name: "yzpcmcsm", label: "Mô tả", placeholder: "Mô tả" },
          { name: "yzpcCode", label: "Mã tần suất", placeholder: "Mã tần suất" },
          { name: "zxcs", label: "Số lần thực hiện", placeholder: "Số lần thực hiện" },
          { name: "zxzq", label: "Chu kỳ", placeholder: "Chu kỳ" },
          { name: "zxzqdw", label: "Đơn vị chu kỳ", placeholder: "Đơn vị chu kỳ" },
          { name: "zbz", label: "Ghi chú", placeholder: "Ghi chú" },
          { name: "zxsj", label: "Thời gian thực hiện", placeholder: "Thời gian thực hiện" }]}
      submitLabel="Lưu tần suất"
      gridCaption="Danh sách tần suất y lệnh"
    />
  );
}

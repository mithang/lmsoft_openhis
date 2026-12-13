import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Chức vụ (Duty).
 * Dữ liệu gốc: Duty/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Chức vụ"
      intro="Chức vụ trong bệnh viện (SysDuty): danh mục chức vụ dùng cho nhân viên và phân quyền."
      controller="Duty"
      kind="BLOCKED-NO-API"
      endpoint="Duty/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "Name", label: "Tên chức vụ", placeholder: "Tên chức vụ" },
          { name: "Code", label: "Mã chức vụ", placeholder: "Mã chức vụ" },
          { name: "Description", label: "Mô tả", placeholder: "Mô tả" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu chức vụ"
      gridCaption="Danh sách chức vụ"
    />
  );
}

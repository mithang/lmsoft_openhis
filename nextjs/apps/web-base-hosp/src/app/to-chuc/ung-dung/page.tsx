import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Ứng dụng hệ thống (Application).
 * Dữ liệu gốc: Application/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Ứng dụng hệ thống"
      intro="Ứng dụng đã đăng ký trong hệ thống (SysApplication): tên + host + trạng thái; trang cơ sở của ứng dụng (Organizes) gán cơ sở được phép dùng ứng dụng."
      controller="Application"
      kind="BLOCKED-NO-API"
      endpoint="Application/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "Id", label: "Id ứng dụng", placeholder: "Id ứng dụng" },
          { name: "Name", label: "Tên ứng dụng", placeholder: "Tên ứng dụng" },
          { name: "Host", label: "Host", placeholder: "Host" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu ứng dụng"
      gridCaption="Danh sách ứng dụng"
    />
  );
}

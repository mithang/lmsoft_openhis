import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Dự án / gói mẫu (Project).
 * Dữ liệu gốc: Project/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Dự án / gói mẫu"
      intro="Dự án / gói mẫu (SysProject): cây dự án + chi tiết mẫu gộp thuốc/vật tư."
      controller="Project"
      kind="BLOCKED-NO-API"
      endpoint="Project/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[]}
      submitLabel="Lưu dự án"
      gridCaption="Danh sách dự án"
      formNote="Controller gốc có 3 action trả View() (ProjectType/ProjectTypeForm/ProjectTypeChildForm) nhưng KHÔNG có file .cshtml nào — bản .NET lỗi lookup view; trang Next.js dựng khung theo action gốc, không bịa form."
    />
  );
}

import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Nhân viên (Staff).
 * Dữ liệu gốc: Staff/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Nhân viên"
      intro="Nhân viên bệnh viện (SysStaff): hồ sơ nhân viên, chức vụ, khoa, giường phụ trách và hội chẩn. Xuất Excel gốc (OutpatientExport) cũng đọc DB trực tiếp nên cùng trạng thái chặn."
      controller="Staff"
      kind="BLOCKED-NO-API"
      endpoint="Staff/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "DepartmentCode", label: "Mã khoa", placeholder: "Mã khoa" },
          { name: "Name", label: "Họ tên", placeholder: "Họ tên" },
          { name: "Gender", label: "Giới tính", placeholder: "Giới tính" },
          { name: "gh", label: "Mã nhân viên", placeholder: "Mã nhân viên" },
          { name: "kflb", label: "Loại kho", placeholder: "Loại kho" },
          { name: "zjh", label: "Số CMND", placeholder: "Số CMND" },
          { name: "zc", label: "Chức danh", placeholder: "Chức danh" },
          { name: "HeadIcon", label: "Ảnh đại diện", placeholder: "Ảnh đại diện" },
          { name: "MobilePhone", label: "Điện thoại", placeholder: "Điện thoại" }]}
      submitLabel="Lưu nhân viên"
      gridCaption="Danh sách nhân viên"
    />
  );
}

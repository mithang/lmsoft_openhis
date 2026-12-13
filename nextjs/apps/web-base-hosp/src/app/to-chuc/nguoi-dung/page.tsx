import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Người dùng (User).
 * Dữ liệu gốc: User/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Người dùng"
      intro="Tài khoản người dùng hệ thống (SysUser): tài khoản, ngôn ngữ, mật khẩu, trạng thái; đổi mật khẩu quản trị (RevisePassword), khóa/mở tài khoản, chọn nhân viên liên kết và gán vai trò — tất cả đều đọc/ghi DB trực tiếp nên cùng trạng thái chặn."
      controller="User"
      kind="BLOCKED-NO-API"
      endpoint="User/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "Account", label: "Tài khoản", placeholder: "Tài khoản" },
          { name: "LanguageType", label: "Ngôn ngữ", placeholder: "Ngôn ngữ" },
          { name: "UserPassword", label: "Mật khẩu", placeholder: "Mật khẩu" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" }]}
      submitLabel="Lưu người dùng"
      gridCaption="Danh sách người dùng"
    />
  );
}

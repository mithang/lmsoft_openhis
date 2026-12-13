import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Đăng ký truy cập (API) (Registor).
 * Dữ liệu gốc: Registor/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Đăng ký truy cập (API)"
      intro="Đăng ký truy cập API (SysRegistor): đăng ký ứng dụng truy cập + khóa truy cập (GetAccessKey). Khóa truy cập là thông tin nhạy cảm — BFF không hiển thị hay sinh khóa giả."
      controller="Registor"
      kind="BLOCKED-NO-API"
      endpoint="Registor/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "RegName", label: "Tên đăng ký", placeholder: "Tên đăng ký" },
          { name: "RegCode", label: "Mã đăng ký", placeholder: "Mã đăng ký" },
          { name: "AuthToken", label: "Token ủy quyền", placeholder: "Token ủy quyền" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "Memo", label: "Ghi chú", placeholder: "Ghi chú" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" },
          { name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "accesskey", label: "Khóa truy cập", placeholder: "Khóa truy cập" }]}
      submitLabel="Lưu đăng ký"
      gridCaption="Danh sách đăng ký truy cập"
    />
  );
}

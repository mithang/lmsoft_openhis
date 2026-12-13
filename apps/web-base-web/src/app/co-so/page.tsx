import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quản lý cơ sở (Organize/Index + Form).
 * Dữ liệu gốc: Organize/GetGridJson + GetFormJson + SubmitForm → ISysOrganizeRepository (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Quản lý cơ sở"
      intro="Tổ chức / cơ sở khám chữa bệnh (SysOrganize): cây cơ sở + thông tin từng cơ sở. Trang gốc .NET có thêm trang chi tiết (Details) và trang ứng dụng của cơ sở (Applications)."
      controller="Organize"
      kind="BLOCKED-NO-API"
      endpoint="Organize/GetGridJson + GetFormJson + SubmitForm → ISysOrganizeRepository (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'Name', label: 'Tên cơ sở', placeholder: 'Tên đầy đủ' },
          { name: 'ShortName', label: 'Tên viết tắt', placeholder: 'Tên ngắn' },
          { name: 'Code', label: 'Mã cơ sở', placeholder: 'Mã duy nhất' },
          { name: 'CategoryCode', label: 'Loại cơ sở', placeholder: 'Mã loại' },
          { name: 'ParentId', label: 'Cơ sở cha', placeholder: 'Id cơ sở cấp trên' },
          { name: 'TopOrganizeId', label: 'Tổ chức cấp cao nhất', placeholder: 'Id top org' },
          { name: 'Address', label: 'Địa chỉ', placeholder: 'Địa chỉ cơ sở' },
          { name: 'TelePhone', label: 'Điện thoại', placeholder: 'Số điện thoại' },
          { name: 'Email', label: 'Email', placeholder: 'Địa chỉ email' },
          { name: 'Fax', label: 'Fax', placeholder: 'Số fax' },
          { name: 'WeChat', label: 'WeChat', placeholder: 'Tài khoản WeChat' },
          { name: 'Description', label: 'Mô tả', placeholder: 'Ghi chú' },
          { name: 'px', label: 'Thứ tự', placeholder: 'Số thứ tự hiển thị' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu cơ sở"
      gridCaption="Danh sách cơ sở"
    />
  );
}

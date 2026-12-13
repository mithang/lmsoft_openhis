import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Vị trí hệ thống (Duty/Index + Form).
 * Dữ liệu gốc: Duty/GetGridJson + GetFormJson + SubmitForm → ISysDutyRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Vị trí hệ thống"
      intro="Vị trí / chức danh hệ thống (SysDuty): mã + tên + mô tả + thứ tự."
      controller="Duty"
      kind="BLOCKED-NO-API"
      endpoint="Duty/GetGridJson + GetFormJson + SubmitForm → ISysDutyRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'Code', label: 'Mã vị trí', placeholder: 'Mã duy nhất' },
          { name: 'Name', label: 'Tên vị trí', placeholder: 'Tên hiển thị' },
          { name: 'Description', label: 'Mô tả', placeholder: 'Ghi chú' },
          { name: 'px', label: 'Thứ tự', placeholder: 'Số thứ tự hiển thị' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu vị trí"
      gridCaption="Danh sách vị trí hệ thống"
    />
  );
}

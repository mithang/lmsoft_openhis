import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quốc tịch hệ thống (SysNationality/Index + Form).
 * Dữ liệu gốc: SysNationality/GetGridJson + GetFormJson + SubmitForm → ISysNationalityRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Quốc tịch hệ thống"
      intro="Quốc tịch hệ thống (SysNationality): mã + tên quốc tịch."
      controller="SysNationality"
      kind="BLOCKED-NO-API"
      endpoint="SysNationality/GetGridJson + GetFormJson + SubmitForm → ISysNationalityRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'gjCode', label: 'Mã quốc tịch', placeholder: 'Mã duy nhất' },
          { name: 'gjmc', label: 'Tên quốc tịch', placeholder: 'VD: Việt Nam' },
          { name: 'px', label: 'Thứ tự', placeholder: 'Số thứ tự hiển thị' },
          { name: 'py', label: 'Mã vần', placeholder: 'Mã pinyin/vần' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu quốc tịch"
      gridCaption="Danh sách quốc tịch hệ thống"
    />
  );
}

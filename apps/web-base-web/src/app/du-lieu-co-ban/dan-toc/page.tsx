import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Dân tộc hệ thống (SysNation/Index + Form).
 * Dữ liệu gốc: SysNation/GetGridJson + GetFormJson + SubmitForm → ISysNationRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Dân tộc hệ thống"
      intro="Dân tộc hệ thống (SysNation): mã + tên dân tộc."
      controller="SysNation"
      kind="BLOCKED-NO-API"
      endpoint="SysNation/GetGridJson + GetFormJson + SubmitForm → ISysNationRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'mzCode', label: 'Mã dân tộc', placeholder: 'Mã duy nhất' },
          { name: 'mzmc', label: 'Tên dân tộc', placeholder: 'VD: Kinh' },
          { name: 'px', label: 'Thứ tự', placeholder: 'Số thứ tự hiển thị' },
          { name: 'py', label: 'Mã vần', placeholder: 'Mã pinyin/vần' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu dân tộc"
      gridCaption="Danh sách dân tộc hệ thống"
    />
  );
}

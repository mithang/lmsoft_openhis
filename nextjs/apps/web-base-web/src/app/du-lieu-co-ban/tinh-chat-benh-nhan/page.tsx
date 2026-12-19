import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';
import { BRXZLB_LABELS } from '@/lib/code-labels';

export const dynamic = 'force-dynamic';

/**
 * Tính chất bệnh nhân (GetsysPatientNatureList) — 3 dòng thật qua
 * BaseAPI POST api/organize/GetsysPatientNatureList. Cột thật: brxz / brxzmc / py / brxzlb.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Tính chất bệnh nhân"
      intro={
        <>
          Danh sách 3 tính chất bệnh nhân (tự chi trả, bảo hiểm y tế…) — dùng khi phân loại đối tượng
          khám chữa bệnh. Dữ liệu thật từ hệ thống gốc.
        </>
      }
    >
      <CatalogClient
        slug="tinh-chat-benh-nhan"
        testId="tinh-chat-benh-nhan"
        caption="Danh sách tính chất bệnh nhân"
        searchKeys={['brxzmc', 'brxz', 'py']}
        searchPlaceholder="Tìm kiếm tính chất bệnh nhân (tên / mã / mã vần)"
        columns={[
          { key: 'brxz', header: 'Mã tính chất', mono: true },
          { key: 'brxzmc', header: 'Tên tính chất' },
          { key: 'py', header: 'Mã vần', mono: true },
          { key: 'brxzlb', header: 'Loại thẻ giao dịch', valueLabels: BRXZLB_LABELS },
        ]}
        rowKeyFields={['brxzbh']}
        source="Dữ liệu thật từ hệ thống gốc."
      />
      <BaseCrudClient config={{ title: "Quản trị mục từ điển dùng chung", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsData_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên mục' , required: true}, { name: 'Code', label: 'Mã mục' , required: true}, { name: 'ItemId', label: 'Loại từ điển (ItemId)', required: true, placeholder: 'Mã loại từ điển (ItemId)' }, { name: 'ParentId', label: 'Mục cha (mã)' }, { name: 'Description', label: 'Mô tả', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'ItemsData_GetFormJson', submitAction: 'ItemsData_SubmitForm', note: "Danh sách này là toàn bộ mục từ điển dùng chung, không lọc theo loại từ điển và không phải danh mục tính chất bệnh nhân ở phần đọc phía trên. Trang gốc lọc theo loại được chọn trên cây; khi thêm mới phải nhập ItemId là mã loại từ điển (xem cột Loại từ điển)." }} />
    </CatalogPageShell>
  );
}

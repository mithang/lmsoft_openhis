import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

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
          khám chữa bệnh. Dữ liệu thật qua BaseAPI{' '}
          <code>POST api/organize/GetsysPatientNatureList</code>.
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
          { key: 'brxzlb', header: 'Loại', mono: true },
        ]}
        rowKeyFields={['brxzbh']}
        source="BaseAPI POST api/organize/GetsysPatientNatureList qua BFF GET /api/danh-muc/tinh-chat-benh-nhan."
      />
      <BaseCrudClient config={{ title: "Quản trị mục từ điển (tính chất bệnh nhân)", description: "Đọc/ghi thật qua BaseController (ItemsData) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsData_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên mục' , required: true}, { name: 'Code', label: 'Mã mục' , required: true}, { name: 'ItemId', label: 'Loại từ điển (Id)' }, { name: 'ParentId', label: 'Mục cha (Id)' }, { name: 'Description', label: 'Mô tả', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'ItemsData_GetFormJson', submitAction: 'ItemsData_SubmitForm' }} />
    </CatalogPageShell>
  );
}

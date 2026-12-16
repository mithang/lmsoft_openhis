import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

export const dynamic = 'force-dynamic';

/**
 * Nhóm thu phí (GetsysMajorClassList) — 57 dòng thật qua BaseAPI POST api/organize/GetsysMajorClassList.
 * Cột thật: dlCode / dlmc / py / dllb.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Nhóm thu phí"
      intro={
        <>
          Danh sách 57 nhóm thu phí lớn (phí xét nghiệm, phí khám…) — dùng khi phân loại khoản thu. Dữ liệu
          thật qua BaseAPI <code>POST api/organize/GetsysMajorClassList</code>.
        </>
      }
    >
      <CatalogClient
        slug="nhom-thu-phi"
        testId="nhom-thu-phi"
        caption="Danh sách nhóm thu phí"
        searchKeys={['dlmc', 'dlCode', 'py']}
        searchPlaceholder="Tìm kiếm nhóm thu phí (tên / mã / mã vần)"
        columns={[
          { key: 'dlCode', header: 'Mã nhóm', mono: true },
          { key: 'dlmc', header: 'Tên nhóm thu phí' },
          { key: 'py', header: 'Mã vần', mono: true },
          { key: 'dllb', header: 'Loại', mono: true },
        ]}
        rowKeyFields={['dlId']}
        source="BaseAPI POST api/organize/GetsysMajorClassList qua BFF GET /api/danh-muc/nhom-thu-phi."
      />
      <BaseCrudClient config={{ title: "Quản trị nhóm thu phí", description: "Đọc/ghi thật qua BaseController (ChargeCategory) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'ChargeCategory_GetTreeGridJson', idField: 'Id', fields: [{ name: 'dlCode', label: 'Mã phân loại' , required: true}, { name: 'dlmc', label: 'Tên phân loại' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'ParentId', label: 'Phân loại cha (Id)' }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'zt', label: 'Trạng thái' }], formAction: 'ChargeCategory_GetFormJson', submitAction: 'ChargeCategory_SubmitForm', rowActions: [{ label: 'Đổi trạng thái', action: 'ChargeCategory_UpdateZt', params: { keyValue: 'Id' }, promptField: { name: 'zt', label: 'Trạng thái mới (1/0)' } }] }} />
    </CatalogPageShell>
  );
}

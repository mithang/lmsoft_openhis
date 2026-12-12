import { requireOperator } from '@/lib/require-operator';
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
    </CatalogPageShell>
  );
}

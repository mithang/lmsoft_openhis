import { requireOperator } from '@/lib/require-operator';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

export const dynamic = 'force-dynamic';

/**
 * Sys_Items (GetItemDetailsList) — 72 dòng thật qua BaseAPI POST api/system/GetItemDetailsList.
 * Mỗi dòng là một nhóm mục theo `type`, cột `items` liệt kê các khóa mục trong nhóm.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Sys_Items — từ điển dùng chung"
      intro={
        <>
          Danh sách 72 nhóm mục từ điển dùng chung (Sys_ItemsDetail, zt=1) — mỗi nhóm gồm nhiều mục con
          theo loại. Dữ liệu thật qua BaseAPI <code>POST api/system/GetItemDetailsList</code>.
        </>
      }
    >
      <CatalogClient
        slug="sys-items"
        testId="sys-items"
        caption="Danh sách nhóm Sys_Items"
        searchKeys={['type']}
        searchPlaceholder="Tìm kiếm nhóm (loại)"
        columns={[
          { key: 'type', header: 'Loại', mono: true },
          { key: 'items-count', field: 'items', header: 'Số mục', format: 'count' },
          { key: 'items-keys', field: 'items', header: 'Các mục', format: 'keys' },
        ]}
        rowKeyFields={['type']}
        source="BaseAPI POST api/system/GetItemDetailsList qua BFF GET /api/danh-muc/sys-items."
      />
    </CatalogPageShell>
  );
}

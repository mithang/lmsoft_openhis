import { requireOperator } from '@/lib/require-operator';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

export const dynamic = 'force-dynamic';

/**
 * Phương thức trả tiền mặt (GetSysForCashPayList) — 3 dòng thật qua
 * BaseAPI POST api/system/GetSysForCashPayList. Cột thật: xjzffs / xjzffsmc / zhxz.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Phương thức trả tiền mặt"
      intro={
        <>
          Danh sách 3 phương thức trả tiền mặt (tiền mặt, thanh toán…) — dùng khi ghi nhận hình thức thanh
          toán bằng tiền mặt. Dữ liệu thật qua BaseAPI{' '}
          <code>POST api/system/GetSysForCashPayList</code>.
        </>
      }
    >
      <CatalogClient
        slug="tra-tien-mat"
        testId="tra-tien-mat"
        caption="Danh sách phương thức trả tiền mặt"
        searchKeys={['xjzffsmc', 'xjzffs', 'zhxz']}
        searchPlaceholder="Tìm kiếm phương thức (tên / mã)"
        columns={[
          { key: 'xjzffs', header: 'Mã phương thức', mono: true },
          { key: 'xjzffsmc', header: 'Tên phương thức' },
          { key: 'zhxz', header: 'Tính chất', mono: true },
        ]}
        rowKeyFields={['xjzffsbh']}
        source="BaseAPI POST api/system/GetSysForCashPayList qua BFF GET /api/danh-muc/tra-tien-mat."
      />
    </CatalogPageShell>
  );
}

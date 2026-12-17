import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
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
      <BaseCrudClient config={{ title: "Quản trị mục từ điển (trả tiền mặt)", description: "Đọc/ghi thật qua BaseController (ItemsData) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsData_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên mục' , required: true}, { name: 'Code', label: 'Mã mục' , required: true}, { name: 'ItemId', label: 'Loại từ điển (Id)' }, { name: 'ParentId', label: 'Mục cha (Id)' }, { name: 'Description', label: 'Mô tả', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'ItemsData_GetFormJson', submitAction: 'ItemsData_SubmitForm' }} />
    </CatalogPageShell>
  );
}

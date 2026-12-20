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
          toán bằng tiền mặt. Dữ liệu thật từ hệ thống gốc.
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
          { key: 'zhxz', header: 'Tính chất tài khoản (mã)', mono: true },
        ]}
        rowKeyFields={['xjzffsbh']}
        source="Dữ liệu thật từ hệ thống gốc."
      />
      <BaseCrudClient config={{ title: "Quản trị mục từ điển dùng chung", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsData_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên mục' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'Code', label: 'Mã mục' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true, valueLabels: { 'true': 'Được sửa', 'false': 'Không được sửa', '': 'Không được sửa' } }, { name: 'ItemId', label: 'Loại từ điển', type: 'select', required: true }, { name: 'Description', label: 'Mô tả', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ItemsData_GetFormJson', submitAction: 'ItemsData_SubmitForm', itemsTypeFilter: true, note: "Chọn loại từ điển ở cây phía trên để xem/thêm/sửa các mục của loại đó như trang gốc; danh sách này không phải danh mục phương thức trả tiền mặt ở phần đọc phía trên." }} />
    </CatalogPageShell>
  );
}

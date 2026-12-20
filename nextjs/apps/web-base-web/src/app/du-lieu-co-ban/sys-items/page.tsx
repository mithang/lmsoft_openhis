import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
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
      title="Từ điển dùng chung"
      intro={
        <>
          Danh sách 72 nhóm mục từ điển dùng chung (đang dùng) — mỗi nhóm gồm nhiều mục con
          theo loại. Dữ liệu thật từ hệ thống gốc.
        </>
      }
    >
      <CatalogClient
        slug="sys-items"
        testId="sys-items"
        caption="Danh sách nhóm từ điển"
        searchKeys={['type', 'typeLabel']}
        searchPlaceholder="Tìm kiếm nhóm (loại)"
        columns={[
          { key: 'typeLabel', header: 'Loại' },
          { key: 'items-count', field: 'items', header: 'Số mục', format: 'count' },
          { key: 'items-keys', field: 'items', header: 'Các mục', format: 'keys' },
        ]}
        rowKeyFields={['type']}
        source="Dữ liệu thật từ hệ thống gốc."
      />
      <BaseCrudClient config={{ title: "Quản trị loại từ điển", description: "Đọc/ghi dữ liệu thật, đúng thao tác của hệ thống gốc. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsType_GetTreeGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên loại' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'Code', label: 'Mã loại' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'ParentId', label: 'Loại cha', type: 'select', parentTree: { action: 'ItemsType_GetTreeSelectJson' } }, { name: 'Description', label: 'Mô tả', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ItemsType_GetFormJson', submitAction: 'ItemsType_SubmitForm' }} />
    </CatalogPageShell>
  );
}

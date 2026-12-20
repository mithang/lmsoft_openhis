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
      <BaseCrudClient config={{ title: "Quản trị mục từ điển dùng chung", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsData_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên mục' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'Code', label: 'Mã mục' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true, valueLabels: { 'true': 'Được sửa', 'false': 'Không được sửa', '': 'Không được sửa' } }, { name: 'ItemId', label: 'Loại từ điển', type: 'select', required: true }, { name: 'Description', label: 'Mô tả', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ItemsData_GetFormJson', submitAction: 'ItemsData_SubmitForm', itemsTypeFilter: true, note: "Chọn loại từ điển ở cây phía trên để xem/thêm/sửa các mục của loại đó như trang gốc; danh sách này không phải danh mục tính chất bệnh nhân ở phần đọc phía trên." }} />
    </CatalogPageShell>
  );
}

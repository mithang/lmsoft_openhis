import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

export const dynamic = 'force-dynamic';

/**
 * Đối chiếu mã lỗi (GetSysFailedCodeMessageMapList) — 0 dòng là DỮ LIỆU THẬT:
 * bảng Sys_FailedCodeMessageMapp trên Base DB hiện đang trống (probe dot-55 đã xác minh).
 * Trang hiện trạng thái rỗng trung thực, không bịa dòng nào.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Đối chiếu mã lỗi"
      intro={
        <>
          Bảng ánh xạ mã lỗi hệ thống sang thông báo — dùng khi tra cứu ý nghĩa mã lỗi trả về từ API. Dữ
          liệu thật qua hệ thống gốc.
        </>
      }
    >
      <CatalogClient
        slug="ma-loi"
        testId="ma-loi"
        caption="Danh sách ánh xạ mã lỗi"
        searchKeys={['code', 'msg']}
        searchPlaceholder="Tìm kiếm ánh xạ mã lỗi (mã / thông báo)"
        columns={[
          { key: 'code', header: 'Mã lỗi', mono: true },
          { key: 'msg', header: 'Thông báo' },
        ]}
        rowKeyFields={['code']}
        emptyTitle="Chưa có bản ghi ánh xạ mã lỗi nào trên hệ mẫu"
        emptyDescription="Bảng ánh xạ mã lỗi trên hệ mẫu hiện đang trống — đây là dữ liệu thật, không phải lỗi tải."
        source="Dữ liệu thật từ hệ thống gốc."
      />
      <BaseCrudClient config={{ title: "Quản trị mục từ điển dùng chung", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsData_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên mục' , required: true}, { name: 'Code', label: 'Mã mục' , required: true}, { name: 'ItemId', label: 'Loại từ điển (ItemId)', required: true, placeholder: 'Mã loại từ điển (ItemId)' }, { name: 'ParentId', label: 'Mục cha (mã)' }, { name: 'Description', label: 'Mô tả', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'ItemsData_GetFormJson', submitAction: 'ItemsData_SubmitForm', note: "Danh sách này là toàn bộ mục từ điển dùng chung, không lọc theo loại từ điển và không phải danh mục mã lỗi ở phần đọc phía trên. Trang gốc lọc theo loại được chọn trên cây; khi thêm mới phải nhập ItemId là mã loại từ điển (xem cột Loại từ điển)." }} />
    </CatalogPageShell>
  );
}

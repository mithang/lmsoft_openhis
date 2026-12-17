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
          liệu thật qua BaseAPI <code>POST api/organize/GetSysFailedCodeMessageMapList</code>.
        </>
      }
    >
      <CatalogClient
        slug="ma-loi"
        testId="ma-loi"
        caption="Danh sách map mã lỗi"
        searchKeys={['code', 'message']}
        searchPlaceholder="Tìm kiếm map mã lỗi (mã / thông báo)"
        columns={[
          { key: 'code', header: 'Mã lỗi', mono: true },
          { key: 'message', header: 'Thông báo' },
        ]}
        rowKeyFields={['code']}
        emptyTitle="Chưa có bản ghi map mã lỗi nào trên hệ demo"
        emptyDescription="Bảng Sys_FailedCodeMessageMapp trên hệ demo hiện đang trống — đây là dữ liệu thật, không phải lỗi tải."
        source="BaseAPI POST api/organize/GetSysFailedCodeMessageMapList qua BFF GET /api/danh-muc/ma-loi."
      />
      <BaseCrudClient config={{ title: "Quản trị mục từ điển (mã lỗi)", description: "Đọc/ghi thật qua BaseController (ItemsData) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsData_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên mục' , required: true}, { name: 'Code', label: 'Mã mục' , required: true}, { name: 'ItemId', label: 'Loại từ điển (Id)' }, { name: 'ParentId', label: 'Mục cha (Id)' }, { name: 'Description', label: 'Mô tả', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'ItemsData_GetFormJson', submitAction: 'ItemsData_SubmitForm' }} />
    </CatalogPageShell>
  );
}

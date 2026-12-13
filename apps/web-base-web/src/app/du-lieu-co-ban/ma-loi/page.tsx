import { requireOperator } from '@/lib/require-operator';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

export const dynamic = 'force-dynamic';

/**
 * Map mã lỗi (GetSysFailedCodeMessageMapList) — 0 dòng là DỮ LIỆU THẬT:
 * bảng Sys_FailedCodeMessageMapp trên Base DB hiện đang trống (probe dot-55 đã xác minh).
 * Trang hiện trạng thái rỗng trung thực, không bịa dòng nào.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Map mã lỗi"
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
    </CatalogPageShell>
  );
}

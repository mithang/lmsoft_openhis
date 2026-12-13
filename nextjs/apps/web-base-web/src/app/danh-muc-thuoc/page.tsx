import { Shell } from '@/components/Shell';
import { ServerPagedBrowse } from '@/components/ServerPagedBrowse';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc-thuoc — Danh mục thuốc thật (dot-62 #81).
 * Dữ liệu thật từ WebAPI.Manage 8016 `GetMedicinePage` qua app-token AuthCenter
 * (tổ chức demo: 300 thuốc). Tìm theo tên/mã (keyword), phân trang server,
 * bấm 1 dòng → trang chi tiết `/danh-muc-thuoc/[ypCode]`. Chỉ đọc.
 */
export default async function MedicineListPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục thuốc thật từ WebAPI.Manage (cổng 8016) qua app-token AuthCenter — tổ chức demo, 300 thuốc
        (giá bán lẻ <code>lsj</code> / giá sỉ <code>pfj</code> / mã BHYT <code>ybdm</code> có trong dữ liệu
        trả về; không có giá trúng thầu nên không hiển thị). Tên nhà sản xuất còn tiếng Trung gốc trong dữ
        liệu demo — hiển thị đúng như API trả, không tự dịch.
      </p>
      <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Chỉ đọc — thêm/sửa/khóa danh mục là thao tác ghi, chờ quyết #1.
      </p>
      <ServerPagedBrowse
        apiPath="/api/danh-muc/thuoc"
        defaultParams={{ keyword: '' }}
        fields={[
          {
            name: 'keyword',
            label: 'Tìm theo tên / mã thuốc (keyword)',
            placeholder: 'VD: Aspirin, 00001904-1...',
          },
          {
            name: 'code',
            label: 'Lọc theo nhóm thuốc (dlCode)',
            placeholder: 'VD: 01 — để trống = tất cả',
          },
        ]}
        columns={[
          { key: 'ypCode', label: 'Mã thuốc', field: 'ypCode' },
          { key: 'ypmc', label: 'Tên thuốc', field: 'ypmc' },
          { key: 'jx', label: 'Dạng bào chế (jx)', field: 'jx' },
          { key: 'jl', label: 'Hàm lượng', fields: ['jl', 'jldw'] },
          { key: 'ypgg', label: 'Quy cách', field: 'ypgg' },
          { key: 'lsj', label: 'Giá bán lẻ', field: 'lsj' },
          { key: 'ybdm', label: 'Mã BHYT', field: 'ybdm' },
          { key: 'zt', label: 'Trạng thái', field: 'zt', map: { '1': 'Đang dùng', '0': 'Vô hiệu' } },
        ]}
        rowKeyField="ypCode"
        detailHrefPrefix="/danh-muc-thuoc/"
        pageSize={15}
        caption="Danh sách thuốc"
        emptyTitle="Không tìm thấy thuốc nào"
        emptyDescription="Thử tìm bằng từ khóa khác. Tổ chức demo có 300 thuốc."
        searchLabel="Tìm thuốc"
      />
    </Shell>
  );
}

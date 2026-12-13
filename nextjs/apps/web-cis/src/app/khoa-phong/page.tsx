import { Shell } from '@/components/Shell';
import { CatalogClient } from '@/components/CatalogClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Khoa / Phòng (GetsysDepartList) — 17 dòng thật sau khi BFF lọc theo tổ chức hiện tại
 * (probe thô trả 18 = 17 org demo + 1 org khác; BFF lọc bỏ dòng org khác).
 * Cột thật: code / name / py (+ organizeId). Viết lại từ trang stub BLOCKED-NO-API
 * (dot-112 #124, bằng app-token His.NextJS → HIS.BaseAPI).
 * Chỉ đọc — thêm/sửa/khóa là ghi, chờ quyết #1.
 */
export default async function KhoaPhongPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Khoa / Phòng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách 17 khoa/phòng của tổ chức hiện tại (BFF đã lọc theo tổ chức của phiên đăng nhập —
        endpoint gốc trả 18 dòng gồm 1 khoa của tổ chức khác). Dùng khi chọn khoa khám, đối chiếu mã khoa
        BHYT (<code>ybksbm</code>). Dữ liệu thật qua BaseAPI{' '}
        <code>POST api/organize/GetsysDepartList</code>. Chỉ đọc — thêm/sửa/khóa là ghi, chờ quyết #1.
        Tên khoa demo còn tiếng Trung ở vài dòng — hiển thị thô, không tự dịch.
      </p>
      <div className="mt-4">
        <CatalogClient
          slug="khoa"
          testId="khoa"
          caption="Danh sách khoa/phòng"
          searchKeys={['name', 'code', 'py']}
          searchPlaceholder="Tìm kiếm khoa (tên / mã / mã vần)"
          columns={[
            { key: 'code', header: 'Mã khoa', mono: true },
            { key: 'name', header: 'Tên khoa' },
            { key: 'py', header: 'Mã vần', mono: true },
            { key: 'ybksbm', header: 'Mã khoa BHYT', mono: true },
            { key: 'organizeId', header: 'Tổ chức', mono: true },
          ]}
          rowKeyFields={['id']}
          source="BaseAPI POST api/organize/GetsysDepartList qua BFF GET /api/danh-muc/khoa (BFF lọc theo OrganizeId của phiên)."
        />
      </div>
    </Shell>
  );
}

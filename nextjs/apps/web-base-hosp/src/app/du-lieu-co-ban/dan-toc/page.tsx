import { Shell } from '@/components/Shell';
import { CatalogClient } from '@/components/CatalogClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Dân tộc (SysNation) — 71 dòng thật qua BaseAPI POST api/system/GetsysNationList.
 * Cột thật: mzCode / mzmc / py. Viết lại từ trang stub BLOCKED-NO-API (dot-112 #124,
 * bằng app-token His.NextJS → HIS.BaseAPI).
 * Chỉ đọc — thêm/sửa/khóa là ghi, chờ quyết #1.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Dân tộc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách 71 dân tộc trong hệ thống — dùng khi khai báo dân tộc của bệnh nhân. Dữ liệu thật qua
        BaseAPI <code>POST api/system/GetsysNationList</code>. Chỉ đọc — thêm/sửa/khóa là ghi, chờ quyết #1.
        Tên dân tộc demo còn tiếng Trung ở vài dòng — hiển thị thô, không tự dịch.
      </p>
      <div className="mt-4">
        <CatalogClient
          slug="dan-toc"
          testId="dan-toc"
          caption="Danh sách dân tộc"
          searchKeys={['mzmc', 'mzCode', 'py']}
          searchPlaceholder="Tìm kiếm dân tộc (tên / mã / mã vần)"
          columns={[
            { key: 'mzCode', header: 'Mã dân tộc', mono: true },
            { key: 'mzmc', header: 'Tên dân tộc' },
            { key: 'py', header: 'Mã vần', mono: true },
          ]}
          rowKeyFields={['mzCode']}
          source="BaseAPI POST api/system/GetsysNationList qua BFF GET /api/danh-muc/dan-toc."
        />
      </div>
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '@/components/CatalogClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Dân tộc (SysNation) — 71 dòng thật qua BaseAPI POST api/system/GetsysNationList.
 * Cột thật: mzCode / mzmc / py. Viết lại từ trang stub BLOCKED-NO-API (dot-112 #124,
 * bằng app-token His.NextJS → HIS.BaseAPI).
 * 
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Dân tộc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách 71 dân tộc trong hệ thống — dùng khi khai báo dân tộc của bệnh nhân. Dữ liệu thật qua
        BaseAPI <code>POST api/system/GetsysNationList</code>. 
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
      <BaseCrudClient config={{ title: "Quản trị dân tộc", description: "Đọc/ghi thật qua BaseController (SysNation) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'SysNation_GetGridJson', idField: 'mzId', fields: [{ name: 'mzCode', label: 'Mã dân tộc' , required: true}, { name: 'mzmc', label: 'Tên dân tộc' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysNation_GetFormJson', submitAction: 'SysNation_SubmitForm' }} />
    </Shell>
  );
}

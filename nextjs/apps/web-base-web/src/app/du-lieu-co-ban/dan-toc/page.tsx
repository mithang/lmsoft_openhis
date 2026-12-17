import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

export const dynamic = 'force-dynamic';

/**
 * Dân tộc (SysNation) — 71 dòng thật qua BaseAPI POST api/system/GetsysNationList.
 * Cột thật: mzCode / mzmc / py. Viết lại từ trang shell BLOCKED-NO-API (dot-55 #60).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Dân tộc"
      intro={
        <>
          Danh sách 71 dân tộc trong hệ thống — dùng khi khai báo dân tộc của bệnh nhân. Dữ liệu thật qua
          BaseAPI <code>POST api/system/GetsysNationList</code>.
        </>
      }
    >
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
      <BaseCrudClient config={{ title: "Quản trị dân tộc", description: "Đọc/ghi thật qua BaseController (SysNation) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'SysNation_GetGridJson', idField: 'mzId', fields: [{ name: 'mzCode', label: 'Mã dân tộc' , required: true}, { name: 'mzmc', label: 'Tên dân tộc' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysNation_GetFormJson', submitAction: 'SysNation_SubmitForm' }} />
    </CatalogPageShell>
  );
}

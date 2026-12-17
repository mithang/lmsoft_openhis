import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

export const dynamic = 'force-dynamic';

/**
 * Quốc tịch (SysNationality) — 262 dòng thật qua BaseAPI POST api/system/GetsysNationalityList.
 * Cột thật: gjCode / gjmc / py. Viết lại từ trang shell BLOCKED-NO-API (dot-55 #60).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Quốc tịch"
      intro={
        <>
          Danh sách 262 quốc tịch trong hệ thống — dùng khi khai báo quốc tịch của bệnh nhân. Dữ liệu thật
          qua BaseAPI <code>POST api/system/GetsysNationalityList</code>.
        </>
      }
    >
      <CatalogClient
        slug="quoc-tich"
        testId="quoc-tich"
        caption="Danh sách quốc tịch"
        searchKeys={['gjmc', 'gjCode', 'py']}
        searchPlaceholder="Tìm kiếm quốc tịch (tên / mã / mã vần)"
        columns={[
          { key: 'gjCode', header: 'Mã quốc tịch', mono: true },
          { key: 'gjmc', header: 'Tên quốc tịch' },
          { key: 'py', header: 'Mã vần', mono: true },
        ]}
        rowKeyFields={['gjCode']}
        source="BaseAPI POST api/system/GetsysNationalityList qua BFF GET /api/danh-muc/quoc-tich."
      />
      <BaseCrudClient config={{ title: "Quản trị quốc tịch", description: "Đọc/ghi thật qua BaseController (SysNationality) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'SysNationality_GetGridJson', idField: 'gjId', fields: [{ name: 'gjCode', label: 'Mã quốc tịch' , required: true}, { name: 'gjmc', label: 'Tên quốc tịch' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysNationality_GetFormJson', submitAction: 'SysNationality_SubmitForm' }} />
    </CatalogPageShell>
  );
}

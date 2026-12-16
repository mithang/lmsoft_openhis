import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '@/components/CatalogClient';
import { requireOperator } from '@/lib/require-operator';
import { DRUG_USAGE_BFF_ROWS } from '@/lib/drug-dictionary';

export const dynamic = 'force-dynamic';

/**
 * Cách dùng thuốc (SysMedicineUsage) — 43 dòng thật qua BaseAPI
 * POST api/system/GetMediUsageList (AllowAnonymous, không cần token),
 * qua BFF GET /api/drug-usage đã có sẵn. Viết lại từ trang stub BLOCKED-NO-API (dot-113 #125).
 * 
 * Dữ liệu tham chiếu: 43 dòng này KHÔNG phải danh mục đầy đủ của SysMedicineUsage
 * (bảng gốc còn trường quản trị mà AllowAnonymous không trả).
 * Loại thuốc: yplx "1" = thuốc tây, "2" = thuốc đông y (theo schema DrugUsage).
 * Trạng thái: zt "1" = đang dùng. Tên cách dùng demo còn tiếng Trung ở vài dòng — hiển thị thô, không tự dịch.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cách dùng thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách 43 cách dùng thuốc (uống, tiêm, bôi...) — dùng khi kê đơn và ghi y lệnh. Dữ liệu thật qua
        BaseAPI <code>POST api/system/GetMediUsageList</code> (AllowAnonymous, qua BFF{' '}
        <code>GET /api/drug-usage</code> đã có sẵn). Đây là dữ liệu tham chiếu, không phải danh mục đầy đủ của{' '}
        <code>SysMedicineUsage</code>. Loại thuốc: “1” = thuốc tây, “2” = thuốc đông y; trạng thái “1” = đang
        dùng. Tên cách dùng demo còn tiếng Trung ở vài dòng — hiển thị thô, không tự dịch.
      </p>
      <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="readonly-note">
        Phần ghi ở mục quản trị bên dưới.
      </p>
      <div className="mt-4">
        <CatalogClient
          slug="cach-dung-thuoc"
          testId="cach-dung-thuoc"
          caption="Danh sách cách dùng thuốc"
          searchKeys={['yfmc', 'yfCode', 'py']}
          searchPlaceholder="Tìm kiếm cách dùng (tên / mã / mã vần)"
          columns={[
            { key: 'yfCode', header: 'Mã cách dùng', mono: true },
            { key: 'yfmc', header: 'Tên cách dùng' },
            { key: 'yplx', header: 'Loại thuốc', mono: true },
            { key: 'py', header: 'Mã vần', mono: true },
            { key: 'px', header: 'Thứ tự', mono: true },
            { key: 'zt', header: 'Trạng thái', mono: true },
          ]}
          rowKeyFields={['yfCode']}
          source="BaseAPI POST api/system/GetMediUsageList (AllowAnonymous) qua BFF GET /api/drug-usage?page=1&rows=50 (BFF phân trang sẵn, trang lấy hết 43 dòng rồi tìm kiếm/phân trang client-side)."
          fetchUrl={`/api/drug-usage?page=1&rows=${DRUG_USAGE_BFF_ROWS}`}
        />
      </div>
      <BaseCrudClient config={{ title: "Quản trị cách dùng thuốc", description: "Đọc/ghi thật qua BaseController (SysMedicineUsage) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'SysMedicineUsage_GetGridJson', idField: 'yfId', fields: [{ name: 'yfCode', label: 'Mã cách dùng', required: true }, { name: 'yfmc', label: 'Tên cách dùng', required: true }, { name: 'py', label: 'Mã vần', required: true }, { name: 'yplx', label: 'Loại thuốc', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc Tây' }, { value: '2', label: 'Thuốc Đông y' }] }, { name: 'px', label: 'Thứ tự', type: 'number' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicineUsage_GetFormJson', submitAction: 'SysMedicineUsage_SubmitForm', deleteAction: 'SysMedicineUsage_DeleteForm' }} />
    </Shell>
  );
}

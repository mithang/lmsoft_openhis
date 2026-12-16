import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { SystemAppsClient } from '@/components/SystemAppsClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /to-chuc/ung-dung — Ứng dụng hệ thống (dot-123 #135, research-15).
 * Trước đây stub BLOCKED-NO-API (Application/GetGridJson, Base HOSP .NET);
 * nay bảng chỉ-đọc qua BFF /api/applications ← BaseAPI
 * POST api/system/GetRegAppList bằng app-token His.NextJS → HIS.BaseAPI (catalog.ts fetchCatalog, mẫu dot-112) (probe-gate dot-123:
 * 12 ứng dụng). Mẫu SSO quan-tri/ung-dung (dot-53/103).
 *
 * GIỚI HẠN TRUNG THỰC:
 * - Trùng chức năng quản trị SSO (quan-tri/ung-dung đã có trang tương
 *   đương) — trang này chỉ để tra cứu tại Base HOSP.
 * - 
 * - Chỉ liệt kê ứng dụng đang hoạt động (zt=1); endpoint không trả zt.
 * - Domain/Host nguyên văn từ API (nhiều dòng rỗng, hiện —), tên ứng dụng
 *   giữ nguyên văn dữ liệu gốc, không tự dịch.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ứng dụng hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Các ứng dụng đã đăng ký trong hệ thống (AppId + tên + loại cấp quyền + domain) — dữ liệu thật qua
        BaseAPI <code>POST api/system/GetRegAppList</code>, chỉ đọc, chỉ gồm ứng dụng đang hoạt động.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Lưu ý: cổng SSO (quan-tri/ung-dung) đã có trang quản trị tương đương; trang này chỉ tra cứu tại 
        Base HOSP. Thêm/sửa/xóa ứng dụng ở mục quản trị bên dưới. Domain/Host nguyên văn từ API, rỗng hiện —.
      </p>
      <div className="mt-4">
        <SystemAppsClient />
      </div>
      <BaseCrudClient config={{ title: "Quản trị ứng dụng hệ thống", description: "Đọc/ghi thật qua BaseController (Application) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'Application_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên ứng dụng' , required: true}, { name: 'Host', label: 'Địa chỉ host' , required: true}, { name: 'zt', label: 'Trạng thái' }], formAction: 'Application_GetFormJson', submitAction: 'Application_SubmitForm', rowActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' } }, { label: 'Thu quyền mọi cơ sở', action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' } }] }} />
    </Shell>
  );
}

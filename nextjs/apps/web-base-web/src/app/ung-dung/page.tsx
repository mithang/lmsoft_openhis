import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { SystemAppsClient } from '@/components/SystemAppsClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ung-dung — Ứng dụng hệ thống (dot-123 #135, research-15).
 * Trước đây stub BLOCKED-NO-API (Application/GetGridJson, Base Web .NET);
 * nay bảng chỉ-đọc qua BFF /api/applications ← BaseAPI
 * POST api/system/GetRegAppList bằng JWT theo user thật (catalog.ts fetchCatalog/getUserToken, mẫu dot-55 + SSO dot-53) (probe-gate dot-123:
 * 12 ứng dụng). Mẫu SSO quan-tri/ung-dung (dot-53/103).
 *
 * GIỚI HẠN TRUNG THỰC:
 * - Trùng chức năng quản trị SSO (quan-tri/ung-dung đã có trang tương
 *   đương) — trang này chỉ để tra cứu tại Base Web.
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
        Các ứng dụng đã đăng ký trong hệ thống (mã ứng dụng + tên + loại cấp quyền + tên miền) — dữ liệu thật qua
        hệ thống gốc, chỉ đọc, chỉ gồm ứng dụng đang hoạt động.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Lưu ý: cổng SSO (quan-tri/ung-dung) đã có trang quản trị tương đương; trang này chỉ tra cứu tại 
        Base Web. Thêm/sửa/xóa ứng dụng ở mục quản trị bên dưới. Tên miền/máy chủ nguyên văn từ API, rỗng hiện —.
      </p>
      <div className="mt-4">
        <SystemAppsClient />
      </div>
      <BaseCrudClient config={{ title: "Quản trị ứng dụng hệ thống", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Application_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên ứng dụng' , required: true}, { name: 'Host', label: 'Địa chỉ máy chủ' , required: true}, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Application_GetFormJson', submitAction: 'Application_SubmitForm', rowActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' } }, { label: 'Thu quyền mọi cơ sở', action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' } }] }} />
    </Shell>
  );
}

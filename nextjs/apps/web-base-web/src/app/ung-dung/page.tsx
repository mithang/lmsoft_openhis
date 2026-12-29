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
      {/* dot-3363 slice 2/6 vòng 4: hero premium ocean (#073B5C/#0A5C8C + trắng sạch, token vòng 3), chỉ trình bày — không đổi logic/API/route. */}
      <div className="min-w-0 max-w-full space-y-5">
        <section className="relative overflow-hidden rounded-2xl bg-[image:var(--his-gradient-sidebar)] px-5 py-6 text-white shadow-[var(--his-shadow-md)] sm:px-7 sm:py-7">
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border border-white/15" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--his-sidebar-group)]">Quản trị nền tảng · Ứng dụng</p>
          <h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Ứng dụng hệ thống</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--his-sidebar-text)]">Các ứng dụng đã đăng ký trong hệ thống (mã ứng dụng, tên, loại cấp quyền và tên miền) — dữ liệu thật qua hệ thống gốc, chỉ đọc, chỉ gồm ứng dụng đang hoạt động.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Dữ liệu thật từ hệ thống gốc</li>
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Chỉ ứng dụng đang hoạt động</li>
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Thêm, sửa, xóa ở mục quản trị bên dưới</li>
          </ul>
        </div>
        </section>
        <p className="his-alert">
          Lưu ý: cổng SSO (quan-tri/ung-dung) đã có trang quản trị tương đương; trang này chỉ tra cứu tại
          Base Web. Thêm/sửa/xóa ứng dụng ở mục quản trị bên dưới. Tên miền/máy chủ nguyên văn từ API, rỗng hiện —.
        </p>
        <div className="min-w-0 max-w-full">
          <SystemAppsClient />
        </div>
      <BaseCrudClient config={{ title: "Quản trị ứng dụng hệ thống", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Application_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên ứng dụng' , required: true}, { name: 'Host', label: 'Địa chỉ máy chủ' , required: true}, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Application_GetFormJson', submitAction: 'Application_SubmitForm', rowActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' } }, { label: 'Thu quyền mọi cơ sở', action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' } }] }} />
      </div>
    </Shell>
  );
}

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
      {/* Vòng 32 slice S2: đầu trang nhóm tổ chức và ứng dụng premium ocean riêng — bỏ vòng tròn trang trí, vạch gradient đáy hero, eyebrow và chip phạm vi 44px chữ lớn hơn, chỉ trình bày. */}
      <div className="min-w-0 max-w-full space-y-5">
        <section aria-labelledby="ung-dung-tieu-de" className="relative overflow-hidden rounded-2xl bg-[image:var(--his-gradient-sidebar)] px-5 py-6 text-white shadow-[var(--his-shadow-md)] sm:px-7 sm:py-7">
        <div className="relative min-w-0">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-sidebar-group)]">Quản trị nền tảng · Ứng dụng</p>
          <h1 id="ung-dung-tieu-de" className="mt-2 break-words text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Ứng dụng hệ thống</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--his-sidebar-text)]">Các ứng dụng đã đăng ký trong hệ thống (mã ứng dụng, tên, loại cấp quyền và tên miền) — dữ liệu thật qua hệ thống gốc, chỉ đọc, chỉ gồm ứng dụng đang hoạt động.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] ring-2 ring-white/40" />Dữ liệu thật từ hệ thống gốc</li>
            <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] ring-2 ring-white/40" />Chỉ ứng dụng đang hoạt động</li>
            <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] ring-2 ring-white/40" />Thêm, sửa, xóa ở mục quản trị bên dưới</li>
          </ul>
        </div>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        </section>

        {/* dot-3370 slice 2/6 vòng 5 (senior tự approve, mẫu HIS/EMR quản trị: hero → thẻ hướng dẫn → mục đánh số tra cứu/quản trị): chỉ trình bày, không đổi logic/API/route/testid. */}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Hướng dẫn sử dụng trang">
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Phạm vi</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Chỉ ứng dụng đang hoạt động; tên miền và máy chủ giữ nguyên văn dữ liệu gốc.</p>
          </li>
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Tra cứu trước</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Mục 01 liệt kê ứng dụng đã đăng ký để kiểm tra mã, tên và loại cấp quyền.</p>
          </li>
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Quản trị ở mục 02</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Thêm, sửa, xóa và cấp hoặc thu quyền mọi cơ sở thực hiện ở mục quản trị bên dưới.</p>
          </li>
        </ul>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[image:var(--his-gradient-primary)] text-base font-extrabold text-white shadow-[var(--his-shadow-sm)]">01</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[var(--his-ocean-deep)]">Tra cứu ứng dụng đã đăng ký</h2>
            <p className="mt-0.5 text-sm leading-6 text-[var(--his-ocean-text-muted)]">Danh sách chỉ đọc từ hệ thống gốc; không thay đổi dữ liệu tại mục này.</p>
          </div>
        </div>
        <p className="his-alert">
          Lưu ý: cổng SSO (quan-tri/ung-dung) đã có trang quản trị tương đương; trang này chỉ tra cứu tại
          Base Web. Thêm/sửa/xóa ứng dụng ở mục quản trị bên dưới. Tên miền/máy chủ nguyên văn từ API, rỗng hiện —.
        </p>
        <div className="min-w-0 max-w-full">
          <SystemAppsClient />
        </div>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[image:var(--his-gradient-primary)] text-base font-extrabold text-white shadow-[var(--his-shadow-sm)]">02</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[var(--his-ocean-deep)]">Quản trị ứng dụng</h2>
            <p className="mt-0.5 text-sm leading-6 text-[var(--his-ocean-text-muted)]">Đọc và ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc.</p>
          </div>
        </div>
      <div className="relative min-w-0 max-w-full overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-6 shadow-[var(--his-shadow-sm)] sm:p-5 sm:pt-7">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
      <BaseCrudClient config={{ title: "Quản trị ứng dụng hệ thống", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Application_GetGridJson', idField: 'Id', clientPaging: true, fields: [{ name: 'Name', label: 'Tên ứng dụng' , required: true, placeholder: 'Vui lòng nhập tên ứng dụng'}, { name: 'Host', label: 'Địa chỉ máy chủ' , required: true, placeholder: 'Vui lòng nhập địa chỉ máy chủ'}, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Application_GetFormJson', submitAction: 'Application_SubmitForm', rowActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' } }, { label: 'Thu quyền mọi cơ sở', action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' } }] }} />
      </div>
      </div>
    </Shell>
  );
}

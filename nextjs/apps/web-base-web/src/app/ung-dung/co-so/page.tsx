import { Shell } from '@/components/Shell';
import { AppOrgAuthClient } from '@/components/AppOrgAuthClient';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Cơ sở của ứng dụng (Application/Organizes) — dot-147 trang thật qua
 * BFF /api/base; dot-3347 bổ sung đúng chức năng gốc còn thiếu: chọn
 * ứng dụng + tích từng cơ sở ủy quyền (Organize_GetAuthOrganizeList,
 * Application_UpdateAuthOrganizeList) kèm cấp/thu tất cả, thay vì chỉ
 * lưới CRUD ứng dụng như trước. Phần quản trị ứng dụng giữ bên dưới.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3363 slice 2/6 vòng 4: hero premium ocean (#073B5C/#0A5C8C + trắng sạch, token vòng 3), chỉ trình bày — không đổi logic/API/route. */}
      <div className="min-w-0 max-w-full space-y-5">
        <section aria-labelledby="ung-dung-co-so-tieu-de" className="relative overflow-hidden rounded-2xl bg-[image:var(--his-gradient-sidebar)] px-5 py-6 text-white shadow-[var(--his-shadow-md)] sm:px-7 sm:py-7">
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border border-white/15" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--his-sidebar-group)]">Quản trị nền tảng · Ứng dụng</p>
          <h1 id="ung-dung-co-so-tieu-de" className="mt-2 break-words text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Cơ sở của ứng dụng</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--his-sidebar-text)]">Chọn ứng dụng rồi tích các cơ sở được phép dùng ứng dụng đó, đúng thao tác ủy quyền cơ sở của hệ thống gốc. Dữ liệu thật qua API gốc.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Dữ liệu thật qua API gốc</li>
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Ủy quyền theo từng cơ sở</li>
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Cấp, thu quyền mọi cơ sở</li>
          </ul>
        </div>
        </section>

        {/* dot-3370 slice 2/6 vòng 5 (senior tự approve, mẫu HIS/EMR quản trị: hero → thẻ hướng dẫn → mục đánh số tra cứu/quản trị): chỉ trình bày, không đổi logic/API/route/testid. */}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Hướng dẫn sử dụng trang">
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Bước 1 · Chọn ứng dụng</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Chọn ứng dụng cần ủy quyền trong mục 01 trước khi tích cơ sở.</p>
          </li>
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Bước 2 · Tích cơ sở</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Mỗi cơ sở được tích là một cơ sở được phép dùng ứng dụng đã chọn.</p>
          </li>
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Cấp hoặc thu toàn bộ</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Cấp, thu quyền mọi cơ sở dùng nút thao tác trên từng dòng ở mục 02.</p>
          </li>
        </ul>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[image:var(--his-gradient-primary)] text-sm font-extrabold text-white shadow-[var(--his-shadow-sm)]">01</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[var(--his-ocean-deep)]">Ủy quyền cơ sở theo ứng dụng</h2>
            <p className="mt-0.5 text-sm leading-6 text-[var(--his-ocean-text-muted)]">Chọn ứng dụng rồi tích từng cơ sở được phép dùng, đúng thao tác của hệ thống gốc.</p>
          </div>
        </div>
        <div className="min-w-0 max-w-full rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 shadow-[var(--his-shadow-sm)] sm:p-5">
          <AppOrgAuthClient />
        </div>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[image:var(--his-gradient-primary)] text-sm font-extrabold text-white shadow-[var(--his-shadow-sm)]">02</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[var(--his-ocean-deep)]">Quản trị ứng dụng và quyền cơ sở</h2>
            <p className="mt-0.5 text-sm leading-6 text-[var(--his-ocean-text-muted)]">Đọc và ghi thật qua API gốc, gồm cấp và thu quyền cơ sở cho ứng dụng.</p>
          </div>
        </div>
      <div className="min-w-0 max-w-full rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 shadow-[var(--his-shadow-sm)] sm:p-5">
      <BaseCrudClient config={{ title: "Cơ sở của ứng dụng", description: "Cơ sở của ứng dụng: dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc, gồm cấp/thu quyền cơ sở cho ứng dụng.", listAction: 'Application_GetGridJson', idField: 'Id', clientPaging: true, fields: [{ name: 'Name', label: 'Tên ứng dụng' , required: true, placeholder: 'Vui lòng nhập tên ứng dụng'}, { name: 'Host', label: 'Địa chỉ máy chủ' , required: true, placeholder: 'Vui lòng nhập địa chỉ máy chủ'}, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Application_GetFormJson', submitAction: 'Application_SubmitForm', rowActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' }, confirm: 'Ủy quyền cho tất cả cơ sở? Ứng dụng sẽ truy cập được mọi cơ sở đang hoạt động.' }, { label: 'Thu quyền mọi cơ sở', action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' }, confirm: 'Hủy tất cả ủy quyền cơ sở của ứng dụng này? Ứng dụng sẽ không còn truy cập được cơ sở nào.' }] }} />
      </div>
      </div>
    </Shell>
  );
}

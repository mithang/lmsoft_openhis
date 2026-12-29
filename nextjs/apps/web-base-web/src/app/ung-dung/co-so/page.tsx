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
        <section className="relative overflow-hidden rounded-2xl bg-[image:var(--his-gradient-sidebar)] px-5 py-6 text-white shadow-[var(--his-shadow-md)] sm:px-7 sm:py-7">
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border border-white/15" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--his-sidebar-group)]">Quản trị nền tảng · Ứng dụng</p>
          <h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Cơ sở của ứng dụng</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--his-sidebar-text)]">Chọn ứng dụng rồi tích các cơ sở được phép dùng ứng dụng đó, đúng thao tác ủy quyền cơ sở của hệ thống gốc. Dữ liệu thật qua API gốc.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Dữ liệu thật qua API gốc</li>
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Ủy quyền theo từng cơ sở</li>
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Cấp, thu quyền mọi cơ sở</li>
          </ul>
        </div>
        </section>
        <div className="min-w-0 max-w-full">
          <AppOrgAuthClient />
        </div>
      <BaseCrudClient config={{ title: "Cơ sở của ứng dụng", description: "Cơ sở của ứng dụng: dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc, gồm cấp/thu quyền cơ sở cho ứng dụng.", listAction: 'Application_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên ứng dụng' , required: true}, { name: 'Host', label: 'Địa chỉ máy chủ' , required: true}, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Application_GetFormJson', submitAction: 'Application_SubmitForm', rowActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' } }, { label: 'Thu quyền mọi cơ sở', action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' } }] }} />
      </div>
    </Shell>
  );
}

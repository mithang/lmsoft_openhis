import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** Ứng dụng của cơ sở (Application) — dot-147 Base parity: trang thật qua BFF /api/base, thay stub cũ. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3363 slice 2/6 vòng 4: hero premium ocean (#073B5C/#0A5C8C + trắng sạch, token vòng 3), chỉ trình bày — không đổi logic/API/route. */}
      {/* Vòng 32 slice S2: đầu trang nhóm tổ chức và ứng dụng premium ocean riêng — bỏ vòng tròn trang trí, vạch gradient đáy hero, eyebrow và chip phạm vi 44px chữ lớn hơn, chỉ trình bày. */}
      {/* dot-3391 slice 4/6 vòng 8: thẻ CRUD premium ocean qua .his-coso-page trong globals.css, chỉ trình bày — giữ nguyên dữ liệu thật, logic, route. */}
      <div className="his-coso-page min-w-0 max-w-full">
      <div className="min-w-0 max-w-full space-y-5">
        {/* dot-3374 trợ năng: hero aria-labelledby tới h1; placeholder tiếng Việt có dấu cho trường còn thiếu, nhãn thật do BaseCrudClient gắn htmlFor. */}
        <section aria-labelledby="co-so-ung-dung-tieu-de" className="relative overflow-hidden rounded-2xl bg-[image:var(--his-gradient-sidebar)] px-5 py-6 text-white shadow-[var(--his-shadow-md)] sm:px-7 sm:py-7">
        <div className="relative min-w-0">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-sidebar-group)]">Quản trị nền tảng · Cơ sở</p>
          <h1 id="co-so-ung-dung-tieu-de" className="mt-2 break-words text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Ứng dụng của cơ sở</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--his-sidebar-text)]">Các ứng dụng gắn với cơ sở — dữ liệu thật qua API gốc, đọc và ghi đúng thao tác của hệ thống Base gốc.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] ring-2 ring-white/40" />Dữ liệu thật qua API gốc</li>
            <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] ring-2 ring-white/40" />Cấp quyền mọi cơ sở</li>
            <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] ring-2 ring-white/40" />Thu quyền mọi cơ sở</li>
          </ul>
        </div>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        </section>
        {/* Vòng 13 slice S3: thẻ hướng dẫn premium ocean, mẫu hero → hướng dẫn → bảng quản trị như trang ứng dụng; chỉ trình bày, không đổi logic/API/route. */}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Hướng dẫn sử dụng trang">
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Phạm vi</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Ứng dụng gắn với cơ sở, dữ liệu thật qua API gốc; tên và địa chỉ máy chủ giữ nguyên văn dữ liệu gốc.</p>
          </li>
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Cấp quyền toàn bộ</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Nút cấp quyền mọi cơ sở cho ứng dụng truy cập mọi cơ sở đang hoạt động, hãy kiểm tra kỹ trước khi bấm.</p>
          </li>
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Thu quyền toàn bộ</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Nút thu quyền mọi cơ sở gỡ toàn bộ quyền của ứng dụng; muốn ủy quyền từng cơ sở, dùng trang cơ sở của ứng dụng.</p>
          </li>
        </ul>
      <BaseCrudClient config={{ title: "Ứng dụng của cơ sở", description: "Ứng dụng của cơ sở: dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc, gồm cấp/thu quyền cơ sở cho ứng dụng.", listAction: 'Application_GetGridJson', idField: 'Id', clientPaging: true, fields: [{ name: 'Name', label: 'Tên ứng dụng' , required: true, placeholder: 'Vui lòng nhập tên ứng dụng'}, { name: 'Host', label: 'Địa chỉ máy chủ' , required: true, placeholder: 'Vui lòng nhập địa chỉ máy chủ'}, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Application_GetFormJson', submitAction: 'Application_SubmitForm', rowActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' } }, { label: 'Thu quyền mọi cơ sở', action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' } }] }} />
      </div>
      </div>
    </Shell>
  );
}

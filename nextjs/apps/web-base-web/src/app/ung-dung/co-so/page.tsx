import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { AppOrgAuthClient } from '@/components/AppOrgAuthClient';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const metadata: Metadata = {
  title: 'Cơ sở của ứng dụng | Base Web',
};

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
      {/* Vòng 37 S1 mẫu 3: trắng chủ đạo, một xanh đậm #003087 cho tiêu đề/nút chính/link, viền xám mỏng, không hiệu ứng chuyển màu, nội dung full màn hình; chỉ trình bày, giữ nguyên logic/dữ liệu/route. */}
      <div className="min-w-0 w-full max-w-none space-y-5">
        <section aria-labelledby="ung-dung-co-so-tieu-de" className="w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white px-5 py-6 shadow-none sm:px-7 sm:py-7">
        <div className="min-w-0 w-full max-w-none">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị nền tảng · Ứng dụng</p>
          <h1 id="ung-dung-co-so-tieu-de" className="mt-2 break-words text-2xl font-bold tracking-tight text-[#1F2A33] sm:text-3xl">Cơ sở của ứng dụng</h1>
          <p className="mt-2 w-full max-w-none text-sm leading-6 text-[#42525E]">Chọn ứng dụng rồi tích các cơ sở được phép dùng ứng dụng đó, đúng thao tác ủy quyền cơ sở của hệ thống gốc. Dữ liệu thật qua API gốc.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">Dữ liệu thật qua API gốc</li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">Ủy quyền theo từng cơ sở</li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">Cấp, thu quyền mọi cơ sở</li>
          </ul>
        </div>
        </section>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Hướng dẫn sử dụng trang">
          <li className="overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Bước 1 · Chọn ứng dụng</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Chọn ứng dụng cần ủy quyền trong mục 01 trước khi tích cơ sở.</p>
          </li>
          <li className="overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Bước 2 · Tích cơ sở</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Mỗi cơ sở được tích là một cơ sở được phép dùng ứng dụng đã chọn.</p>
          </li>
          <li className="overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Cấp hoặc thu toàn bộ</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Cấp, thu quyền mọi cơ sở dùng nút thao tác trên từng dòng ở mục 02.</p>
          </li>
        </ul>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-sm font-bold text-[#003087] shadow-none">01</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#1F2A33]">Ủy quyền cơ sở theo ứng dụng</h2>
            <p className="mt-0.5 text-sm leading-6 text-[#5A6B76]">Chọn ứng dụng rồi tích từng cơ sở được phép dùng, đúng thao tác của hệ thống gốc.</p>
          </div>
        </div>
        <div className="min-w-0 w-full max-w-none rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5">
          <AppOrgAuthClient />
        </div>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-sm font-bold text-[#003087] shadow-none">02</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#1F2A33]">Quản trị ứng dụng và quyền cơ sở</h2>
            <p className="mt-0.5 text-sm leading-6 text-[#5A6B76]">Đọc và ghi thật qua API gốc, gồm cấp và thu quyền cơ sở cho ứng dụng.</p>
          </div>
        </div>
      <div className="min-w-0 w-full max-w-none rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5">
      <BaseCrudClient config={{ title: "Cơ sở của ứng dụng", description: "Cơ sở của ứng dụng: dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc, gồm cấp/thu quyền cơ sở cho ứng dụng.", listAction: 'Application_GetGridJson', idField: 'Id', clientPaging: true, fields: [{ name: 'Name', label: 'Tên ứng dụng' , required: true, placeholder: 'Vui lòng nhập tên ứng dụng'}, { name: 'Host', label: 'Địa chỉ máy chủ' , required: true, placeholder: 'Vui lòng nhập địa chỉ máy chủ'}, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Application_GetFormJson', submitAction: 'Application_SubmitForm', rowActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' }, confirm: 'Ủy quyền cho tất cả cơ sở? Ứng dụng sẽ truy cập được mọi cơ sở đang hoạt động.' }, { label: 'Thu quyền mọi cơ sở', action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' }, confirm: 'Hủy tất cả ủy quyền cơ sở của ứng dụng này? Ứng dụng sẽ không còn truy cập được cơ sở nào.' }] }} />
      </div>
      </div>
    </Shell>
  );
}

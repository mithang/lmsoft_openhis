import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const metadata: Metadata = {
  title: 'Ứng dụng của cơ sở | Base Web',
};

export const dynamic = 'force-dynamic';

/** Ứng dụng của cơ sở (Application) — dot-147 Base parity: trang thật qua BFF /api/base, thay stub cũ. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Vòng 37 S1 mẫu 3: trắng chủ đạo, một xanh đậm #003087 cho tiêu đề/nút chính/link, viền xám mỏng, không hiệu ứng chuyển màu, nội dung full màn hình; chỉ trình bày, giữ nguyên logic/dữ liệu/route. */}
      <div className="min-w-0 w-full max-w-none">
      <div className="min-w-0 w-full max-w-none space-y-5">
        {/* dot-3374 trợ năng: hero aria-labelledby tới h1; placeholder tiếng Việt có dấu cho trường còn thiếu, nhãn thật do BaseCrudClient gắn htmlFor. */}
        <section aria-labelledby="co-so-ung-dung-tieu-de" className="w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white px-5 py-6 shadow-none sm:px-7 sm:py-7">
        <div className="min-w-0 w-full max-w-none">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị nền tảng · Cơ sở</p>
          <h1 id="co-so-ung-dung-tieu-de" className="mt-2 break-words text-2xl font-extrabold tracking-tight text-[#003087] sm:text-3xl">Ứng dụng của cơ sở</h1>
          <p className="mt-2 w-full max-w-none text-sm leading-6 text-[#42525E]">Các ứng dụng gắn với cơ sở — dữ liệu thật qua API gốc, đọc và ghi đúng thao tác của hệ thống Base gốc.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />Dữ liệu thật qua API gốc</li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />Cấp quyền mọi cơ sở</li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />Thu quyền mọi cơ sở</li>
          </ul>
        </div>
        </section>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Hướng dẫn sử dụng trang">
          <li className="overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Phạm vi</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Ứng dụng gắn với cơ sở, dữ liệu thật qua API gốc; tên và địa chỉ máy chủ giữ nguyên văn dữ liệu gốc.</p>
          </li>
          <li className="overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Cấp quyền toàn bộ</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Nút cấp quyền mọi cơ sở cho ứng dụng truy cập mọi cơ sở đang hoạt động, hãy kiểm tra kỹ trước khi bấm.</p>
          </li>
          <li className="overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Thu quyền toàn bộ</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Nút thu quyền mọi cơ sở gỡ toàn bộ quyền của ứng dụng; muốn ủy quyền từng cơ sở, dùng trang cơ sở của ứng dụng.</p>
          </li>
        </ul>
      <BaseCrudClient config={{ title: "Ứng dụng của cơ sở", description: "Ứng dụng của cơ sở: dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc, gồm cấp/thu quyền cơ sở cho ứng dụng.", listAction: 'Application_GetGridJson', idField: 'Id', clientPaging: true, fields: [{ name: 'Name', label: 'Tên ứng dụng' , required: true, placeholder: 'Vui lòng nhập tên ứng dụng'}, { name: 'Host', label: 'Địa chỉ máy chủ' , required: true, placeholder: 'Vui lòng nhập địa chỉ máy chủ'}, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Application_GetFormJson', submitAction: 'Application_SubmitForm', rowActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' } }, { label: 'Thu quyền mọi cơ sở', action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' } }] }} />
      </div>
      </div>
    </Shell>
  );
}

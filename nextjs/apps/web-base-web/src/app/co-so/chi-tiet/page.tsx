import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const metadata: Metadata = {
  title: 'Chi tiết cơ sở | Base Web',
};

export const dynamic = 'force-dynamic';

/** Chi tiết cơ sở (Organize) — dot-147 Base parity: trang thật qua BFF /api/base, thay stub cũ. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Vòng 37 S1 mẫu 3: trắng chủ đạo, một xanh đậm #003087 cho tiêu đề/nút chính/link, viền xám mỏng, không hiệu ứng chuyển màu, nội dung full màn hình; chỉ trình bày, giữ nguyên logic/dữ liệu/route. */}
      <div className="min-w-0 w-full max-w-none">
      <div className="min-w-0 w-full max-w-none space-y-5">
        {/* dot-3374 trợ năng: hero aria-labelledby tới h1; placeholder tiếng Việt có dấu cho trường còn thiếu, nhãn thật do BaseCrudClient gắn htmlFor. */}
        <section aria-labelledby="co-so-chi-tiet-tieu-de" className="w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white px-5 py-6 shadow-none sm:px-7 sm:py-7">
        <div className="min-w-0 w-full max-w-none">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị nền tảng · Cơ sở</p>
          <h1 id="co-so-chi-tiet-tieu-de" className="mt-2 break-words text-2xl font-extrabold tracking-tight text-[#003087] sm:text-3xl">Chi tiết cơ sở</h1>
          <p className="mt-2 w-full max-w-none text-sm leading-6 text-[#42525E]">Chi tiết từng cơ sở khám chữa bệnh — dữ liệu thật qua API gốc, đọc và ghi đúng thao tác của hệ thống Base gốc.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />Dữ liệu thật qua API gốc</li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />Đọc và ghi đúng thao tác gốc</li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />Cấp, thu quyền cơ sở cho ứng dụng</li>
          </ul>
        </div>
        </section>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Hướng dẫn sử dụng trang">
          <li className="overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Tra cứu trước</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Tìm cơ sở theo tên hoặc mã trong bảng bên dưới trước khi mở biểu mẫu sửa.</p>
          </li>
          <li className="overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Kiểm tra trước khi lưu</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Trường bắt buộc phải đủ và đúng định dạng; biểu mẫu báo lỗi theo từng trường, chưa lưu khi còn lỗi.</p>
          </li>
          <li className="overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Phân biệt trạng thái rỗng</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">“Chưa có dữ liệu” khác “Không tìm thấy bản ghi phù hợp” và khác lỗi “Không tải được danh sách”.</p>
          </li>
        </ul>
      <BaseCrudClient config={{ title: "Chi tiết cơ sở", description: "Chi tiết cơ sở: dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc, gồm cấp/thu quyền cơ sở cho ứng dụng.", listAction: 'Organize_GetTreeGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên cơ sở' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'ShortName', label: 'Tên ngắn', placeholder: 'Vui lòng nhập tên ngắn' }, { name: 'Code', label: 'Mã cơ sở' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'gjjgdm', label: 'Mã quốc gia', placeholder: 'Vui lòng nhập mã quốc gia' }, { name: 'ParentId', label: 'Cơ sở cha', type: 'select', required: true, parentTree: { action: 'Organize_GetChildTreeSelectJson' } }, { name: 'CategoryCode', label: 'Phân loại cơ sở', type: 'select', required: true, codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'OrganizeType' }, valueFields: ['id'], labelFields: ['text'] } }, { name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true, valueLabels: { 'true': 'Được sửa', 'false': 'Không được sửa', '': 'Không được sửa' } }, { name: 'ybxzqhCode', label: 'Mã phân vùng hành chính BHYT', placeholder: 'Vui lòng nhập mã phân vùng' }, { name: 'ybxzqhName', label: 'Tên phân vùng hành chính BHYT', placeholder: 'Vui lòng nhập tên phân vùng' }, { name: 'TelePhone', label: 'Điện thoại' , required: true, placeholder: 'Vui lòng nhập số điện thoại'}, { name: 'Email', label: 'Email', type: 'email', placeholder: 'Vui lòng nhập địa chỉ email' }, { name: 'WeChat', label: 'WeChat', placeholder: 'Vui lòng nhập số WeChat chính thức' }, { name: 'Fax', label: 'Fax', placeholder: 'Vui lòng nhập số fax' }, { name: 'Address', label: 'Địa chỉ' , required: true, placeholder: 'Vui lòng nhập địa chỉ'}, { name: 'Description', label: 'Giới thiệu', type: 'textarea', placeholder: 'Vui lòng nhập giới thiệu' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: 'Vui lòng nhập thứ tự' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Organize_GetFormJson', submitAction: 'Organize_SubmitForm', deleteAction: 'Organize_DeleteForm' }} />
      </div>
      </div>
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** Chi tiết cơ sở (Organize) — dot-147 Base parity: trang thật qua BFF /api/base, thay stub cũ. */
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
        <section aria-labelledby="co-so-chi-tiet-tieu-de" className="relative overflow-hidden rounded-2xl bg-[image:var(--his-gradient-sidebar)] px-5 py-6 text-white shadow-[var(--his-shadow-md)] sm:px-7 sm:py-7">
        <div className="relative min-w-0">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-sidebar-group)]">Quản trị nền tảng · Cơ sở</p>
          <h1 id="co-so-chi-tiet-tieu-de" className="mt-2 break-words text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Chi tiết cơ sở</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--his-sidebar-text)]">Chi tiết từng cơ sở khám chữa bệnh — dữ liệu thật qua API gốc, đọc và ghi đúng thao tác của hệ thống Base gốc.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] ring-2 ring-white/40" />Dữ liệu thật qua API gốc</li>
            <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] ring-2 ring-white/40" />Đọc và ghi đúng thao tác gốc</li>
            <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] ring-2 ring-white/40" />Cấp, thu quyền cơ sở cho ứng dụng</li>
          </ul>
        </div>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        </section>
        {/* Vòng 13 slice S3: thẻ hướng dẫn premium ocean, mẫu hero → hướng dẫn → bảng quản trị như trang ứng dụng; chỉ trình bày, không đổi logic/API/route. */}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Hướng dẫn sử dụng trang">
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Tra cứu trước</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Tìm cơ sở theo tên hoặc mã trong bảng bên dưới trước khi mở biểu mẫu sửa.</p>
          </li>
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Kiểm tra trước khi lưu</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Trường bắt buộc phải đủ và đúng định dạng; biểu mẫu báo lỗi theo từng trường, chưa lưu khi còn lỗi.</p>
          </li>
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Phân biệt trạng thái rỗng</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">“Chưa có dữ liệu” khác “Không tìm thấy bản ghi phù hợp” và khác lỗi “Không tải được danh sách”.</p>
          </li>
        </ul>
      <BaseCrudClient config={{ title: "Chi tiết cơ sở", description: "Chi tiết cơ sở: dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc, gồm cấp/thu quyền cơ sở cho ứng dụng.", listAction: 'Organize_GetTreeGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên cơ sở' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'ShortName', label: 'Tên ngắn', placeholder: 'Vui lòng nhập tên ngắn' }, { name: 'Code', label: 'Mã cơ sở' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'gjjgdm', label: 'Mã quốc gia', placeholder: 'Vui lòng nhập mã quốc gia' }, { name: 'ParentId', label: 'Cơ sở cha', type: 'select', required: true, parentTree: { action: 'Organize_GetChildTreeSelectJson' } }, { name: 'CategoryCode', label: 'Phân loại cơ sở', type: 'select', required: true, codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'OrganizeType' }, valueFields: ['id'], labelFields: ['text'] } }, { name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true, valueLabels: { 'true': 'Được sửa', 'false': 'Không được sửa', '': 'Không được sửa' } }, { name: 'ybxzqhCode', label: 'Mã phân vùng hành chính BHYT', placeholder: 'Vui lòng nhập mã phân vùng' }, { name: 'ybxzqhName', label: 'Tên phân vùng hành chính BHYT', placeholder: 'Vui lòng nhập tên phân vùng' }, { name: 'TelePhone', label: 'Điện thoại' , required: true, placeholder: 'Vui lòng nhập số điện thoại'}, { name: 'Email', label: 'Email', type: 'email', placeholder: 'Vui lòng nhập địa chỉ email' }, { name: 'WeChat', label: 'WeChat', placeholder: 'Vui lòng nhập số WeChat chính thức' }, { name: 'Fax', label: 'Fax', placeholder: 'Vui lòng nhập số fax' }, { name: 'Address', label: 'Địa chỉ' , required: true, placeholder: 'Vui lòng nhập địa chỉ'}, { name: 'Description', label: 'Giới thiệu', type: 'textarea', placeholder: 'Vui lòng nhập giới thiệu' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: 'Vui lòng nhập thứ tự' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Organize_GetFormJson', submitAction: 'Organize_SubmitForm', deleteAction: 'Organize_DeleteForm' }} />
      </div>
      </div>
    </Shell>
  );
}

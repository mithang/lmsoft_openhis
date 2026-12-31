import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { SystemAppsClient } from '@/components/SystemAppsClient';
import { requireOperator } from '@/lib/require-operator';

export const metadata: Metadata = {
  title: 'Ứng dụng hệ thống | Base Web',
};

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
      {/* Vòng 37 S1 mẫu 3: trắng chủ đạo, một xanh đậm #003087 cho tiêu đề/nút chính/link, viền xám mỏng, không hiệu ứng chuyển màu, nội dung full màn hình; chỉ trình bày, giữ nguyên logic/dữ liệu/route. */}
      <div className="min-w-0 w-full max-w-none space-y-5">
        <section aria-labelledby="ung-dung-tieu-de" className="w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white px-5 py-6 shadow-none sm:px-7 sm:py-7">
        <div className="min-w-0 w-full max-w-none">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị nền tảng · Ứng dụng</p>
          <h1 id="ung-dung-tieu-de" className="mt-2 break-words text-2xl font-bold tracking-tight text-[#1F2A33] sm:text-3xl">Ứng dụng hệ thống</h1>
          <p className="mt-2 w-full max-w-none text-sm leading-6 text-[#42525E]">Các ứng dụng đã đăng ký trong hệ thống (mã ứng dụng, tên, loại cấp quyền và tên miền) — dữ liệu thật qua hệ thống gốc, chỉ đọc, chỉ gồm ứng dụng đang hoạt động.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />Dữ liệu thật từ hệ thống gốc</li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />Chỉ ứng dụng đang hoạt động</li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />Thêm, sửa, xóa ở mục quản trị bên dưới</li>
          </ul>
        </div>
        </section>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Hướng dẫn sử dụng trang">
          <li className="overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Phạm vi</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Chỉ ứng dụng đang hoạt động; tên miền và máy chủ giữ nguyên văn dữ liệu gốc.</p>
          </li>
          <li className="overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Tra cứu trước</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Mục 01 liệt kê ứng dụng đã đăng ký để kiểm tra mã, tên và loại cấp quyền.</p>
          </li>
          <li className="overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị ở mục 02</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Thêm, sửa, xóa và cấp hoặc thu quyền mọi cơ sở thực hiện ở mục quản trị bên dưới.</p>
          </li>
        </ul>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-sm font-bold text-[#003087] shadow-none">01</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#1F2A33]">Tra cứu ứng dụng đã đăng ký</h2>
            <p className="mt-0.5 text-sm leading-6 text-[#5A6B76]">Danh sách chỉ đọc từ hệ thống gốc; không thay đổi dữ liệu tại mục này.</p>
          </div>
        </div>
        <p className="his-alert">
          Lưu ý: cổng SSO (quan-tri/ung-dung) đã có trang quản trị tương đương; trang này chỉ tra cứu tại
          Base Web. Thêm/sửa/xóa ứng dụng ở mục quản trị bên dưới. Tên miền/máy chủ nguyên văn từ API, rỗng hiện —.
        </p>
        <div className="min-w-0 w-full max-w-none">
          <SystemAppsClient />
        </div>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-sm font-bold text-[#003087] shadow-none">02</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#1F2A33]">Quản trị ứng dụng</h2>
            <p className="mt-0.5 text-sm leading-6 text-[#5A6B76]">Đọc và ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc.</p>
          </div>
        </div>
      <div className="min-w-0 w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5">
      <BaseCrudClient config={{ title: "Quản trị ứng dụng hệ thống", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Application_GetGridJson', idField: 'Id', clientPaging: true, fields: [{ name: 'Name', label: 'Tên ứng dụng' , required: true, placeholder: 'Vui lòng nhập tên ứng dụng'}, { name: 'Host', label: 'Địa chỉ máy chủ' , required: true, placeholder: 'Vui lòng nhập địa chỉ máy chủ'}, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Application_GetFormJson', submitAction: 'Application_SubmitForm', rowActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' } }, { label: 'Thu quyền mọi cơ sở', action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' } }] }} />
      </div>
      </div>
    </Shell>
  );
}

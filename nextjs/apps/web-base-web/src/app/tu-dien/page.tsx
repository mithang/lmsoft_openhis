import type { Metadata } from 'next';
import Link from 'next/link';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { ClientsDataPanel } from '@/components/ClientsDataPanel';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { PremiumGuideStrip } from '../danh-muc-thuoc/PremiumGuideStrip';
import {
  SYS_ITEMS_HREF,
  SYS_ITEMS_SOURCE,
} from '@/lib/tu-dien';

export const metadata: Metadata = {
  title: 'Quản lý từ điển | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Quản lý từ điển (ItemsData/Index + Form) — dot-132 (#145, research-17).
 *
 * Phần đọc: giới thiệu + link rõ tới trang Sys_Items thật chỉ-đọc
 * (GetItemDetailsList). Phần ghi: bảng quản trị ItemsData phía dưới nối
 * thật GetGridJson/GetFormJson/SubmitForm qua API gốc (vòng 15 S1 sửa
 * chú thích lỗi thời D5 của round14-l3-f2-checklist; gốc không có xóa).
 * Không form giả, không nút ghi giả, không mock/hardcode dữ liệu; số đếm
 * hiển thị lấy từ dữ liệu thật lúc chạy, không in cứng số thăm dò cũ
 * (defect D4 cùng checklist).
 * Vòng 20 S1 (LC-016/LC-023): không khai cột AllowEdit cho
 * ItemsData — Base Web gốc (ItemsData/Index) không có cột/chặn
 * AllowEdit, mục dùng chung OrganizeId='*' sửa được qua
 * SubmitForm; cột AllowEdit là của bản HOSP theo tổ chức, áp vào
 * đây làm nút Sửa bị khóa vĩnh viễn. Xem
 * docs/round20-s1-dict-edit.md.
 * dot-3374 (trợ năng): mục xem từ điển dùng aria-labelledby trỏ tới
 * h2, liên kết (đã min-h 44px + vòng focus) có aria-describedby tới
 * đoạn mô tả số lượng; bổ sung placeholder tiếng Việt có dấu cho
 * trường Mô tả/Thứ tự còn thiếu (nhãn trường do BaseCrudClient gắn
 * htmlFor, không thay nhãn bằng placeholder).
 * Vòng 37 S5 mẫu 3: đầu trang/mục trắng phẳng full màn hình, viền
 * xám, một xanh #003087 duy nhất, chip/huy hiệu 44px — chỉ trình
 * bày, logic/dữ liệu giữ nguyên.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6 w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white px-5 py-6 shadow-none sm:px-7 sm:py-7">
        <div className="min-w-0">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Hệ thống thông tin bệnh viện — Base Web · Quản trị hệ thống</p>
          <h1 className="mt-2 break-words text-2xl font-bold text-[#1F2A33] sm:text-3xl">Quản lý từ điển</h1>
          <p className="mt-2 w-full max-w-none text-base leading-relaxed text-[#42525E]">
            Từ điển hệ thống (SysItems/SysItemsDetail) dùng chung cho toàn hệ thống — mỗi loại từ điển gồm nhiều mục
            con (mã lỗi, nhóm lớn, quốc tịch…). Trang gốc .NET (ItemsData) có cây loại từ điển và lưới chi tiết;
            ở cổng mới, phần <strong className="text-[#1F2A33]">đọc</strong> đã có trang dữ liệu thật riêng, phần ghi ở mục quản trị bên dưới.
          </p>
          <ul aria-label="Điểm chính" className="mt-4 flex flex-wrap gap-2">
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />
              Loại từ điển dùng chung toàn hệ thống
            </li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />
              Mục con theo từng loại, đếm trực tiếp từ dữ liệu thật
            </li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />
              Dữ liệu thật, chỉ đọc ở phần xem
            </li>
          </ul>
        </div>
      </header>

      <section
        aria-labelledby="tu-dien-dung-chung-tieu-de"
        data-testid="tu-dien-sys-items-link"
        className="mb-6 w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-5 shadow-none sm:p-6"
      >
        <div className="flex flex-wrap items-center gap-2">
          <p className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-bold uppercase tracking-[0.14em] text-[#003087] shadow-none">
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />
            Dữ liệu dùng chung
          </p>
          <p className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-bold uppercase tracking-[0.14em] text-[#003087] shadow-none">
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087]" />
            Dữ liệu thật · Chỉ đọc
          </p>
        </div>
        <h2 id="tu-dien-dung-chung-tieu-de" className="mt-3 break-words text-lg font-bold text-[#1F2A33]">Xem từ điển dùng chung (dữ liệu thật, chỉ-đọc)</h2>
        <p id="tu-dien-dung-chung-mo-ta" className="mt-2 w-full max-w-none text-sm leading-relaxed text-[#42525E]">
          Danh sách các loại từ điển và mục con đang dùng từ {SYS_ITEMS_SOURCE} — tìm kiếm theo loại, đếm số mục trực tiếp từ dữ liệu thật và liệt kê các mục trong từng loại.
        </p>
        <Link prefetch={false}
          href={SYS_ITEMS_HREF}
          aria-describedby="tu-dien-dung-chung-mo-ta"
          className="mt-4 inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-sm bg-[#003087] px-5 py-2.5 text-sm font-semibold text-white shadow-none hover:bg-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
        >
          Mở từ điển dùng chung
          <span aria-hidden="true">→</span>
        </Link>
      </section>
      <PremiumGuideStrip
        steps={[
          'Xem từ điển dùng chung ở mục dữ liệu thật phía trên.',
          'Tra dữ liệu khởi tạo phía máy khách, tìm không cần gõ dấu.',
          'Quản trị mục từ điển ở bảng phía dưới, chọn đúng loại trước khi sửa.',
        ]}
        emptyHint="Nếu danh sách trống, hãy xóa từ khóa tìm kiếm. Nếu hiện lỗi tải dữ liệu, bấm Tải lại trong khung dữ liệu khởi tạo hoặc Thử lại trong khung lỗi trước khi thêm mục mới."
      />
      <ClientsDataPanel />
      <BaseCrudClient config={{ title: "Quản trị mục từ điển", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsData_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên mục' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'Code', label: 'Mã mục' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'ItemId', label: 'Loại từ điển', type: 'select', required: true }, { name: 'Description', label: 'Mô tả', type: 'textarea', placeholder: 'Vui lòng nhập mô tả' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: 'Vui lòng nhập thứ tự' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ItemsData_GetFormJson', submitAction: 'ItemsData_SubmitForm', itemsTypeFilter: true, clientPaging: true, keywordPlaceholder: 'Tên/Mã', note: "Chọn loại từ điển ở cây phía trên để xem/thêm/sửa các mục của loại đó như trang gốc; thêm mới lấy loại đang chọn, đổi loại ngay trong biểu mẫu nếu cần." }} />
    </Shell>
  );
}

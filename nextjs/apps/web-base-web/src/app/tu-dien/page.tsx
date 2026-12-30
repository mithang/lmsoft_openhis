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
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6 overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-[image:var(--his-gradient-sidebar)] p-5 shadow-[var(--his-shadow-md)] sm:p-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--his-ocean-accent-soft)]">Hệ thống thông tin bệnh viện — Base Web · Quản trị hệ thống</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Quản lý từ điển</h1>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-[var(--his-ocean-tint)]">
          Từ điển hệ thống (SysItems/SysItemsDetail) dùng chung cho toàn hệ thống — mỗi loại từ điển gồm nhiều mục
          con (mã lỗi, nhóm lớn, quốc tịch…). Trang gốc .NET (ItemsData) có cây loại từ điển và lưới chi tiết;
          ở cổng mới, phần <strong className="text-white">đọc</strong> đã có trang dữ liệu thật riêng, phần ghi ở mục quản trị bên dưới.
        </p>
        <ul aria-label="Điểm chính" className="mt-4 flex flex-wrap gap-2">
          <li className="inline-flex min-h-[32px] items-center rounded-full border border-white/30 bg-white/10 px-3 py-1 text-sm font-medium text-white">Loại từ điển dùng chung toàn hệ thống</li>
          <li className="inline-flex min-h-[32px] items-center rounded-full border border-white/30 bg-white/10 px-3 py-1 text-sm font-medium text-white">Mục con theo từng loại, đếm trực tiếp từ dữ liệu thật</li>
          <li className="inline-flex min-h-[32px] items-center rounded-full border border-white/30 bg-white/10 px-3 py-1 text-sm font-medium text-white">Dữ liệu thật, chỉ đọc ở phần xem</li>
        </ul>
      </header>

      <section
        aria-labelledby="tu-dien-dung-chung-tieu-de"
        data-testid="tu-dien-sys-items-link"
        className="mb-6 rounded-2xl border border-[var(--his-ocean-border)] border-t-4 border-t-[#1283C3] bg-white p-5 shadow-[var(--his-shadow-sm)] sm:p-6"
      >
        <p className="inline-flex min-h-[32px] items-center rounded-full bg-[var(--his-ocean-tint)] px-3 py-1 text-sm font-semibold uppercase tracking-wide text-[var(--his-ocean-primary)]">Dữ liệu dùng chung</p>
        <h2 id="tu-dien-dung-chung-tieu-de" className="mt-1 text-lg font-bold text-[var(--his-ocean-deep)]">Xem từ điển dùng chung (dữ liệu thật, chỉ-đọc)</h2>
        <p id="tu-dien-dung-chung-mo-ta" className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
          Danh sách các loại từ điển và mục con đang dùng từ {SYS_ITEMS_SOURCE} — tìm kiếm theo loại, đếm số mục trực tiếp từ dữ liệu thật và liệt kê các mục trong từng loại.
        </p>
        <Link prefetch={false}
          href={SYS_ITEMS_HREF}
          aria-describedby="tu-dien-dung-chung-mo-ta"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[image:var(--his-gradient-primary)] px-5 py-2 text-sm font-semibold text-white shadow-[var(--his-shadow-sm)] hover:bg-[image:var(--his-gradient-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2"
        >
          Mở từ điển dùng chung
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

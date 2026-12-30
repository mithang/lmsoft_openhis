import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { TopOrgsClient } from '@/components/TopOrgsClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /co-so — Quản lý cơ sở.
 *
 * dot-3350 (parity nhóm B vòng 2, mục 32 ma trận dot-3343):
 * Organize/GetGridJson gốc Base Web (Views/Organize/Index.cshtml +
 * OrganizeController.GetGridJson) là lưới phẳng phân trang chỉ gồm
 * cơ sở cấp cao nhất (GetPagintionListByTopOrg: ParentId is null,
 * keyword lọc Tên/Mã, sort CreateTime desc), cột Tên/Mã/Tên viết
 * tắt/Phân loại cơ sở/Điện thoại/WeChat/Fax/Email/Địa chỉ/Ghi chú/
 * Thứ tự/Hiệu lực/Thời gian tạo/Thời gian sửa cuối. Trước đây
 * allowlist BFF có Organize_GetGridJson nhưng caller UI = 0, trang
 * chỉ dùng biến thể cây Organize_GetTreeGridJson (HOSP) nên mục này
 * PARTIAL; panel đọc cũ qua API.Manage SysOrg/GetOrgList chỉ trả tên
 * (OrganizeId null, thiếu mã/địa chỉ/điện thoại) nên đã thay bằng
 * lưới gốc này — dữ liệu đầy đủ, đúng phạm vi cấp cao nhất.
 *
 * Quyết định giữ cây quản trị phía dưới (không đổi listAction của
 * CRUD sang GetGridJson): Organize_SubmitForm qua HOSP.API bắt buộc
 * cơ sở cấp trên (ParentId) và không tạo tổ chức cấp cao nhất kèm
 * quản trị viên mặc định như SubmitForm gốc Base Web, nên bản ghi
 * thêm/sửa qua CRUD là cơ sở cấp dưới — sẽ không xuất hiện trong
 * lưới chỉ-cấp-cao-nhất và sửa cơ sở cấp cao nhất qua form đó sẽ bị
 * ép gán cấp trên. Lưới gốc phía trên vì vậy chỉ đọc (không khai
 * submit/delete nên không có nút thêm/sửa/xóa giả); thêm/sửa/xóa
 * cơ sở cấp dưới làm ở cây quản trị, đúng dữ liệu từng phạm vi.
 */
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
        <section aria-labelledby="co-so-tieu-de" className="relative overflow-hidden rounded-2xl bg-[image:var(--his-gradient-sidebar)] px-5 py-6 text-white shadow-[var(--his-shadow-md)] sm:px-7 sm:py-7">
        <div className="relative min-w-0">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-sidebar-group)]">Quản trị nền tảng · Cơ sở</p>
          <h1 id="co-so-tieu-de" className="mt-2 break-words text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Quản lý cơ sở</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--his-sidebar-text)]">Tổ chức / cơ sở khám chữa bệnh trong hệ thống — dữ liệu thật từ hệ thống gốc.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] ring-2 ring-white/40" />Dữ liệu thật từ hệ thống gốc</li>
            <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] ring-2 ring-white/40" />Cơ sở cấp cao nhất: chỉ đọc</li>
            <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] ring-2 ring-white/40" />Cơ sở cấp dưới: thêm, sửa, xóa ở cây quản trị</li>
          </ul>
          {/* Vòng 19 S3b: điều hướng nhanh tới hai trang cơ sở liên
              quan ngay trong hero (route có sẵn), vùng bấm 44px. */}
          <nav aria-label="Trang cơ sở liên quan" className="mt-4 flex flex-wrap gap-2">
            <Link prefetch={false} href="/co-so/chi-tiet" className="inline-flex min-h-[44px] min-w-0 items-center gap-1.5 break-words rounded-lg bg-white px-4 py-2 text-sm font-bold text-[var(--his-ocean-deep)] shadow-sm hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--his-ocean-deep)]">
              <span className="min-w-0 break-words">Chi tiết cơ sở</span>
              <span aria-hidden="true" className="shrink-0 leading-none">›</span>
            </Link>
            <Link prefetch={false} href="/co-so/ung-dung" className="inline-flex min-h-[44px] min-w-0 items-center gap-1.5 break-words rounded-lg border border-white/40 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--his-ocean-deep)]">
              <span className="min-w-0 break-words">Ứng dụng của cơ sở</span>
              <span aria-hidden="true" className="shrink-0 leading-none">›</span>
            </Link>
          </nav>
        </div>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        </section>
        {/* dot-3387 slice 6/6 vòng 7: hướng dẫn vận hành khi dữ liệu cơ sở thật chưa tải được (kể cả IDENTITY_SIG_INVALID từ máy chủ). Bảng CRUD phía dưới tự hiện cảnh báo role="alert" + nút tải lại; khối này giải thích nguyên nhân và lối đi tiếp, không hiện số 0/danh sách rỗng giả, không đổi logic gọi API/route. */}
        <details className="his-coso-guidance group relative min-w-0 max-w-full overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white shadow-[var(--his-shadow-sm)]" data-testid="co-so-load-guidance">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
          <summary className="flex min-h-[44px] cursor-pointer flex-wrap items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-[var(--his-ocean-deep)] hover:bg-[var(--his-ocean-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-inset">
            <span aria-hidden="true" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[image:var(--his-gradient-primary)] text-base font-extrabold text-white shadow-[var(--his-shadow-sm)]">i</span>
            <span className="min-w-0 flex-1 break-words">Nếu danh sách cơ sở chưa tải được thì làm gì?</span>
            {/* Vòng 19 S3b: chỉ báo mở/đóng bằng chữ + mũi tên xoay,
                không dựa vào dấu mặc định của trình duyệt. */}
            <span className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3.5 py-1.5 text-sm font-bold text-[var(--his-ocean-header)]">
              <span className="group-open:hidden">Mở hướng dẫn</span>
              <span className="hidden group-open:inline">Đóng hướng dẫn</span>
              <span aria-hidden="true" className="leading-none transition-transform group-open:rotate-180">▾</span>
            </span>
          </summary>
          <div className="min-w-0 space-y-3 border-t border-[var(--his-ocean-border)] px-5 py-4 text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
            <p className="break-words">
              Khi bảng phía dưới báo lỗi, dữ liệu cơ sở thật chưa tải được — bảng trống hay số lượng 0 trong lúc lỗi
              <strong className="text-[var(--his-ocean-deep)]"> không có nghĩa là bệnh viện chưa có cơ sở nào</strong>.
              Hãy bấm nút tải lại trong cảnh báo của bảng trước; tránh thêm, sửa hoặc xóa cơ sở cho tới khi danh sách tải lại thành công.
            </p>
            <p className="break-words">
              Phân biệt ba trạng thái trong bảng: <strong className="text-[var(--his-ocean-deep)]">“Chưa có dữ liệu”</strong> nghĩa là
              danh sách đã tải thành công nhưng chưa có bản ghi; <strong className="text-[var(--his-ocean-deep)]">“Không tìm thấy bản ghi phù hợp”</strong> nghĩa là
              điều kiện lọc hiện tại chưa khớp bản ghi nào, hãy xóa điều kiện lọc rồi xem lại; còn
              <strong className="text-[var(--his-ocean-deep)]"> “Không tải được danh sách”</strong> là lỗi tải dữ liệu, cần bấm “Tải lại danh sách” như hướng dẫn ở trên.
            </p>
            <p className="break-words">
              Nếu cảnh báo chứa mã <code className="break-all rounded bg-[var(--his-ocean-bg)] px-1.5 py-0.5 font-mono text-xs font-semibold text-[var(--his-ocean-deep)]">IDENTITY_SIG_INVALID</code>,
              máy chủ chưa xác thực được danh tính của phiên làm việc: đây là lỗi xác thực/cấu hình phía máy chủ,
              không phải do thao tác của bạn. Hãy thử tải lại trang; nếu vẫn lỗi, báo quản trị hệ thống kiểm tra cấu hình
              ký danh tính giữa các máy chủ, gửi kèm mã lỗi và thời gian xảy ra.
            </p>
            <p className="flex flex-wrap gap-2">
              <Link prefetch={false} href="/co-so" className="inline-flex min-h-[44px] items-center rounded-lg bg-[image:var(--his-btn-primary-bg)] px-4 py-2 text-sm font-semibold text-white shadow-[var(--his-shadow-sm)] hover:bg-[image:var(--his-btn-primary-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2">
                Thử tải lại trang cơ sở
              </Link>
              <Link prefetch={false} href="/" className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--his-border-strong)] bg-white px-4 py-2 text-sm font-semibold text-[var(--his-ocean-primary)] hover:border-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)] hover:text-[var(--his-ocean-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2">
                Về trang chủ xem trạng thái kết nối
              </Link>
            </p>
          </div>
        </details>
        <div className="min-w-0 max-w-full">
          <TopOrgsClient />
        </div>
      <BaseCrudClient config={{ title: "Quản trị cơ sở", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Organize_GetTreeGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên cơ sở' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'ShortName', label: 'Tên ngắn', placeholder: 'Vui lòng nhập tên ngắn' }, { name: 'Code', label: 'Mã cơ sở' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'gjjgdm', label: 'Mã quốc gia', placeholder: 'Vui lòng nhập mã quốc gia' }, { name: 'ParentId', label: 'Cơ sở cha', type: 'select', required: true, parentTree: { action: 'Organize_GetChildTreeSelectJson' } }, { name: 'CategoryCode', label: 'Phân loại cơ sở', type: 'select', required: true, codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'OrganizeType' }, valueFields: ['id'], labelFields: ['text'] } }, { name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true, valueLabels: { 'true': 'Được sửa', 'false': 'Không được sửa', '': 'Không được sửa' } }, { name: 'ybxzqhCode', label: 'Mã phân vùng hành chính BHYT', placeholder: 'Vui lòng nhập mã phân vùng' }, { name: 'ybxzqhName', label: 'Tên phân vùng hành chính BHYT', placeholder: 'Vui lòng nhập tên phân vùng' }, { name: 'TelePhone', label: 'Điện thoại' , required: true, placeholder: 'Vui lòng nhập số điện thoại'}, { name: 'Email', label: 'Email', type: 'email', placeholder: 'Vui lòng nhập địa chỉ email' }, { name: 'WeChat', label: 'WeChat', placeholder: 'Vui lòng nhập số WeChat chính thức' }, { name: 'Fax', label: 'Fax', placeholder: 'Vui lòng nhập số fax' }, { name: 'Address', label: 'Địa chỉ' , required: true, placeholder: 'Vui lòng nhập địa chỉ'}, { name: 'Description', label: 'Giới thiệu', type: 'textarea', placeholder: 'Vui lòng nhập giới thiệu' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: 'Vui lòng nhập thứ tự' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Organize_GetFormJson', submitAction: 'Organize_SubmitForm', deleteAction: 'Organize_DeleteForm' }} />
      </div>
      </div>
    </Shell>
  );
}

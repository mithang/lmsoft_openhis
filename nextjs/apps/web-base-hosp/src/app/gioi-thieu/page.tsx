import type { Metadata } from 'next';
import Link from 'next/link';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Giới thiệu nền tảng | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Giới thiệu nền tảng (Home/About .NET) — trang tĩnh DONE.
 * Base HOSP là portal quản trị nền tảng của bệnh viện: tổ chức, khoa/phòng,
 * nhân viên, vai trò/quyền, menu, danh mục thuốc/thanh toán/phục hồi/sản phẩm
 * dùng chung cho toàn bộ 11 portal. Không bịa số liệu, không gọi API.
 *
 * dot-3079 (slice6 demo assets/flow, senior tự phê duyệt): nghiên cứu
 * VNPT HIS / Viettel HIS / FPT.eHospital (luồng tiếp nhận → khám → cận
 * lâm sàng → dược → viện phí → báo cáo, danh mục chuẩn hóa một nơi) và
 * Oracle Health Command Center / Epic Grand Central (tổng quan trạng
 * thái trước, luồng theo chặng, trạng thái rõ) — trang giới thiệu trước
 * đây chỉ là hai hộp phẳng không điều hướng, sơ sài so với trang chủ và
 * không dẫn được buổi demo. Nâng cấp hẹp: hero đồng bộ trang chủ + sáu
 * chặng demo đúng kịch bản docs/kich-ban-demo-6-chang-dot3067.md, mỗi
 * chặng liên kết thật tới màn đã có (không nút giả, không số bịa),
 * lưới một cột trên điện thoại, hai/ba cột trên máy tính, liên kết chạm
 * tối thiểu 44px. Không đụng Shell.tsx, không đổi nghiệp vụ/API/route.
 * dot-3322 (PREMIUM đợt 5): his-hero-premium xanh biển đậm sâu +
 * hoa văn/ECG, thẻ chặng his-stage-card, phạm vi his-panel-premium,
 * lưu ý his-note-premium; chỉ trình bày.
 * dot-3308 (PREMIUM giới thiệu): hero gradient đậm đồng bộ đăng
 * nhập xanh biển đậm #073B5C chữ sáng đạt AA (dot-3340 ocean
 * sweep), huy hiệu + điểm nhấn xanh biển sáng, thẻ
 * chặng nâng nhẹ khi rê chuột, liên kết dạng chip có mũi tên,
 * phạm vi quản trị dạng lưới thẻ, lưu ý dữ liệu viền hổ phách.
 * Chỉ trình bày, giữ nguyên nội dung/liên kết thật.
 */
const DEMO_STAGES: {
  step: string;
  title: string;
  detail: string;
  links: { href: string; label: string }[];
}[] = [
  {
    step: 'Chặng 1',
    title: 'Trang chủ và trạng thái kết nối',
    detail:
      'Tổng quan quản trị, lời chào và trạng thái kết nối dữ liệu thật — lỗi hiện rõ, không che bằng số liệu mẫu.',
    links: [{ href: '/', label: 'Mở trang chủ' }],
  },
  {
    step: 'Chặng 2',
    title: 'Tổ chức, con người và phân quyền',
    detail:
      'Từ cơ sở y tế xuống khoa/phòng, nhân viên gắn khoa/phòng, rồi vai trò quyết định ai được thấy và làm gì.',
    links: [
      { href: '/to-chuc/khoa-phong', label: 'Khoa / Phòng' },
      { href: '/to-chuc/nhan-vien', label: 'Nhân viên' },
      { href: '/to-chuc/vai-tro', label: 'Vai trò' },
    ],
  },
  {
    step: 'Chặng 3',
    title: 'Dữ liệu cơ bản dùng chung',
    detail:
      'Danh mục thuốc và chẩn đoán chuẩn hóa một nơi cho toàn viện, tra cứu được bằng tiếng Việt có dấu và không dấu.',
    links: [
      { href: '/du-lieu-co-ban/thuoc', label: 'Danh mục thuốc' },
      { href: '/du-lieu-co-ban/chan-doan', label: 'Chẩn đoán' },
    ],
  },
  {
    step: 'Chặng 4',
    title: 'Thanh toán: hạng mục phí và giường bệnh',
    detail:
      'Quản trị nền nối thẳng vận hành thu phí và nội trú: hạng mục phí kèm đơn giá, giường bệnh theo khu và phòng.',
    links: [
      { href: '/thanh-toan/hang-muc-phi', label: 'Hạng mục phí' },
      { href: '/thanh-toan/giuong-benh', label: 'Giường bệnh' },
    ],
  },
  {
    step: 'Chặng 5',
    title: 'Thông báo và hội chẩn',
    detail:
      'Kênh phối hợp nội bộ tập trung: danh sách và trạng thái thông báo, phòng hội chẩn và chuyên gia.',
    links: [
      { href: '/thong-bao', label: 'Thông báo' },
      { href: '/he-thong/tu-van', label: 'Hội chẩn' },
    ],
  },
  {
    step: 'Chặng 6',
    title: 'Kết và bước tiếp theo',
    detail:
      'Đây là portal đầu tiên; các portal nghiệp vụ còn lại chuyển đổi sau khi portal này được chấp nhận. Dùng thật cần dữ liệu bệnh viện thật, đào tạo và nghiệm thu với nhân viên thật.',
    links: [{ href: '/', label: 'Quay về trang chủ' }],
  },
];

export default async function AboutPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="his-hero-premium mb-6 pb-14 sm:pb-16">
        <div aria-hidden="true" className="his-hero-pattern" />
        <div aria-hidden="true" className="his-hero-shade" />
        <div aria-hidden="true" className="his-hero-ecg">
          <svg viewBox="0 0 600 44" preserveAspectRatio="none" fill="none" aria-hidden="true"><path d="M0 26h90l14-14 18 24 14-10h84l14-18 20 28 14-10h92l14-14 18 24 14-10h194" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>
        </div>
        <div aria-hidden="true" className="his-hero-rings -right-20 -top-24 h-56 w-56" />
        <div className="relative">
          <p className="his-eyebrow-pill his-chip-glass">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#9CC6DE]" />
            Nền tảng quản trị · Base HOSP
          </p>
        <h1 className="his-hero-title mt-4 text-[clamp(1.65rem,5vw,2.4rem)]">
          Giới thiệu nền tảng — Base HOSP
        </h1>
        <p className="his-hero-lede mt-2 max-w-3xl text-sm sm:text-base">
          Cổng quản trị bệnh viện — nơi quản trị dữ liệu nền tảng dùng chung
          cho toàn hệ OpenHIS: tổ chức, con người, quyền truy cập và danh mục
          dùng chung. Luồng trình diễn đi đúng thứ tự quản trị thật, từ trang
          chủ tới tổ chức, dữ liệu cơ bản, thanh toán rồi thông báo và hội chẩn.
        </p>
        <span aria-hidden="true" className="his-accent-line mt-4" />
        </div>
      </header>

      <section aria-label="Luồng trình diễn sáu chặng" className="his-panel-premium p-4 sm:p-6">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">
          Luồng trình diễn sáu chặng
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Sáu chặng trong khoảng mười phút trên máy tính, kiểm tra nhanh lại
          trên khung điện thoại ở từng chặng. Mọi liên kết dưới đây đều mở màn
          thật đã có trong cổng này.
        </p>
        <ol className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_*]:min-w-0 [&_p]:break-words">
          {DEMO_STAGES.map((stage) => (
            <li
              key={stage.step}
              className="his-stage-card flex min-w-0 flex-col overflow-hidden border border-slate-200 bg-gradient-to-b from-white to-[#F4F9FC]/60 p-4 ring-1 ring-slate-900/5 hover:border-[#9CC6DE] sm:p-5 before:absolute before:inset-x-0 before:top-0 before:h-1.5 before:bg-gradient-to-r before:from-[#0A4D73] before:via-[#1283C3] before:to-[#5FA8CF]"
            >
              <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#0A4D73] px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-sm">
                {stage.step}
              </p>
              <h3 className="mt-1 text-base font-semibold leading-snug text-slate-900">
                {stage.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-700">
                {stage.detail}
              </p>
              <ul className="mt-3 flex flex-col gap-1.5">
                {stage.links.map((link) => (
                  <li key={`${stage.step}-${link.href}`} className="min-w-0">
                    <Link
                      prefetch={false}
                      href={link.href}
                      className="his-link-premium flex min-h-[48px] items-center justify-between gap-2 break-words bg-[#F4F9FC]/80 px-3 text-sm font-semibold text-[#04263B] ring-1 ring-inset ring-[#E3F0F7] hover:bg-[#E3F0F7] hover:ring-[#9CC6DE]"
                    >
                      <span className="min-w-0">{link.label}</span>
                      <span aria-hidden="true" className="shrink-0 text-[#0A4D73]">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Phạm vi quản trị" className="his-panel-premium mt-6 p-4 sm:p-6">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">Phạm vi quản trị</h2>
        <ul className="mt-3 grid grid-cols-1 gap-3 text-sm leading-relaxed text-slate-700 sm:grid-cols-2 [&_li]:min-w-0 [&_li]:break-words [&_li]:rounded-2xl [&_li]:border [&_li]:border-slate-200 [&_li]:bg-gradient-to-b [&_li]:from-white [&_li]:to-slate-50 [&_li]:p-4 [&_li]:shadow-sm">
          <li>Tổ chức: cơ sở y tế, khoa/phòng, nhân viên, chức vụ, vai trò và phân quyền, người dùng, menu chức năng.</li>
          <li>Danh mục dùng chung: từ điển, dân tộc, quốc tịch, chẩn đoán, chứng hậu Đông y, thuốc (cách dùng, dạng bào chế, đơn vị, phân loại, nhà cung cấp, khoa dược, cửa sổ phát thuốc, kháng sinh, đơn điện tử).</li>
          <li>Thanh toán: phân loại phí, hạng mục phí, tần suất y lệnh, ủy quyền thuốc, khu/phòng/giường bệnh, dữ liệu BHYT.</li>
          <li>Phục hồi chức năng, sản phẩm, cấu hình toàn cục, đăng ký truy cập API, quản lý báo cáo, thư viện dùng chung, hội chẩn.</li>
        </ul>
      </section>

      <section aria-label="Lưu ý về dữ liệu" className="his-note-premium mt-6 p-4 sm:p-6">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">Lưu ý về dữ liệu</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          Trang này là trang tĩnh, không hiển thị số liệu quản trị. Các danh sách quản trị đã nối thật
          qua API gốc và mã truy cập dịch vụ — xem từng trang để biết trạng thái chặn thật còn lại.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          Dòng nào mang dấu <strong>ZZFAKE</strong> là dữ liệu giả có đánh dấu
          để trình diễn và kiểm thử, không phải dữ liệu thật của bệnh viện;
          toàn bộ ZZFAKE được dọn sạch đếm về không trước khi triển khai thật,
          dữ liệu thật chỉ nhập khi triển khai tại bệnh viện.
        </p>
      </section>
    </Shell>
  );
}

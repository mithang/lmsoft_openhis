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
 * Mẫu 3: trắng chủ đạo, xanh biển đậm một màu #003087, thẻ trắng
 * viền xám mảnh, không chuyển màu/chip sặc sỡ, full bề ngang.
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
      <header className="mb-4 w-full border border-[#D0D7DE] bg-white p-4 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#003087]">
          Nền tảng quản trị · Base HOSP
        </p>
        <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-tight text-[#1F2A33] sm:text-[32px]">
          Giới thiệu nền tảng — Base HOSP
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#42525E] sm:text-base">
          Cổng quản trị bệnh viện — nơi quản trị dữ liệu nền tảng dùng chung
          cho toàn hệ OpenHIS: tổ chức, con người, quyền truy cập và danh mục
          dùng chung. Luồng trình diễn đi đúng thứ tự quản trị thật, từ trang
          chủ tới tổ chức, dữ liệu cơ bản, thanh toán rồi thông báo và hội chẩn.
        </p>
      </header>

      <section aria-label="Luồng trình diễn sáu chặng" className="w-full border border-[#D0D7DE] bg-white p-4 sm:p-6">
        <h2 className="text-lg font-bold tracking-tight text-[#1F2A33]">
          Luồng trình diễn sáu chặng
        </h2>
        <p className="mt-1 text-sm text-[#5A6B76]">
          Sáu chặng trong khoảng mười phút trên máy tính, kiểm tra nhanh lại
          trên khung điện thoại ở từng chặng. Mọi liên kết dưới đây đều mở màn
          thật đã có trong cổng này.
        </p>
        <ol className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_*]:min-w-0 [&_p]:break-words">
          {DEMO_STAGES.map((stage) => (
            <li
              key={stage.step}
              className="flex min-w-0 flex-col border border-[#D0D7DE] bg-white p-4 hover:border-[#003087] sm:p-5"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-[#003087]">
                {stage.step}
              </p>
              <h3 className="mt-1 text-base font-semibold leading-snug text-[#1F2A33]">
                {stage.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#42525E]">
                {stage.detail}
              </p>
              <ul className="mt-3 flex flex-col gap-1.5">
                {stage.links.map((link) => (
                  <li key={`${stage.step}-${link.href}`} className="min-w-0">
                    <Link
                      prefetch={false}
                      href={link.href}
                      className="flex min-h-[48px] items-center justify-between gap-2 break-words border border-[#D0D7DE] bg-white px-3 text-sm font-semibold text-[#005EB8] hover:border-[#003087] hover:text-[#003087] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005EB8]"
                    >
                      <span className="min-w-0">{link.label}</span>
                      <span aria-hidden="true" className="shrink-0 text-[#003087]">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Phạm vi quản trị" className="mt-4 w-full border border-[#D0D7DE] bg-white p-4 sm:p-6">
        <h2 className="text-lg font-bold tracking-tight text-[#1F2A33]">Phạm vi quản trị</h2>
        <ul className="mt-3 grid grid-cols-1 gap-3 text-sm leading-relaxed text-[#42525E] sm:grid-cols-2 [&_li]:min-w-0 [&_li]:break-words [&_li]:border [&_li]:border-[#D0D7DE] [&_li]:bg-white [&_li]:p-4">
          <li>Tổ chức: cơ sở y tế, khoa/phòng, nhân viên, chức vụ, vai trò và phân quyền, người dùng, menu chức năng.</li>
          <li>Danh mục dùng chung: từ điển, dân tộc, quốc tịch, chẩn đoán, chứng hậu Đông y, thuốc (cách dùng, dạng bào chế, đơn vị, phân loại, nhà cung cấp, khoa dược, cửa sổ phát thuốc, kháng sinh, đơn điện tử).</li>
          <li>Thanh toán: phân loại phí, hạng mục phí, tần suất y lệnh, ủy quyền thuốc, khu/phòng/giường bệnh, dữ liệu BHYT.</li>
          <li>Phục hồi chức năng, sản phẩm, cấu hình toàn cục, đăng ký truy cập API, quản lý báo cáo, thư viện dùng chung, hội chẩn.</li>
        </ul>
      </section>

      <section aria-label="Lưu ý về dữ liệu" className="mt-4 w-full border border-[#D0D7DE] bg-white p-4 sm:p-6">
        <h2 className="text-lg font-bold tracking-tight text-[#1F2A33]">Lưu ý về dữ liệu</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#42525E]">
          Trang này là trang tĩnh, không hiển thị số liệu quản trị. Các danh sách quản trị đã nối thật
          qua API gốc và mã truy cập dịch vụ — xem từng trang để biết trạng thái chặn thật còn lại.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[#42525E]">
          Dòng nào mang dấu <strong>ZZFAKE</strong> là dữ liệu giả có đánh dấu
          để trình diễn và kiểm thử, không phải dữ liệu thật của bệnh viện;
          toàn bộ ZZFAKE được dọn sạch đếm về không trước khi triển khai thật,
          dữ liệu thật chỉ nhập khi triển khai tại bệnh viện.
        </p>
      </section>
    </Shell>
  );
}

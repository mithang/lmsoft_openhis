import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /gioi-thieu — Giới thiệu nền tảng (Home/About .NET). Trang TĨNH, DONE:
 * view gốc là trang tĩnh giới thiệu framework Newtouch (ASP.NET MVC + EF6 +
 * Bootstrap, mã nguồn mở, Apache License 2.0) — không có dữ liệu máy chủ.
 * dot-3367: hero + thẻ ocean premium nhẹ, nội dung giữ nguyên từ bản gốc
 * (chỉ chuẩn hoá "SQLServer" thành "SQL Server"), không đổi logic/API.
 * Vòng 13 slice 2: vạch nhấn dưới tiêu đề, chấm trạng thái ở chip,
 * thẻ có số thứ tự + vạch đỉnh xanh biển và bóng khi di chuột.
 * dot-3374 (trợ năng): thẻ dùng aria-labelledby trỏ tới tiêu đề
 * thật thay aria-label trùng nội dung h2 (tránh landmark region lặp
 * nhãn cho trình đọc màn hình); không có phần tử tương tác riêng.
 * Vòng 34 slice S2 (premium ocean, senior tự phê duyệt ở
 * docs/round34-s2-premium.md): họ trang còn phẳng nhất của cổng —
 * eyebrow chữ trần nhỏ và chip cao khoảng 24px nâng thành huy hiệu
 * phạm vi/chip tối thiểu 44px chữ text-sm, thêm huy chương nền
 * tảng trang trí ẩn màn hình hẹp, vạch gradient đáy hero, số thứ
 * tự thẻ thành huy chương 44px xanh biển đậm, tiêu đề thẻ/nội
 * dung phân cấp lớn hơn, ghi chú cuối trang có biểu tượng trong ô
 * 44px. Chỉ trình bày: nội dung, route, requireOperator và nhãn
 * truy cập giữ nguyên, không thêm chữ hiển thị mới.
 */
const CARDS: { title: string; body: string }[] = [
  {
    title: 'Giữ lại nguồn gốc',
    body: 'Khi sử dụng, vui lòng giữ lại nguồn gốc, không dùng cho các nền tảng web vi phạm pháp luật như lừa đảo và các trang web bất hợp pháp khác. Quyền giải thích cuối cùng về bản quyền thuộc về «Nhóm Newtouch».',
  },
  {
    title: 'Khung phát triển mã nguồn mở',
    body: 'Newtouch là khung phát triển mã nguồn mở, giúp giảm phần lớn công việc lặp lại trong dự án, giúp lập trình viên tránh phải tăng ca!',
  },
  {
    title: 'Giấy phép Apache License 2.0',
    body: 'Sử dụng giấy phép Apache License 2.0, áp dụng các khung phổ biến, dễ tiếp cận, đơn giản dễ học, chi phí học tập thấp. Có thể phát triển tiếp hoàn toàn, cơ bản đáp ứng phần lớn nhu cầu dự án.',
  },
  {
    title: 'Cơ sở dữ liệu và kiến trúc',
    body: 'Hỗ trợ nhiều loại cơ sở dữ liệu như SQL Server, MySQL, Oracle, SQLite, Access. Thiết kế mô-đun, cấu trúc phân tầng rõ ràng. Tích hợp sẵn một loạt chức năng cơ bản của quản lý thông tin doanh nghiệp.',
  },
];

export default async function AboutPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="relative mb-6 overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-[image:var(--his-gradient-sidebar)] p-5 pb-7 shadow-[var(--his-shadow-md)] sm:p-8 sm:pb-9">
        <div className="flex items-start justify-between gap-5">
          <div className="min-w-0">
            <p className="mb-3 inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-white/25 bg-[#073B5C]/60 px-3.5 py-1.5 text-sm font-semibold uppercase tracking-wide text-[var(--his-ocean-accent-soft)]">
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#7FC3E6]" />
              Hệ thống thông tin bệnh viện — Base Web · Giới thiệu
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white">Giới thiệu nền tảng Newtouch</h1>
            <span aria-hidden="true" className="mt-3 block h-1.5 w-20 rounded-full bg-[var(--his-ocean-accent-soft)]" />
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-[var(--his-ocean-tint)]">
              Trang tĩnh — nội dung giữ nguyên từ trang giới thiệu của bản gốc (không có dữ liệu máy chủ).
            </p>
            <ul aria-label="Điểm chính" className="mt-5 flex flex-wrap gap-2.5">
              <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white"><span aria-hidden="true" className="his-status-dot" />Mã nguồn mở</li>
              <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white"><span aria-hidden="true" className="his-status-dot" />Giấy phép Apache License 2.0</li>
              <li className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white"><span aria-hidden="true" className="his-status-dot" />Nhiều loại cơ sở dữ liệu</li>
            </ul>
          </div>
          <span
            aria-hidden="true"
            className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/10 text-[#DCEEF7] shadow-sm md:flex"
          >
            <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" aria-hidden="true">
              <path d="m12 3.5 8.5 4.2L12 11.9 3.5 7.7 12 3.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              <path d="m4.6 12.1 7.4 3.7 7.4-3.7M4.6 16.3l7.4 3.7 7.4-3.7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-r from-[#073B5C] via-[#0A5C8C] to-[#1283C3]" />
      </header>

      <div className="grid gap-5 sm:grid-cols-2">
        {CARDS.map((card, index) => (
          <section
            key={card.title}
            aria-labelledby={`gioi-thieu-the-${index}`}
            className="rounded-2xl border border-[var(--his-ocean-border)] border-t-4 border-t-[var(--his-ocean-accent)] bg-white p-6 shadow-[var(--his-shadow-sm)] motion-safe:transition motion-safe:hover:-translate-y-0.5 hover:shadow-[var(--his-shadow-md)] sm:p-7"
          >
            <p aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#073B5C] text-sm font-extrabold tabular-nums tracking-widest text-white shadow-sm">{String(index + 1).padStart(2, '0')}</p>
            <h2 id={`gioi-thieu-the-${index}`} className="mt-4 text-lg font-bold leading-snug text-[var(--his-ocean-deep)]">{card.title}</h2>
            <p className="mt-2 text-[15px] leading-7 text-[var(--his-ocean-text)]">{card.body}</p>
          </section>
        ))}
      </div>

      <p className="mt-5 flex items-start gap-4 rounded-2xl border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)] p-5 text-[15px] leading-7 text-[var(--his-ocean-text)] sm:p-6">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#0A4D73] shadow-sm ring-1 ring-[var(--his-ocean-border)]"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M12 11v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="12" cy="8" r="1.15" fill="currentColor" />
          </svg>
        </span>
        <span>
          Cổng Base Web này là lớp giao diện mới cho trang quản trị dữ liệu cơ sở — nghiệp vụ và dữ liệu vẫn chạy trên hệ thống gốc, không viết lại.
        </span>
      </p>
    </Shell>
  );
}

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
      <header className="mb-6 overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-[image:var(--his-gradient-sidebar)] p-5 shadow-[var(--his-shadow-md)] sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--his-ocean-accent-soft)]">Hệ thống thông tin bệnh viện — Base Web · Giới thiệu</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Giới thiệu nền tảng Newtouch</h1>
        <span aria-hidden="true" className="mt-3 block h-1 w-16 rounded-full bg-[var(--his-ocean-accent-soft)]" />
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--his-ocean-tint)]">
          Trang tĩnh — nội dung giữ nguyên từ trang giới thiệu của bản gốc (không có dữ liệu máy chủ).
        </p>
        <ul aria-label="Điểm chính" className="mt-4 flex flex-wrap gap-2">
          <li className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white"><span aria-hidden="true" className="his-status-dot" />Mã nguồn mở</li>
          <li className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white"><span aria-hidden="true" className="his-status-dot" />Giấy phép Apache License 2.0</li>
          <li className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white"><span aria-hidden="true" className="his-status-dot" />Nhiều loại cơ sở dữ liệu</li>
        </ul>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {CARDS.map((card, index) => (
          <section
            key={card.title}
            aria-labelledby={`gioi-thieu-the-${index}`}
            className="rounded-2xl border border-[var(--his-ocean-border)] border-t-4 border-t-[var(--his-ocean-accent)] bg-white p-5 shadow-[var(--his-shadow-sm)] transition hover:shadow-[var(--his-shadow-md)]"
          >
            <p aria-hidden="true" className="text-xs font-extrabold tabular-nums tracking-widest text-[var(--his-ocean-primary)]">{String(index + 1).padStart(2, '0')}</p>
            <h2 id={`gioi-thieu-the-${index}`} className="mt-1 text-base font-bold text-[var(--his-ocean-deep)]">{card.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--his-ocean-text)]">{card.body}</p>
          </section>
        ))}
      </div>

      <p className="mt-4 rounded-2xl border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)] p-5 text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
        Cổng Base Web này là lớp giao diện mới cho trang quản trị dữ liệu cơ sở — nghiệp vụ và dữ liệu vẫn chạy trên hệ thống gốc, không viết lại.
      </p>
    </Shell>
  );
}

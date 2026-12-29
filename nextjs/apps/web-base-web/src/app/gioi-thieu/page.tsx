import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /gioi-thieu — Giới thiệu nền tảng (Home/About .NET). Trang TĨNH, DONE:
 * view gốc là trang tĩnh giới thiệu framework Newtouch (ASP.NET MVC + EF6 +
 * Bootstrap, mã nguồn mở, Apache License 2.0) — không có dữ liệu máy chủ.
 * dot-3367: hero + thẻ ocean premium nhẹ, nội dung giữ nguyên từ bản gốc
 * (chỉ chuẩn hoá "SQLServer" thành "SQL Server"), không đổi logic/API.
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
    body: 'Newtouch là khung phát triển mã nguồn mở, giúp giảm phần lớn công việc lặp lại trong dự án và giải quyết phần lớn công việc lặp lại trong dự án, giúp lập trình viên tránh phải tăng ca!',
  },
  {
    title: 'Giấy phép Apache License 2.0',
    body: 'Sử dụng giấy phép Apache License 2.0, áp dụng các khung phổ biến, dễ tiếp cận, đơn giản dễ học, chi phí học tập thấp. Có thể hoàn toàn thực hiện phát triển lần hai, cơ bản đáp ứng phần lớn nhu cầu dự án.',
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
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--his-ocean-tint)]">
          Trang tĩnh — nội dung giữ nguyên từ trang giới thiệu của bản gốc (không có dữ liệu máy chủ).
        </p>
        <ul aria-label="Điểm chính" className="mt-4 flex flex-wrap gap-2">
          <li className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white">Mã nguồn mở</li>
          <li className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white">Giấy phép Apache License 2.0</li>
          <li className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white">Nhiều loại cơ sở dữ liệu</li>
        </ul>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {CARDS.map((card, index) => (
          <section
            key={card.title}
            aria-labelledby={`gioi-thieu-the-${index}`}
            className="rounded-2xl border border-[var(--his-ocean-border)] bg-white p-5 shadow-[var(--his-shadow-sm)]"
          >
            <h2 id={`gioi-thieu-the-${index}`} className="text-base font-bold text-[var(--his-ocean-deep)]">{card.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--his-ocean-text)]">{card.body}</p>
          </section>
        ))}
      </div>

      <p className="mt-4 rounded-2xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] p-5 text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
        Cổng Base Web này là lớp giao diện mới cho trang quản trị dữ liệu cơ sở — nghiệp vụ và dữ liệu vẫn chạy trên hệ thống gốc, không viết lại.
      </p>
    </Shell>
  );
}

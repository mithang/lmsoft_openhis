import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /gioi-thieu — Giới thiệu nền tảng (Home/About .NET). Trang TĨNH:
 * view gốc là trang tĩnh giới thiệu framework Newtouch (ASP.NET MVC
 * + EF6 + Bootstrap, mã nguồn mở, Apache License 2.0) — không có
 * dữ liệu máy chủ; nội dung giữ nguyên từ bản gốc (chỉ chuẩn hoá
 * "SQLServer" thành "SQL Server"), không đổi logic/API.
 * dot-3374 (trợ năng): thẻ dùng aria-labelledby trỏ tới tiêu đề
 * thật thay aria-label trùng nội dung h2; không có phần tử tương
 * tác riêng.
 * Vòng 37 S5 mẫu 3: đầu trang/thẻ trắng phẳng full màn hình, viền
 * xám, một xanh #003087 duy nhất cho vạch đỉnh/chấm/số thứ tự, chữ
 * tối, không bóng; nội dung, route, requireOperator và nhãn truy
 * cập giữ nguyên, không thêm chữ hiển thị mới.
 * Vòng 54 S2: huy hiệu/thẻ/ghi chú cuối trang thêm break-words
 * + min-w-0/max-w-full chống tràn chữ trên màn hình hẹp/phóng
 * to; không đổi nội dung hay tương phản (một xanh #003087).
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
      <header className="mb-6 w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-5 shadow-none sm:p-8">
        <div className="flex items-start justify-between gap-5">
          <div className="min-w-0">
            <p className="mb-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold uppercase tracking-wide text-[#003087] shadow-none">
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]" />
              Hệ thống thông tin bệnh viện — Base Web · Giới thiệu
            </p>
            <h1 className="mt-1 break-words text-2xl font-bold text-[#1F2A33] sm:text-3xl">Giới thiệu nền tảng Newtouch</h1>
            <span aria-hidden="true" className="mt-3 block h-1 w-16 bg-[#003087]" />
            <p className="mt-3 w-full max-w-none text-base leading-relaxed text-[#42525E]">
              Trang tĩnh — nội dung giữ nguyên từ trang giới thiệu của bản gốc (không có dữ liệu máy chủ).
            </p>
            <ul aria-label="Điểm chính" className="mt-5 flex flex-wrap gap-2.5">
              <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]" />Mã nguồn mở</li>
              <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]" />Giấy phép Apache License 2.0</li>
              <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]" />Nhiều loại cơ sở dữ liệu</li>
            </ul>
          </div>
          <span
            aria-hidden="true"
            className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-[#003087] shadow-none md:flex"
          >
            <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" aria-hidden="true">
              <path d="m12 3.5 8.5 4.2L12 11.9 3.5 7.7 12 3.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              <path d="m4.6 12.1 7.4 3.7 7.4-3.7M4.6 16.3l7.4 3.7 7.4-3.7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </header>

      <div className="grid gap-5 sm:grid-cols-2">
        {CARDS.map((card, index) => (
          <section
            key={card.title}
            aria-labelledby={`gioi-thieu-the-${index}`}
            className="min-w-0 rounded-sm border border-[#D0D7DE] border-t-2 border-t-[#003087] bg-white p-6 shadow-none sm:p-7"
          >
            <p aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-sm bg-[#003087] text-sm font-extrabold tabular-nums tracking-widest text-white shadow-none">{String(index + 1).padStart(2, '0')}</p>
            <h2 id={`gioi-thieu-the-${index}`} className="mt-4 break-words text-lg font-bold leading-snug text-[#1F2A33]">{card.title}</h2>
            <p className="mt-2 break-words text-[15px] leading-7 text-[#42525E]">{card.body}</p>
          </section>
        ))}
      </div>

      <p className="mt-5 flex w-full max-w-none items-start gap-4 rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white p-5 text-[15px] leading-7 text-[#42525E] shadow-none sm:p-6">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-[#003087] shadow-none"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M12 11v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="12" cy="8" r="1.15" fill="currentColor" />
          </svg>
        </span>
        <span className="min-w-0 break-words">
          Cổng Base Web này là lớp giao diện mới cho trang quản trị dữ liệu cơ sở — nghiệp vụ và dữ liệu vẫn chạy trên hệ thống gốc, không viết lại.
        </span>
      </p>
    </Shell>
  );
}

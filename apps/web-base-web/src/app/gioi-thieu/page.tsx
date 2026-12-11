import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /gioi-thieu — Giới thiệu nền tảng (Home/About .NET). Trang TĨNH, DONE:
 * view gốc là trang tĩnh giới thiệu framework Newtouch (ASP.NET MVC + EF6 +
 * Bootstrap, mã nguồn mở, Apache License 2.0) — không có dữ liệu máy chủ.
 */
export default async function AboutPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Giới thiệu nền tảng Newtouch</h1>
      <p className="mt-1 text-sm text-slate-600">Trang tĩnh — nội dung giữ nguyên từ Home/About của bản .NET (không có dữ liệu máy chủ).</p>
      <div className="mt-4 flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-800">
        <p>
          Khi sử dụng, vui lòng giữ lại nguồn gốc, không dùng cho các nền tảng web vi phạm pháp luật như lừa đảo và các trang
          web bất hợp pháp khác. Quyền giải thích cuối cùng về bản quyền thuộc về «Nhóm Newtouch».
        </p>
        <p>
          Newtouch là một framework phát triển dựa trên ASP.NET MVC + EF6 + Bootstrap, mã nguồn hoàn toàn mở, có thể giúp bạn
          giải quyết phần lớn công việc lặp lại trong dự án C#.NET, giúp lập trình viên tránh phải tăng ca!
        </p>
        <p>
          Sử dụng giấy phép Apache License 2.0, áp dụng các framework phổ biến, dễ tiếp cận, đơn giản dễ học, chi phí học tập
          thấp. Có thể hoàn toàn thực hiện phát triển lần hai, cơ bản đáp ứng phần lớn nhu cầu dự án.
        </p>
        <p>
          Hỗ trợ nhiều loại cơ sở dữ liệu như SQLServer, MySQL, Oracle, SQLite, Access. Thiết kế mô-đun, cấu trúc phân tầng rõ
          ràng. Tích hợp sẵn một loạt chức năng cơ bản của quản lý thông tin doanh nghiệp.
        </p>
        <p className="text-slate-600">
          Portal Base Web này (Next.js) là lớp giao diện mới cho website quản trị dữ liệu cơ sở .NET (port 5238, AppId
          BASE.BASE) — nghiệp vụ và dữ liệu vẫn chạy trên backend .NET, không viết lại.
        </p>
      </div>
    </Shell>
  );
}

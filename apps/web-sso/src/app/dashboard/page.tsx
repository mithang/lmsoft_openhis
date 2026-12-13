import { redirect } from 'next/navigation';

/**
 * /dashboard — Home/DashBoard .NET.
 * Gốc: DashBoard là trang scaffold ASP.NET mặc định, không link từ menu nào;
 * code SSO đã đổi thành redirect về Home/Index (xem HomeController.cs).
 * Route Next.js này giữ đúng hành vi đó: redirect về `/`.
 */
export default function DashboardRedirect() {
  redirect('/');
}

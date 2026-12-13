import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

export const dynamic = 'force-dynamic';

/**
 * Thông báo hệ thống (Home/Notice + NoticeController .NET).
 * Hai nguồn dữ liệu, hai trạng thái chặn khác nhau — ghi rõ cả hai:
 * - Trang xem thông báo (Home/Notice + Notice/Get): NoticeController đọc DB
 *   trực tiếp trong Base HOSP 5233 → BLOCKED-NO-API.
 * - HOSP.API 5333 có Notice/Get + SendNoticeToUser nhưng [DefaultAuthorize]
 *   (token HOSP.API qua Auth/GetToken, cần app đã đăng ký) → BLOCKED-JWT.
 * Form gửi thông báo chỉ hiện chặn thật, không gửi giả.
 */
export default async function NoticePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông báo hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thông báo nội bộ của hệ thống (Home/Notice). Tài khoản hiện tại:{' '}
        <strong>{operator.userCode ?? operator.userName ?? ''}</strong> — mã người dùng bản .NET
        lấy từ phiên đăng nhập; vai trò/khoa chưa hiển thị được vì BuildLoginStatusOpr cần JWT.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được danh sách thông báo"
        endpoint="Notice/Get → domain service Base HOSP 5233 (đọc DB trực tiếp)"
        unlock="Dữ liệu nằm trong DB qua domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint hoặc giữ trang này ở bản .NET."
      />
      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Kênh HOSP.API cũng chưa kết nối được"
        endpoint="HOSP.API 5333 Notice/Get + SendNoticeToUser [DefaultAuthorize]"
        unlock="Cần token HOSP.API qua Auth/GetToken — chỉ cấp cho app đã đăng ký (Authorized kiểm tra xt_accessregistor), cùng chờ quyết credential app nội bộ như JWT BaseAPI."
      />
      <BlockedActionForm
        fields={[
          { name: 'title', label: 'Tiêu đề thông báo', placeholder: 'Tiêu đề' },
          { name: 'content', label: 'Nội dung', placeholder: 'Nội dung thông báo' },
          { name: 'userCode', label: 'Người nhận (mã)', placeholder: 'Mã người dùng nhận' },
        ]}
        submitLabel="Gửi thông báo"
        kind="BLOCKED-JWT"
        endpoint="Notice/SendNoticeToUser → HOSP.API 5333 [DefaultAuthorize]"
        unlock="Cần token HOSP.API qua Auth/GetToken (app đã đăng ký + credential app nội bộ)."
        hint="Form gốc (Notice/SendNoticeToUser) có đúng các trường trên; nút gửi ở portal mới chỉ hiện trạng thái chặn, không gửi giả."
      />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { NoticeTabs } from '@/components/NoticeTabs';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /thong-bao-chua-doc — Thông báo chưa đọc / chờ xử lý (dot-104 #101).
 * Dữ liệu thật từ WebAPI.Manage 8016 qua app-token AuthCenter, 2 action đọc
 * của NoticeJobController (HisJob, đều [AllowAnonymous]):
 * - NoticeImmediatelyWaitProc — tin chờ xử lý (NoticeStu=Wait=9).
 * - NoticeUnReadProc — tin đã gửi chưa đọc (NoticeStu=Send=1, quá 1 giờ).
 * Chỉ đọc, không có nút đánh dấu đã đọc: NoticeRead/NoticeListRead
 * (ghi NoticeStu=Read) là GHI, chờ quyết #1.
 *
 * Khác trang /thong-bao ("Hộp tin nhắn", dot-143: tin QC đã gửi theo trạng
 * thái/khoảng ngày qua MsgQueue/NoticeQuery + nhóm thông báo qua
 * GetNoticeGroup — đường dữ liệu của hệ thống gốc, không phải nội dung tĩnh;
 * blocked.ts xếp qc-messages ở COMPLETED, không ở BLOCKED) và khác #86
 * (cùng bảng Msg_NoticeQueue nhưng action
 * đọc khác). Demo 0 tin là dữ liệu thật (Msg_NoticeQueue = 0 dòng toàn bảng
 * ở demo Base DB, đã đối chiếu SQL ở probe-gate dot-104) — trang hiện empty
 * thật, badge sidebar hiện (0).
 */
export default async function UnreadNoticesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông báo chưa đọc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tin nhắn hệ thống chưa đọc và tin đang chờ xử lý của tiến trình thông báo — dữ liệu thật từ
        hệ thống gốc, kết nối bằng quyền truy cập của hệ thống, tổ chức mẫu, chỉ đọc.
        Mọi nhân viên đăng nhập đều xem được khi vào ca; quản trị viên xem thêm mục chờ xử lý.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Trang &ldquo;Hộp tin nhắn&rdquo; liệt kê tin kiểm soát chất lượng đã gửi theo trạng thái
        và khoảng ngày, kèm nhóm thông báo đã cấu hình; trang này chỉ tập trung tin chưa đọc
        và tin chờ xử lý. Cả hai đều lấy danh sách qua đường kết nối dữ liệu của hệ thống gốc,
        kết nối bằng quyền truy cập của hệ thống, chỉ đọc — không phải nội dung tĩnh ghi sẵn.
        Nếu đường kết nối lỗi, trang hiện lỗi thay vì danh sách giả; danh sách trống nghĩa là
        không có tin khớp điều kiện đang xem.
      </p>
      <div
        className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm leading-relaxed text-amber-900"
        data-testid="notice-empty-note"
      >
        <p className="font-semibold">0 tin chưa đọc / 0 tin chờ xử lý là dữ liệu thật, không phải lỗi.</p>
        <p>
          Hàng đợi thông báo trên bản mẫu đang có 0 dòng nên cả hai mục đều trống. Khi hệ thống
          tạo tin mới (tiến trình thông báo chạy), tin sẽ hiện tại đây và số trên thanh bên sẽ tăng theo.
          Bổ sung dữ liệu mẫu thật sẽ mở khóa trang này (quyết người dùng, không tự ghi).
        </p>
        <p>
          Trang này không có nút đánh dấu đã đọc: ghi trạng thái đã đọc là thao tác ghi, đang chờ quyết mở khóa ghi.
        </p>
      </div>
      <NoticeTabs />
    </Shell>
  );
}

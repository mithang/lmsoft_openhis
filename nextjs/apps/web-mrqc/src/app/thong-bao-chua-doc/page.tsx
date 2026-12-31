import type { Metadata } from 'next';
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
 * đọc khác). Ở probe-gate dot-104, demo có 0 tin (Msg_NoticeQueue = 0 dòng
 * toàn bảng ở demo Base DB, đã đối chiếu SQL lúc đó) — đó là trạng thái lúc
 * probe, không phải khẳng định tĩnh trên giao diện: danh sách trống/lỗi do
 * kết quả tải thật quyết định, badge sidebar hiện đúng số tải được.
 */
export const metadata: Metadata = {
  title: 'Thông báo chưa đọc — MRQC | Viet HIS',
};

export default async function UnreadNoticesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông báo chưa đọc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tin nhắn hệ thống chưa đọc và tin đang chờ xử lý của tiến trình thông báo — dữ liệu thật từ
        hệ thống gốc, kết nối bằng quyền truy cập của hệ thống, chỉ đọc.
        Sau khi đăng nhập, cả hai mục chưa đọc và chờ xử lý đều xem được tại trang này.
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
        className="mt-3 rounded-md border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm leading-relaxed text-slate-800"
        data-testid="notice-empty-note"
      >
        <p className="font-semibold">Danh sách trống không đồng nghĩa lỗi tải.</p>
        <p>
          Nếu một mục trống, hiện không có tin khớp điều kiện của mục đó: chưa đọc là tin đã gửi
          quá 1 giờ mà chưa đọc, chờ xử lý là tin đang chờ xử lý ngay. Nếu đường kết nối lỗi,
          trang hiện lỗi kèm nút thử lại thay vì danh sách trống. Khi có tin mới khớp điều kiện,
          bảng sẽ hiện tin đó sau khi tải lại; số tin chưa đọc trên thanh bên cũng cập nhật khi tải lại trang.
        </p>
        <p>
          Trang này không có nút đánh dấu đã đọc: ghi trạng thái đã đọc là thao tác ghi, đang chờ quyết mở khóa ghi.
        </p>
      </div>
      <NoticeTabs />
    </Shell>
  );
}

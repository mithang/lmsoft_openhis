import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { NoticeGroups } from '@/components/NoticeGroups';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tin-nhan — Tin nhắn kiểm soát chất lượng (dot-122 #134).
 * Hiện cấu hình nhóm thông báo thật từ MsgQueue/GetNoticeGroup (3 nhóm:
 * ZKNotice01, ZKNotice02, ZKNoticeBl000000). Gửi phản hồi thiếu sót
 * (NewNotice/NewNoticeGroup) là thao tác GHI, chờ quyết #1 — không có nút
 * gửi giả. Hộp tin đã gửi: GetNoticeInfo 40004 + Msg_NoticeQueue=0 nên
 * chưa có tin nào; xem thêm trang Thông báo chưa đọc (dot-104).
 */
export default async function MessagesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tin nhắn kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cấu hình nhóm thông báo phản hồi thiếu sót hồ sơ cho bác sĩ điều trị — dữ liệu thật từ
        WebAPI.Manage (cổng 8016, MsgQueue/GetNoticeGroup) qua app-token AuthCenter, chỉ đọc.
        Tên nhóm và mẫu tin hiển thị nguyên văn như hệ thống lưu.
      </p>
      <div className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm leading-relaxed text-amber-900">
        <p className="font-semibold">Chưa gửi được tin từ trang này.</p>
        <p>
          Gửi phản hồi thiếu sót (NewNotice / NewNoticeGroup) là thao tác ghi, đang chờ quyết #1
          nên trang không có nút gửi. Hộp tin hiện chưa có tin nào (Msg_NoticeQueue đang 0 dòng
          trên bản demo) — xem trạng thái tin tại{' '}
          <Link className="underline" href="/thong-bao-chua-doc">
            Thông báo chưa đọc
          </Link>
          .
        </p>
      </div>
      <NoticeGroups />
    </Shell>
  );
}

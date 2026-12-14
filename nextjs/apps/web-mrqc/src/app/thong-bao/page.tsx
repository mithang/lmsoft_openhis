import Link from 'next/link';
import { AppTable } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { NoticeGroups } from '@/components/NoticeGroups';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /thong-bao — Hộp tin nhắn (dot-122 #134).
 * Hộp tin rỗng trung thực: GetNoticeInfo trả 40004 không dữ liệu +
 * Msg_NoticeQueue=0 dòng (probe-gate dot-122) — không bịa tin nhắn.
 * Phần có dữ liệu thật là cấu hình nhóm thông báo (GetNoticeGroup, 3 nhóm).
 * Tin chưa đọc/chờ xử lý thật xem ở /thong-bao-chua-doc (dot-104).
 */
export default async function MessageBoxPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hộp tin nhắn</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tin nhắn hệ thống gửi cho tài khoản của bạn (bao gồm tin nhắn kiểm soát chất lượng hồ sơ),
        cùng cấu hình nhóm thông báo thật từ WebAPI.Manage (cổng 8016, MsgQueue) qua app-token
        AuthCenter, chỉ đọc.
      </p>
      <div className="mt-4">
        <AppTable
          caption="Hộp tin nhắn"
          columns={[
            { key: 'title', header: 'Tiêu đề', render: () => '—' },
            { key: 'from', header: 'Người gửi', render: () => '—' },
            { key: 'time', header: 'Thời gian', render: () => '—' },
          ]}
          rows={[]}
          emptyTitle="Hộp tin đang trống"
          emptyDescription="Chưa có tin nhắn nào trong hệ thống (Msg_NoticeQueue 0 dòng trên bản demo). Khi có tin mới, kiểm tra thêm tại trang Thông báo chưa đọc."
        />
      </div>
      <p className="mt-2 text-sm text-slate-600">
        Tin chưa đọc / chờ xử lý:{' '}
        <Link className="underline" href="/thong-bao-chua-doc">
          Thông báo chưa đọc
        </Link>
        . Gửi tin mới là thao tác ghi, đang chờ quyết #1.
      </p>
      <h2 className="mt-6 text-lg font-semibold text-slate-900">Nhóm thông báo đã cấu hình</h2>
      <NoticeGroups />
    </Shell>
  );
}
